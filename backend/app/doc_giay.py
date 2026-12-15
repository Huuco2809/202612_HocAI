"""Gửi nội dung file (ảnh trang scan hoặc chữ) cho Claude AI đọc, nhận lại danh sách giấy theo khung cố định."""
import base64
import json
import os
import re
import typing
import unicodedata
import zipfile
from pathlib import Path
from xml.etree import ElementTree

import anthropic
import pymupdf
from pydantic import BaseModel, ValidationError

from app import chi_phi

TOI_DA_TRANG = 400  # file dài hơn thì báo tách nhỏ
MOT_LUOT = 30  # số trang mỗi lần gửi AI
DOC_NOI = 8  # trang đọc thêm để đọc nốt giấy đang dở ở cuối mỗi lượt
CHU_TOI_THIEU = 200  # trang có ít hơn số ký tự này coi như bản scan, gửi ảnh


class LoiDoc(Exception):
    """Lỗi khi đọc file, kèm lời giải thích tiếng Việt cho người dùng."""


# ---------- Khung kết quả AI phải trả về ----------
class Muc(BaseModel):
    ten: str
    gia_tri: str


class HangMuc(BaseModel):
    ten: str
    ket_qua: str


class DongCongTo(BaseModel):
    stt: int
    dien_ap: str | None
    tai: str
    pha: str
    cos: str
    giao_wh: str | None
    giao_varh: str | None
    nhan_wh: str | None
    nhan_varh: str | None


class DongTuTi(BaseModel):
    cuon: str
    dung_luong: str
    muc: str
    f: str | None
    delta: str | None


class OKhongChac(BaseModel):
    o: str
    ly_do: str


class Giay(BaseModel):
    loai_giay: str  # GCN đầy đủ / Chỉ trang kết quả / Biên bản kiểm định / Khác
    mo_ta: str
    trang_dau: int
    trang_cuoi: int
    loai_thiet_bi: str | None  # Công tơ / TU / TI
    so_gcn: str | None
    so_gcn_trang_kq: str | None
    so_che_tao: str | None
    so_san_xuat_trang_kq: str | None
    kieu: str | None
    nha_san_xuat: str | None
    nam_san_xuat: str | None
    ty_so: str | None
    cap_chinh_xac: str | None
    dung_luong: str | None
    noi_su_dung: str | None
    don_vi_kiem_dinh: str | None
    phuong_phap: str | None
    ngay_thuc_hien: str | None
    ngay_cap: str | None
    hieu_luc_den: str | None
    ket_luan: str | None  # Đạt / Không đạt
    ket_luan_nguyen_van: str | None
    so_tem: str | None
    thong_tin_them: list[Muc]
    hang_muc: list[HangMuc]
    sai_so_cong_to: list[DongCongTo]
    sai_so_tu_ti: list[DongTuTi]
    o_khong_chac: list[OKhongChac]


class KetQuaDoc(BaseModel):
    giay: list[Giay]


S = {"type": "string"}
SN = S  # ô không có thì AI trả chuỗi rỗng; doc_ket_qua đổi lại thành None (khung AI giới hạn 16 ô kiểu "có thể trống")


def _obj(props: dict) -> dict:
    return {"type": "object", "properties": props, "required": list(props), "additionalProperties": False}


SCHEMA = _obj({"giay": {"type": "array", "items": _obj({
    "loai_giay": {"type": "string", "enum": ["GCN đầy đủ", "Chỉ trang kết quả", "Biên bản kiểm định", "Khác"]},
    "mo_ta": S, "trang_dau": {"type": "integer"}, "trang_cuoi": {"type": "integer"},
    "loai_thiet_bi": {"type": "string", "enum": ["Công tơ", "TU", "TI", ""]},
    "so_gcn": SN, "so_gcn_trang_kq": SN, "so_che_tao": SN, "so_san_xuat_trang_kq": SN,
    "kieu": SN, "nha_san_xuat": SN, "nam_san_xuat": SN, "ty_so": SN, "cap_chinh_xac": SN, "dung_luong": SN,
    "noi_su_dung": SN, "don_vi_kiem_dinh": SN, "phuong_phap": SN,
    "ngay_thuc_hien": SN, "ngay_cap": SN, "hieu_luc_den": SN,
    "ket_luan": {"type": "string", "enum": ["Đạt", "Không đạt", ""]}, "ket_luan_nguyen_van": SN, "so_tem": SN,
    "thong_tin_them": {"type": "array", "items": _obj({"ten": S, "gia_tri": S})},
    "hang_muc": {"type": "array", "items": _obj({"ten": S, "ket_qua": S})},
    "sai_so_cong_to": {"type": "array", "items": _obj({
        "stt": {"type": "integer"}, "dien_ap": SN, "tai": S, "pha": S, "cos": S,
        "giao_wh": SN, "giao_varh": SN, "nhan_wh": SN, "nhan_varh": SN})},
    "sai_so_tu_ti": {"type": "array", "items": _obj({"cuon": S, "dung_luong": S, "muc": S, "f": SN, "delta": SN})},
    "o_khong_chac": {"type": "array", "items": _obj({"o": S, "ly_do": S})},
})}})

