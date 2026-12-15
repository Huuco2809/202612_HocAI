"""Chatbot hỏi đáp: Claude tra sổ qua các công cụ CHỈ ĐỌC, không sửa được dữ liệu."""
import json
import os
from datetime import date, datetime

import anthropic
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session, selectinload

from app import cai_dat, chi_phi
from app.api import ghi_ngay, vi_tri_ra
from app.auth import can_dang_nhap
from app.database import get_db
from app.doc_giay import _model
from app.models import NguoiDung, TinNhanChat, ViTri
from app.xu_ly import lan_hien_tai

router = APIRouter(prefix="/api/chat", dependencies=[Depends(can_dang_nhap)])

SO_TIN_GUI_AI = 20  # chỉ gửi AI các tin gần nhất để tiết kiệm
VONG_TOI_DA = 6  # số lần AI được tra sổ cho một câu hỏi
TOI_DA_KET_QUA = 40
DO_DAI_TOI_DA = 2000
TOKEN_RA_TOI_DA = 12000  # gồm cả phần AI suy nghĩ; câu hỏi lập lịch cần nhiều


class LoiChat(Exception):
    """Lỗi kèm lời giải thích tiếng Việt cho người dùng."""


# ---------- Công cụ tra sổ (chỉ đọc) ----------
CONG_CU = [
    {
        "name": "tim_thiet_bi",
        "description": "Tìm các vị trí đo đếm (công tơ, TU, TI) trong sổ theo điều kiện. Bỏ trống điều kiện nào thì không lọc theo điều kiện đó. "
                       "Trả về tóm tắt từng vị trí kèm hạn kiểm định và trạng thái hạn.",
        "input_schema": {
            "type": "object",
            "properties": {
                "nha_may": {"type": "string", "description": "Tên nhà máy, ví dụ 'Đồng Nai 3' hoặc 'Đồng Nai 4'"},
                "loai": {"type": "string", "enum": ["Công tơ", "TU", "TI"]},
                "tu_khoa": {"type": "string", "description": "Chữ cần tìm trong tên, vị trí lắp đặt, số chế tạo, kiểu, tính chất"},
                "trang_thai_han": {"type": "string", "enum": ["Quá hạn", "Gấp", "Sắp hết hạn", "Còn hạn", "Chưa có hạn"]},
                "ket_luan": {"type": "string", "enum": ["Đạt", "Không đạt"], "description": "Kết luận của lần kiểm định gần nhất"},
                "nam_han": {"type": "integer", "description": "Chỉ lấy vị trí có hạn kiểm định trong năm này, ví dụ 2027"},
            },
        },
    },
    {
        "name": "lich_kiem_dinh_nam",
        "description": "Lịch kiểm định của một năm: các thiết bị có hạn kiểm định trong năm đó, gom theo nhà máy, nơi lắp đặt và tháng. "
                       "Dùng cho câu hỏi 'năm X cần kiểm định gì', 'lập lịch', 'gom lại để đỡ phải cắt điện'. Thiết bị cùng nơi lắp đặt có thể xếp chung một đợt.",
        "input_schema": {"type": "object", "properties": {"nam": {"type": "integer"}}, "required": ["nam"]},
    },
    {
        "name": "xem_chi_tiet",
        "description": "Xem đầy đủ một vị trí theo id (lấy id từ tim_thiet_bi): thông số, hạn, lịch sử các lần kiểm định, thiết bị đã tháo. "
                       "Chỉ đặt kem_sai_so=true khi người dùng hỏi về bảng sai số hoặc hạng mục kiểm định.",
        "input_schema": {
            "type": "object",
            "properties": {"id": {"type": "string"}, "kem_sai_so": {"type": "boolean"}},
            "required": ["id"],
        },
    },
    {
        "name": "thong_ke",
        "description": "Đếm số vị trí theo nhà máy, loại thiết bị và trạng thái hạn. Dùng cho câu hỏi 'có bao nhiêu...'.",
        "input_schema": {"type": "object", "properties": {}},
    },
]


def _tai_so(db: Session) -> list[ViTri]:
    return list(db.scalars(select(ViTri).options(selectinload(ViTri.lich_su), selectinload(ViTri.thay_the)).order_by(ViTri.thu_tu)))