HUONG_DAN = """Bạn đọc hồ sơ kiểm định thiết bị đo đếm điện năng (công tơ, máy biến điện áp TU, máy biến dòng TI) của Việt Nam.
File gồm nhiều trang (ảnh scan hoặc chữ), có thể chứa nhiều giấy. Tách từng giấy và trả về theo khung JSON.

Loại giấy:
- "GCN đầy đủ": giấy chứng nhận kiểm định có số GCN, ngày cấp, hiệu lực đến; thường kèm trang kết quả kiểm định ngay sau.
- "Chỉ trang kết quả": chỉ có trang kết quả kiểm định (bảng hạng mục, sai số) của một GCN, không có trang GCN.
- "Biên bản kiểm định": có ngày thực hiện, tem, hạng mục, sai số, kết luận nhưng không có số GCN và hiệu lực.
- "Khác": biên bản làm việc, nghiệm thu, thông mạch, file cài đặt công tơ... Chỉ điền mo_ta, trang, để các mục khác null hoặc rỗng.

Quy tắc ghi:
- Chép nguyên văn như trên giấy, không tự sửa, không tự suy ra. Ô không có hoặc không đọc được thì để chuỗi rỗng "".
- Ngày ghi dạng dd/mm/yyyy. Số sai số giữ đúng dấu và dấu phẩy như trên giấy (ví dụ "-0,030", "+3,4"); ô ghi "/" thì chép "/".
- so_che_tao: số chế tạo (số sản xuất) ở trang GCN hoặc phần thông tin chung. so_san_xuat_trang_kq và so_gcn_trang_kq: số ghi ở trang kết quả (nếu có).
- noi_su_dung: chép nguyên văn dòng "Nơi sử dụng".
- ket_luan: "Đạt" hoặc "Không đạt" theo kết luận chung; ket_luan_nguyen_van chép nguyên câu kết luận.
- sai_so_cong_to: mỗi dòng bảng sai số một phần tử, đúng thứ tự Stt. Cột Wh, Varh (chiều giao) và Wh, Varh (chiều nhận); nếu giấy ghi "Wh, Varh, Wh (2), Varh (2)" thì hai cột sau là chiều nhận. tai là %In hoặc "Imax"; dien_ap là %Un hoặc điện áp ghi ở dòng đó.
- sai_so_tu_ti: mỗi ô (cuộn, dung lượng, mức %In hoặc %Un) một phần tử; cuon ghi kèm cấp chính xác, ví dụ "1S1–1S2 (0,2)"; dung_luong ghi như trên giấy, ví dụ "100%" hoặc "30 VA".
- thong_tin_them: các mục khác ở phần thông tin chung (điện áp, dòng điện, hằng số, tỉ số cài đặt TU/TI, hệ số nhân, số lần lập trình, ngày lập trình, chì niêm, người thực hiện...).
- o_khong_chac: liệt kê ô bạn đọc không chắc (chữ mờ, dấu đỏ đè lên chữ, số bị che), tên ô theo khóa JSON, kèm lý do ngắn.
- trang_dau, trang_cuoi đánh số từ 1 theo thứ tự trang trong file."""


def _model() -> str:
    m = os.getenv("ANTHROPIC_MODEL")
    if not m:
        raise LoiDoc("Chưa đặt tên mô hình AI (ANTHROPIC_MODEL) trong file .env.")
    return m


# ---------- Chuẩn bị nội dung ----------
def _mo_pdf(path: Path):
    try:
        doc = pymupdf.open(path)
    except Exception:
        raise LoiDoc("File PDF bị hỏng, không mở được. Mở thử bằng máy, lưu lại rồi đẩy lên lần nữa.")
    if doc.needs_pass:
        doc.close()
        raise LoiDoc("File PDF có mật khẩu. Bỏ mật khẩu rồi đẩy lại.")
    return doc


def so_trang_pdf(path: Path) -> int:
    with _mo_pdf(path) as doc:
        return doc.page_count