def _gon(s: str | None) -> str:
    return (s or "").lower()


def _dong(v: ViTri, cd: dict, hom_nay: date) -> dict:
    tt, con = cai_dat.trang_thai(v.han, hom_nay, cd["sapHet"], cd["gap"])
    ds = lan_hien_tai(v)
    return {
        "id": v.id, "nhaMay": v.nha_may, "loai": v.loai, "ten": v.ten, "pha": v.pha, "viTri": v.vi_tri_lap_dat, "tinhChat": v.tinh_chat,
        "soCheTao": v.so_che_tao, "kieu": v.kieu, "han": ghi_ngay(v.han), "keHoach": ghi_ngay(v.ke_hoach) if v.ke_hoach != v.han else None, "trangThaiHan": tt, "soNgayConLai": con,
        "ketLuanGanNhat": ds[0].ket_luan if ds else None,
    }


def cong_cu_tim(db: Session, hom_nay: date, nha_may: str = "", loai: str = "", tu_khoa: str = "", trang_thai_han: str = "", ket_luan: str = "",
                nam_han: int | str = "") -> dict:
    cd = cai_dat.doc(db)
    kq = []
    for v in _tai_so(db):
        if nam_han and (not v.han or v.han.year != int(nam_han)):
            continue
        if nha_may and _gon(nha_may) not in _gon(v.nha_may):
            continue
        if loai and v.loai != loai:
            continue
        if tu_khoa:
            kho = _gon(" ".join(filter(None, [v.ten, v.vi_tri_lap_dat, v.so_che_tao, v.kieu, v.tinh_chat, v.nsx, v.pha])))
            if not all(t in kho for t in _gon(tu_khoa).split()):
                continue
        d = _dong(v, cd, hom_nay)
        if trang_thai_han and d["trangThaiHan"] != trang_thai_han:
            continue
        if ket_luan and (d["ketLuanGanNhat"] or "") != ket_luan:
            continue
        kq.append(d)
    kq.sort(key=lambda d: (d["soNgayConLai"] is None, d["soNgayConLai"] if d["soNgayConLai"] is not None else 0))
    return {"tongSo": len(kq), "dangHien": min(len(kq), TOI_DA_KET_QUA), "ketQua": kq[:TOI_DA_KET_QUA]}


def cong_cu_chi_tiet(db: Session, hom_nay: date, id: str, kem_sai_so: bool = False) -> dict:
    v = db.get(ViTri, id)
    if not v:
        return {"loi": f"Không có vị trí nào có id '{id}'. Hãy dùng tim_thiet_bi để lấy id đúng."}
    cd = cai_dat.doc(db)
    d = vi_tri_ra(v)
    d["trangThaiHan"], d["soNgayConLai"] = cai_dat.trang_thai(v.han, hom_nay, cd["sapHet"], cd["gap"])

    def gon_lan(k: dict) -> dict:
        k = {x: y for x, y in k.items() if x not in ("file", "fileId", "trang", "id")}
        if not kem_sai_so:
            for x in ("hangMuc", "saiSoCongTo", "saiSoTuTi"):
                k[x] = f"{len(k[x])} dòng (đặt kem_sai_so=true để xem)" if k.get(x) else None
        return k
    d["lichSu"] = [gon_lan(k) for k in d["lichSu"]]
    for t in d["thayThe"]:
        t["lichSu"] = [gon_lan(k) for k in t["lichSu"]]
    return d


def _noi_lap(v: ViTri) -> str:
    """Chuẩn hóa nơi lắp đặt để 'TBA 220kV - Đồng Nai 3' và 'TBA 220kV Đồng Nai 3' là một nơi."""
    return " ".join((v.vi_tri_lap_dat or "Chưa ghi nơi lắp đặt").replace("-", " ").split())