def noi_dung_pdf(path: Path, tu: int = 1, den: int | None = None) -> tuple[list[dict], int]:
    """Nội dung các trang tu..den (đánh số từ 1, giữ số trang thật trong file)."""
    khoi: list[dict] = []
    with _mo_pdf(path) as doc:
        if doc.page_count > TOI_DA_TRANG:
            raise LoiDoc(f"File có {doc.page_count} trang, quá {TOI_DA_TRANG} trang. Hãy tách nhỏ rồi đẩy lại.")
        den = min(den or doc.page_count, doc.page_count)
        for i in range(tu, den + 1):
            page = doc[i - 1]
            chu = unicodedata.normalize("NFC", page.get_text()).strip()
            if len(chu) >= CHU_TOI_THIEU:
                khoi.append({"type": "text", "text": f"=== Trang {i} (chữ trong file) ===\n{chu}"})
            else:
                anh = page.get_pixmap(dpi=150).tobytes("jpeg", jpg_quality=80)
                khoi.append({"type": "text", "text": f"=== Trang {i} (ảnh) ==="})
                khoi.append({"type": "image", "source": {"type": "base64", "media_type": "image/jpeg",
                                                         "data": base64.standard_b64encode(anh).decode()}})
        return khoi, doc.page_count


def cac_luot(so_trang: int) -> list[tuple[int, int, int]]:
    """Chia file thành các lượt (từ, đến, đọc nốt đến). Giấy bắt đầu trong [từ, đến] thuộc lượt đó."""
    luot = []
    tu = 1
    while tu <= so_trang:
        den = min(tu + MOT_LUOT - 1, so_trang)
        luot.append((tu, den, min(den + DOC_NOI, so_trang)))
        tu = den + 1
    return luot


def chu_docx(path: Path) -> str:
    """Lấy chữ trong file Word (.docx), bảng ghi mỗi dòng các ô cách nhau bằng " | "."""
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    with zipfile.ZipFile(path) as z:
        goc = ElementTree.fromstring(z.read("word/document.xml"))
    dong: list[str] = []
    for el in goc.find("w:body", ns):
        tag = el.tag.split("}")[1]
        if tag == "p":
            dong.append("".join(t.text or "" for t in el.iter(f"{{{ns['w']}}}t")))
        elif tag == "tbl":
            for tr in el.iter(f"{{{ns['w']}}}tr"):
                o = ["".join(t.text or "" for t in tc.iter(f"{{{ns['w']}}}t")) for tc in tr.findall("w:tc", ns)]
                dong.append(" | ".join(o))
    return unicodedata.normalize("NFC", "\n".join(dong))


def noi_dung_file(path: Path) -> tuple[list[dict], int]:
    duoi = path.suffix.lower()
    if duoi == ".pdf":
        return noi_dung_pdf(path)
    if duoi == ".docx":
        return [{"type": "text", "text": "=== Trang 1 (file Word) ===\n" + chu_docx(path)}], 1
    if duoi == ".doc":
        raise LoiDoc("File Word đời cũ (.doc) chưa đọc được. Mở bằng Word, lưu thành .docx rồi đẩy lại.")
    raise LoiDoc("Chỉ đọc được file PDF hoặc Word (.docx).")


# ---------- Gọi AI ----------
def doc_file(path: Path) -> tuple[list[dict], int]:
    """Trả về (danh sách giấy dạng dict, số trang). File dài thì đọc thành nhiều lượt."""
    duoi = path.suffix.lower()
    if duoi == ".pdf":
        so_trang = so_trang_pdf(path)
        if so_trang > TOI_DA_TRANG:
            raise LoiDoc(f"File có {so_trang} trang, quá {TOI_DA_TRANG} trang. Hãy tách nhỏ rồi đẩy lại.")
        luot = cac_luot(so_trang)
    else:
        noi_dung_file(path)  # báo lỗi sớm với file không đọc được
        so_trang, luot = 1, [(1, 1, 1)]
    _kiem_tra_khoa()
    giay: list[dict] = []
    for tu, den, noi in luot:
        if duoi == ".pdf":
            khoi, _ = noi_dung_pdf(path, tu, noi)
        else:
            khoi, _ = noi_dung_file(path)
        if len(luot) == 1:
            loi_dan = f"Tên file: {path.name}. Hãy tách và đọc các giấy trong file."
        else:
            loi_dan = (f"Tên file: {path.name} (dài {so_trang} trang, đây là phần trang {tu}–{noi}). "
                       f"Chỉ trả về các giấy BẮT ĐẦU từ trang {tu} đến trang {den}"
                       + (f"; các trang {den + 1}–{noi} chỉ để đọc nốt giấy đang dở, không trả về giấy bắt đầu ở đó."
                          if noi > den else ".")
                       + " Giữ đúng số trang như ghi ở đầu mỗi trang.")
        for g in _goi_ai(khoi, loi_dan):
            if len(luot) == 1 or tu <= (g.get("trang_dau") or tu) <= den:
                giay.append(g)
    return giay, so_trang