def cong_cu_lich_nam(db: Session, hom_nay: date, nam: int) -> dict:
    cd = cai_dat.doc(db)
    nam = int(nam)
    theo: dict = {}
    for v in _tai_so(db):
        if not v.han or v.han.year != nam:
            continue
        d = _dong(v, cd, hom_nay)
        ten = f"{v.loai} {v.ten}" + (f" pha {v.pha}" if v.pha else "")
        nhom = theo.setdefault((v.nha_may, _noi_lap(v)), {"nhaMay": v.nha_may, "noiLapDat": _noi_lap(v), "soThietBi": 0, "theoThang": {}})
        nhom["soThietBi"] += 1
        nhom["theoThang"].setdefault(f"{v.han.month:02d}/{nam}", []).append(
            {"thietBi": ten, "tinhChat": v.tinh_chat or None, "han": d["han"], "id": v.id})
    ds = sorted(theo.values(), key=lambda n: (n["nhaMay"], n["noiLapDat"]))
    for n in ds:
        n["theoThang"] = dict(sorted(n["theoThang"].items()))
    tong = sum(n["soThietBi"] for n in ds)
    thang: dict = {}
    for n in ds:
        for t, xs in n["theoThang"].items():
            thang[t] = thang.get(t, 0) + len(xs)
    return {"nam": nam, "tongSoThietBi": tong, "soThietBiMoiThang": dict(sorted(thang.items())), "theoNoiLapDat": ds,
            "luuY": "Hạn là ngày phải kiểm định xong trước đó. Cắt điện thực tế còn phụ thuộc thiết bị nào chung ngăn lộ; cần cán bộ vận hành xác nhận."}


def cong_cu_thong_ke(db: Session, hom_nay: date) -> dict:
    cd = cai_dat.doc(db)
    ds = [_dong(v, cd, hom_nay) for v in _tai_so(db)]
    dem: dict = {}
    for d in ds:
        dem.setdefault(d["nhaMay"], {}).setdefault(d["loai"], {"tong": 0})
        o = dem[d["nhaMay"]][d["loai"]]
        o["tong"] += 1
        o[d["trangThaiHan"]] = o.get(d["trangThaiHan"], 0) + 1
    return {"tongSoViTri": len(ds), "theoNhaMayVaLoai": dem,
            "ketLuanKhongDat": sum(1 for d in ds if d["ketLuanGanNhat"] == "Không đạt")}


def chay_cong_cu(db: Session, ten: str, tham_so: dict, hom_nay: date) -> str:
    try:
        if ten == "tim_thiet_bi":
            kq = cong_cu_tim(db, hom_nay, **{k: str(v) for k, v in tham_so.items() if k in
                                             ("nha_may", "loai", "tu_khoa", "trang_thai_han", "ket_luan", "nam_han")})
        elif ten == "lich_kiem_dinh_nam":
            kq = cong_cu_lich_nam(db, hom_nay, int(tham_so.get("nam")))
        elif ten == "xem_chi_tiet":
            kq = cong_cu_chi_tiet(db, hom_nay, str(tham_so.get("id", "")), bool(tham_so.get("kem_sai_so")))
        elif ten == "thong_ke":
            kq = cong_cu_thong_ke(db, hom_nay)
        else:
            kq = {"loi": f"Không có công cụ '{ten}'."}
    except Exception as e:  # công cụ lỗi thì báo cho AI tự xử lý, không làm hỏng cuộc trò chuyện
        kq = {"loi": f"Tra sổ gặp lỗi: {e}"}
    return json.dumps(kq, ensure_ascii=False, default=str)


# ---------- Gọi AI ----------
def _huong_dan(hom_nay: date, cd: dict) -> str:
    return f"""Bạn là trợ lý hỏi đáp của "Sổ kiểm định thiết bị đo đếm" thuộc Công ty Thủy điện Đồng Nai (nhà máy Đồng Nai 3 và Đồng Nai 4): công tơ, máy biến điện áp (TU), máy biến dòng (TI) đo đếm đầu nguồn.
Hôm nay là {hom_nay.strftime('%d/%m/%Y')}.

Quy tắc:
- Mọi số liệu về thiết bị phải lấy từ công cụ tra sổ (tim_thiet_bi, xem_chi_tiet, thong_ke, lich_kiem_dinh_nam). Không đoán, không dùng trí nhớ. Với MỖI câu hỏi về số liệu, hãy tra lại sổ, không dựa vào câu trả lời trước trong cuộc trò chuyện (dữ liệu có thể đã đổi).
- "Hạn" lấy từ sổ (theo giấy kiểm định hoặc bảng theo dõi) và là ngày thiết bị phải kiểm định xong trước đó; đừng tự cộng thêm chu kỳ. Chu kỳ kiểm định theo cài đặt: công tơ {cd['chuKy']['Công tơ']} năm, TU {cd['chuKy']['TU']} năm, TI {cd['chuKy']['TI']} năm, chỉ dùng để giải thích khi người dùng hỏi.
- Lập lịch kiểm định: gọi lich_kiem_dinh_nam, rồi đề xuất gom các thiết bị cùng nơi lắp đặt (cùng trạm, cùng tủ) vào một đợt để giảm số lần cắt điện, xếp các đợt trước hạn sớm nhất của nhóm, và nói rõ cách xếp. Nêu rõ điều bạn giả định; việc cắt điện thật cần cán bộ vận hành xác nhận.
- Khi làm việc nhiều bước, chỉ trả lời một lần ở cuối bằng câu trả lời hoàn chỉnh.
- Tra không thấy thì nói rõ "Trong sổ không có thông tin này", không bịa.
- Bạn chỉ đọc sổ. Không thể thêm, sửa, xóa. Người dùng nhờ sửa thì hướng dẫn họ dùng màn hình Chi tiết thiết bị hoặc Đẩy file & cập nhật.
- Trạng thái hạn: Quá hạn (đã qua hạn), Gấp (còn không quá {cd['gap']} ngày), Sắp hết hạn (còn không quá {cd['sapHet']} ngày), Còn hạn, Chưa có hạn.
- Trả lời tiếng Việt, ngắn gọn, dễ hiểu, không dùng thuật ngữ kỹ thuật phần mềm. Ngày ghi dd/mm/yyyy. Nêu tên thiết bị kèm nhà máy và số ngày còn lại khi nói về hạn.
- Viết chữ thường, không dùng ký hiệu định dạng như ** hoặc #. Liệt kê thì mỗi ý một dòng bắt đầu bằng dấu gạch ngang.
- Câu hỏi ngoài phạm vi sổ kiểm định thì lịch sự từ chối ngắn gọn."""


def tao_client() -> anthropic.Anthropic:
    return anthropic.Anthropic(timeout=90)


def _goi(client, **kw):
    return client.messages.create(**kw)


def hoi_ai(db: Session, lich_su: list[dict], hom_nay: date, nguoi: str | None = None) -> str:
    """Chạy vòng hỏi đáp: AI có thể tra sổ nhiều lần rồi trả lời."""
    if not (os.getenv("ANTHROPIC_API_KEY") or os.getenv("ANTHROPIC_AUTH_TOKEN")):
        raise LoiChat("Chưa có khóa AI. Dán khóa vào dòng ANTHROPIC_API_KEY trong file .env rồi khởi động lại ứng dụng.")
    cd = cai_dat.doc(db)
    client = tao_client()
    msgs = list(lich_su)
    try:
        for _ in range(VONG_TOI_DA + 1):
            r = _goi(client, model=_model(), max_tokens=TOKEN_RA_TOI_DA, system=_huong_dan(hom_nay, cd), tools=CONG_CU, messages=msgs,
                     output_config={"effort": os.getenv("ANTHROPIC_EFFORT_CHAT") or "medium"})
            chi_phi.ghi("chat", _model(), getattr(r, "usage", None), nguoi)
            if r.stop_reason != "tool_use":
                chu = "".join(b.text for b in r.content if b.type == "text").strip()
                if r.stop_reason == "refusal":
                    raise LoiChat("AI từ chối trả lời câu này.")
                if r.stop_reason == "max_tokens":
                    raise LoiChat("Câu hỏi quá phức tạp, AI chưa kịp trả lời xong. Hãy chia nhỏ câu hỏi (ví dụ hỏi từng nhà máy hoặc từng loại thiết bị) rồi hỏi lại.")
                if not chu:
                    raise LoiChat("AI chưa trả lời được câu này. Hãy hỏi lại cụ thể hơn.")
                return chu
            msgs.append({"role": "assistant", "content": r.content})
            msgs.append({"role": "user", "content": [
                {"type": "tool_result", "tool_use_id": b.id, "content": chay_cong_cu(db, b.name, b.input or {}, hom_nay)}
                for b in r.content if b.type == "tool_use"]})
        raise LoiChat("Câu hỏi cần tra quá nhiều lần. Hãy hỏi cụ thể hơn, ví dụ nêu rõ nhà máy hoặc loại thiết bị.")
    except LoiChat:
        raise
    except anthropic.AuthenticationError:
        raise LoiChat("Khóa AI (ANTHROPIC_API_KEY) trong file .env không đúng hoặc chưa có.")
    except anthropic.PermissionDeniedError:
        raise LoiChat("Khóa AI không có quyền dùng mô hình này.")
    except anthropic.NotFoundError:
        raise LoiChat("Không tìm thấy mô hình AI. Kiểm tra ANTHROPIC_MODEL trong file .env.")
    except anthropic.RateLimitError:
        raise LoiChat("AI đang quá tải hoặc đã dùng hết hạn mức. Thử lại sau ít phút.")
    except anthropic.BadRequestError as e:
        if "credit" in str(e).lower() or "billing" in str(e).lower():
            raise LoiChat("Tài khoản AI đã hết tiền. Nạp thêm rồi hỏi lại.")
        raise LoiChat(f"AI không nhận câu hỏi này: {e.message}")
    except anthropic.APIStatusError as e:
        raise LoiChat(f"Máy chủ AI báo lỗi ({e.status_code}). Thử lại sau.")
    except anthropic.APIConnectionError:
        raise LoiChat("Không kết nối được tới AI. Kiểm tra mạng Internet rồi hỏi lại.")