def _kiem_tra_khoa() -> None:
    if not (os.getenv("ANTHROPIC_API_KEY") or os.getenv("ANTHROPIC_AUTH_TOKEN")):
        raise LoiDoc("Chưa có khóa AI. Dán khóa vào dòng ANTHROPIC_API_KEY trong file .env rồi khởi động lại ứng dụng.")


def _goi_ai(khoi: list[dict], loi_dan: str) -> list[dict]:
    client = anthropic.Anthropic(timeout=600)
    try:
        with client.messages.stream(
            model=_model(),
            max_tokens=64000,
            system=HUONG_DAN,
            output_config={"effort": os.getenv("ANTHROPIC_EFFORT") or "medium",
                           "format": {"type": "json_schema", "schema": SCHEMA}},
            messages=[{"role": "user", "content": [*khoi, {"type": "text", "text": loi_dan}]}],
        ) as stream:
            msg = stream.get_final_message()
        chi_phi.ghi("doc_file", _model(), msg.usage)
    except anthropic.AuthenticationError:
        raise LoiDoc("Khóa AI (ANTHROPIC_API_KEY) trong file .env không đúng hoặc chưa có.")
    except anthropic.PermissionDeniedError:
        raise LoiDoc("Khóa AI không có quyền dùng mô hình này.")
    except anthropic.NotFoundError:
        raise LoiDoc(f"Không tìm thấy mô hình AI \"{_model()}\". Kiểm tra ANTHROPIC_MODEL trong file .env.")
    except anthropic.RateLimitError:
        raise LoiDoc("AI đang quá tải hoặc đã dùng hết hạn mức. Thử lại sau ít phút.")
    except anthropic.BadRequestError as e:
        if "credit" in str(e).lower() or "billing" in str(e).lower():
            raise LoiDoc("Tài khoản AI đã hết tiền. Nạp thêm rồi bấm Đọc lại.")
        raise LoiDoc(f"AI không nhận file này: {e.message}")
    except anthropic.APIStatusError as e:
        raise LoiDoc(f"Máy chủ AI báo lỗi ({e.status_code}). Thử lại sau.")
    except anthropic.APIConnectionError:
        raise LoiDoc("Không kết nối được tới AI. Kiểm tra mạng Internet rồi bấm Đọc lại.")
    if msg.stop_reason == "refusal":
        raise LoiDoc("AI từ chối đọc file này.")
    if msg.stop_reason == "max_tokens":
        raise LoiDoc("File quá dài, AI chưa đọc hết. Hãy tách file nhỏ hơn rồi đẩy lại.")
    chu = next((b.text for b in msg.content if b.type == "text"), "")
    return doc_ket_qua(chu)


def doc_ket_qua(chu: str) -> list[dict]:
    """Kiểm tra câu trả lời của AI đúng khung, trả về danh sách giấy."""
    try:
        kq = KetQuaDoc.model_validate(json.loads(chu))
    except (json.JSONDecodeError, ValidationError):
        raise LoiDoc("AI trả lời sai khung, chưa dùng được. Bấm Đọc lại để thử lần nữa.")
    return [_rong_thanh_none(g.model_dump(), Giay) for g in kq.giay]


def _rong_thanh_none(d: dict, mo_hinh) -> dict:
    """AI trả chuỗi rỗng cho ô không có (khung gửi AI không cho dùng quá 16 ô 'có thể trống'); đổi lại thành None."""
    for ten, truong in mo_hinh.model_fields.items():
        gt = d.get(ten)
        if gt == "" and type(None) in typing.get_args(truong.annotation):
            d[ten] = None
        elif isinstance(gt, list):
            goc = typing.get_args(truong.annotation)
            if goc and isinstance(goc[0], type) and issubclass(goc[0], BaseModel):
                d[ten] = [_rong_thanh_none(x, goc[0]) for x in gt]
    return d


# ---------- Chuẩn hóa giá trị ----------
def gon(s: str | None) -> str:
    """So sánh mềm: bỏ dấu cách, chữ thường, dấu phẩy thành chấm, các dấu phân cách coi như một."""
    s = unicodedata.normalize("NFC", s or "").lower()
    s = re.sub(r"\s+", "", s).replace(",", ".")
    return re.sub(r"[–—\-;/:]", "|", s)