# ---------- API ----------
def _tin_ra(t: TinNhanChat) -> dict:
    return {"id": t.id, "vai": t.vai, "noiDung": t.noi_dung, "luc": t.luc.strftime("%d/%m/%Y %H:%M")}


@router.get("")
def lich_su_chat(u: NguoiDung = Depends(can_dang_nhap), db: Session = Depends(get_db)):
    ds = db.scalars(select(TinNhanChat).where(TinNhanChat.nguoi_dung_id == u.id).order_by(TinNhanChat.id)).all()
    return [_tin_ra(t) for t in ds]


class CauHoi(BaseModel):
    noiDung: str = Field(max_length=DO_DAI_TOI_DA)


@router.post("")
def gui_cau_hoi(body: CauHoi, u: NguoiDung = Depends(can_dang_nhap), db: Session = Depends(get_db)):
    nd = body.noiDung.strip()
    if not nd:
        raise HTTPException(422, "Hãy gõ câu hỏi trước khi gửi.")
    hoi = TinNhanChat(nguoi_dung_id=u.id, vai="user", noi_dung=nd, luc=datetime.now())
    db.add(hoi)
    db.commit()  # câu hỏi được giữ lại dù AI lỗi
    gan_day = db.scalars(select(TinNhanChat).where(TinNhanChat.nguoi_dung_id == u.id).order_by(TinNhanChat.id.desc()).limit(SO_TIN_GUI_AI)).all()[::-1]
    while gan_day and gan_day[0].vai != "user":  # AI cần bắt đầu bằng câu hỏi của người dùng
        gan_day.pop(0)
    try:
        chu = hoi_ai(db, [{"role": t.vai, "content": t.noi_dung} for t in gan_day], date.today(), u.ten_dang_nhap)
    except LoiChat as e:
        raise HTTPException(502, str(e))
    tra_loi = TinNhanChat(nguoi_dung_id=u.id, vai="assistant", noi_dung=chu, luc=datetime.now())
    db.add(tra_loi)
    db.commit()
    return {"cauHoi": _tin_ra(hoi), "traLoi": _tin_ra(tra_loi)}


@router.delete("")
def xoa_cuoc_tro_chuyen(u: NguoiDung = Depends(can_dang_nhap), db: Session = Depends(get_db)):
    db.execute(delete(TinNhanChat).where(TinNhanChat.nguoi_dung_id == u.id))
    db.commit()
    return {"ok": True}
