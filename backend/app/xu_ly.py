"""So giấy AI đọc được với sổ: tìm vị trí, áp quy tắc kiểm tra, cập nhật, ghi nhật ký, hoàn tác."""
import re
import unicodedata
from dataclasses import dataclass, field
from datetime import date, datetime

from sqlalchemy import Date, DateTime, select
from sqlalchemy.orm import Session, object_session

from app.bang_theo_doi import doc_ngay
from app.cai_dat import chu_ky
from app.doc_giay import gon
from app.models import FileTaiLen, LanKiemDinh, NhatKy, Phieu, ThayThe, ViTri

# Trạng thái phiếu
TU_CAP_NHAT, CHO_XEM, DA_CAP_NHAT, BO_QUA, TRUNG, LUU_KEM, DA_HOAN_TAC = (
    "Tự cập nhật", "Chờ xem", "Đã cập nhật", "Bỏ qua", "Trùng", "Lưu kèm", "Đã hoàn tác")
GCN, BIEN_BAN, KQ, KHAC = "GCN đầy đủ", "Biên bản kiểm định", "Chỉ trang kết quả", "Khác"


# ---------- Ngày tháng ----------
def ngay(s: str | None) -> date | None:
    if not s:
        return None
    return doc_ngay(re.sub(r"[.\-]", "/", s.strip()))


def ghi(d: date | None) -> str:
    return d.strftime("%d/%m/%Y") if d else ""


def cong_nam(d: date, n: int) -> date:
    try:
        return d.replace(year=d.year + n)
    except ValueError:  # 29/2
        return d.replace(year=d.year + n, day=28)


def dao_ngay(d: date | None) -> date | None:
    """04/12/2024 -> 12/04/2024 (đảo ngày và tháng), không đảo được thì None."""
    if not d or d.day > 12 or d.day == d.month:
        return None
    try:
        return date(d.year, d.day, d.month)
    except ValueError:
        return None


def ngay_giay(g: dict) -> date | None:
    return ngay(g.get("ngay_thuc_hien")) or ngay(g.get("ngay_cap"))


def ngay_lan(k: LanKiemDinh) -> date | None:
    return k.ngay_thuc_hien or k.ngay_cap


def _khoa_ngay(k: LanKiemDinh) -> date:
    return ngay_lan(k) or date.min


# ---------- Thiết bị đang lắp ----------
def lan_hien_tai(vt: ViTri) -> list[LanKiemDinh]:
    """Các lần của thiết bị đang lắp, mới nhất trước."""
    ds = [k for k in vt.lich_su if not k.so_che_tao or gon(k.so_che_tao) == gon(vt.so_che_tao)]
    return sorted(ds, key=_khoa_ngay, reverse=True)


def tom_tat_kq(k: LanKiemDinh | None) -> str:
    if not k or not (k.hang_muc or k.sai_so_cong_to or k.sai_so_tu_ti):
        return "Chưa có kết quả"
    phan = [k.ket_luan or ""]
    if k.hang_muc:
        dat = sum(1 for h in k.hang_muc if not str(h.get("kq", "")).startswith("Không"))
        phan.append(f"{dat}/{len(k.hang_muc)} hạng mục đạt")
    so_diem = len(k.sai_so_cong_to or k.sai_so_tu_ti or [])
    if so_diem:
        phan.append(f"{so_diem} điểm sai số")
    return " · ".join(p for p in phan if p)


def tom_tat(vt: ViTri) -> dict[str, str]:
    """Các mục hiện cho người dùng để so trước/sau khi cập nhật."""
    ds = lan_hien_tai(vt)
    moi = ds[0] if ds else None
    muc = {"Số chế tạo": vt.so_che_tao, "Kiểu": vt.kieu}
    if vt.loai != "Công tơ":
        muc |= {"Nhà sản xuất": vt.nsx, "Tỷ số": vt.ty_so, "Dung lượng": vt.dung_luong}
    muc |= {
        "Cấp chính xác": vt.cap_chinh_xac,
        "Ngày kiểm định": ghi(ngay_lan(moi)) if moi else "",
        "Số tem": moi.so_tem if moi else "",
        "Kết quả kiểm định gần nhất": tom_tat_kq(moi),
        "Hạn": f"{ghi(vt.han)} ({vt.han_nguon})" if vt.han else "Chưa có hạn",
        "Kế hoạch": ghi(vt.ke_hoach),
        "Lịch sử kiểm định": f"{len(ds)} lần",
        "Thiết bị đã tháo": ", ".join(t.so_che_tao for t in vt.thay_the) or "Không có",
    }
    return {k: v or "" for k, v in muc.items()}


def khac_nhau(truoc: dict, sau: dict) -> list[dict]:
    return [{"muc": k, "cu": truoc.get(k, ""), "moi": v} for k, v in sau.items() if truoc.get(k, "") != v]


# ---------- Chụp và khôi phục vị trí (dùng cho hoàn tác và xem trước) ----------
def _ra(v):
    return v.isoformat() if isinstance(v, date) else v


def _vao(cot, v):
    if v is None:
        return None
    if isinstance(cot.type, DateTime):
        return datetime.fromisoformat(v)
    if isinstance(cot.type, Date):
        return date.fromisoformat(v)
    return v


def _hang(obj) -> dict:
    return {c.key: _ra(getattr(obj, c.key)) for c in obj.__table__.columns}


def chup(vt: ViTri) -> dict:
    return {"cot": _hang(vt), "lan": [_hang(k) for k in vt.lich_su], "thay_the": [_hang(t) for t in vt.thay_the]}


def _tao(cls, d: dict):
    cols = cls.__table__.columns
    return cls(**{k: _vao(cols[k], v) for k, v in d.items()})


def khoi_phuc(db: Session, vt: ViTri, anh: dict) -> None:
    cols = ViTri.__table__.columns
    for k, v in anh["cot"].items():
        if k != "id":
            setattr(vt, k, _vao(cols[k], v))
    for k in list(vt.lich_su):
        vt.lich_su.remove(k)
    for t in list(vt.thay_the):
        vt.thay_the.remove(t)
    db.flush()
    for d in anh["lan"]:
        vt.lich_su.append(_tao(LanKiemDinh, d))
    for d in anh["thay_the"]:
        vt.thay_the.append(_tao(ThayThe, d))
    db.flush()


# ---------- Tìm vị trí ----------
def _chu(s: str) -> str:
    return unicodedata.normalize("NFC", s or "").lower()


def tim_theo_noi_su_dung(db: Session, noi: str | None, loai: str | None) -> ViTri | None:
    """"TI 271 – Pha C – Nhà máy Thủy Điện Đồng Nai 3" -> vị trí Đồng Nai 3 / TI 271 / pha C."""
    if not noi or not loai:
        return None
    t = _chu(noi)
    m = re.search(r"đồng\s*nai\s*(\d)", t)
    if not m:
        return None
    nha_may = f"Đồng Nai {m.group(1)}"
    pha = re.search(r"pha\s*([abc])\b", t)
    tu = [x for x in re.split(r"[^0-9a-zà-ỹđ_]+", t) if x]
    ghep = {"".join(tu[i:j]) for i in range(len(tu)) for j in range(i + 1, min(i + 4, len(tu)) + 1)}
    ung = [v for v in db.scalars(select(ViTri).where(ViTri.nha_may == nha_may, ViTri.loai == loai))
           if re.sub(r"\s+", "", _chu(v.ten)) in ghep]
    if loai != "Công tơ":
        if not pha:
            return None
        ung = [v for v in ung if (v.pha or "").lower() == pha.group(1)]
    ung.sort(key=lambda v: len(v.ten), reverse=True)
    return ung[0] if ung else None


def tim_theo_so_che_tao(db: Session, so: str | None, loai: str | None) -> ViTri | None:
    if not so:
        return None
    q = select(ViTri)
    if loai:
        q = q.where(ViTri.loai == loai)
    return next((v for v in db.scalars(q) if v.so_che_tao and gon(v.so_che_tao) == gon(so)), None)


def tim_thiet_bi_da_thao(db: Session, so: str | None) -> ThayThe | None:
    if not so:
        return None
    return next((t for t in db.scalars(select(ThayThe)) if gon(t.so_che_tao) == gon(so)), None)


# ---------- Bảng sai số ----------
def bang_cong_to(g: dict) -> list[dict]:
    return [{"stt": r["stt"], "u": r.get("dien_ap") or "", "tai": r["tai"], "pha": r["pha"], "pf": r["cos"],
             "wh1": r.get("giao_wh") or "", "varh1": r.get("giao_varh") or "",
             "wh2": r.get("nhan_wh") or "", "varh2": r.get("nhan_varh") or ""} for r in g.get("sai_so_cong_to") or []]


def bang_tu_ti(g: dict) -> list[dict]:
    return [{"cuon": r["cuon"], "dungLuong": r["dung_luong"], "muc": r["muc"], "f": r.get("f") or "", "d": r.get("delta") or ""}
            for r in g.get("sai_so_tu_ti") or []]


def _so_khop(v: str) -> str:
    return gon(v).replace("+", "")


def _van_tay(rows: list[dict] | None) -> tuple:
    return tuple(tuple(_so_khop(str(x)) for x in r.values()) for r in rows or [])


def van_tay_giay(g: dict) -> tuple:
    return _van_tay(bang_cong_to(g)) or _van_tay(bang_tu_ti(g))


def van_tay_lan(k: LanKiemDinh) -> tuple:
    return _van_tay(k.sai_so_cong_to) or _van_tay(k.sai_so_tu_ti)


def thieu_dau(g: dict) -> list[dict]:
    """R13: trong một dòng F/δ (cùng cuộn, cùng dung lượng), một số không có dấu trong khi các số khác đều có."""
    nhom: dict[tuple, list[tuple[str, str, str]]] = {}
    for r in g.get("sai_so_tu_ti") or []:
        for cot in ("f", "delta"):
            v = (r.get(cot) or "").strip()
            if v and v != "/":
                nhom.setdefault((r["cuon"], r["dung_luong"], cot), []).append((r["muc"], v, cot))
    loi = []
    for (cuon, dl, cot), ds in nhom.items():
        co_dau = [v for _, v, _ in ds if v[0] in "+-−"]
        khong = [(m, v) for m, v, _ in ds if v[0] not in "+-−" and re.sub(r"[0,.]", "", v)]
        if len(co_dau) >= 2 and len(khong) == 1:
            m, v = khong[0]
            loi.append({"ma": "thieu_dau", "o": f"{cuon} · {dl} · {m} · {'F' if cot == 'f' else 'δ'}",
                        "ly_do": f'Ghi "{v}" không có dấu + hoặc −, trong khi các số khác của dòng này đều có dấu'})
    return loi


# ---------- Đánh giá một giấy ----------
@dataclass
class DanhGia:
    vi_tri: ViTri | None = None
    cach_tim: str = ""
    ke_hoach: str = ""  # luu_kem / trung / moi / lich_su / thay_lan / bo_sung_kq / thay_thiet_bi / thiet_bi_cu
    lan: LanKiemDinh | None = None  # lần bị ghi đè hoặc được bổ sung kết quả
    canh_bao: list[dict] = field(default_factory=list)
    chan: bool = False
    ghi_chu: str = ""

    def them(self, ma: str, o: str, ly_do: str):
        self.canh_bao.append({"ma": ma, "o": o, "ly_do": ly_do})


def _thieu(dg: DanhGia, o: str, ly_do: str):
    dg.them("thieu_bat_buoc", o, ly_do)
    dg.chan = True


def tim_trung(db: Session, g: dict, bo_qua_phieu: int | None) -> str | None:
    """R12: cùng số chế tạo, cùng ngày, cùng bảng sai số với một lần đã có (hoặc một phiếu đang chờ xem)."""
    vt_g = van_tay_giay(g)
    d = ngay_giay(g)
    so = g.get("so_che_tao") or g.get("so_san_xuat_trang_kq")
    if not vt_g or not d or not so:
        return None
    for k in db.scalars(select(LanKiemDinh).where(LanKiemDinh.so_che_tao.is_not(None))):
        if gon(k.so_che_tao) == gon(so) and ngay_lan(k) == d and van_tay_lan(k) == vt_g:
            return f'trùng với lần {ghi(d)} đã có trong sổ (file "{k.file}")'
    for p in db.scalars(select(Phieu).where(Phieu.trang_thai == CHO_XEM)):
        if p.id != bo_qua_phieu and gon(p.du_lieu.get("so_che_tao")) == gon(so) and ngay_giay(p.du_lieu) == d \
                and van_tay_giay(p.du_lieu) == vt_g:
            return f'trùng với phiếu đang chờ xem từ file "{p.file.ten}"'
    return None


def danh_gia(db: Session, g: dict, phieu_id: int | None = None) -> DanhGia:
    dg = DanhGia()
    loai_giay = g.get("loai_giay")
    if loai_giay == KHAC:
        dg.ke_hoach = "luu_kem"
        dg.ghi_chu = f"{g.get('mo_ta') or 'Giấy khác'}: chỉ lưu kèm làm file gốc, không đọc sai số"
        return dg
    loai = g.get("loai_thiet_bi")
    so = (g.get("so_che_tao") or "").strip() or None
    d = ngay_giay(g)

    trung = tim_trung(db, g, phieu_id)
    if trung:
        dg.ke_hoach, dg.ghi_chu = "trung", trung
        return dg

    # ----- Chỉ trang kết quả: ghép vào lần đã có theo số GCN hoặc số sản xuất -----
    if loai_giay == KQ:
        so_gcn = g.get("so_gcn_trang_kq") or g.get("so_gcn")
        so_sx = g.get("so_san_xuat_trang_kq") or so
        lan = None
        if so_gcn:
            lan = next((k for k in db.scalars(select(LanKiemDinh).where(LanKiemDinh.so_gcn.is_not(None)))
                        if gon(k.so_gcn) == gon(so_gcn)), None)
            if lan:
                dg.cach_tim = f"theo số GCN {lan.so_gcn}"
        if not lan and so_sx:
            vt = tim_theo_so_che_tao(db, so_sx, loai)
            if vt:
                ds = [k for k in lan_hien_tai(vt) if k.nguon == "GCN"]
                lan = next((k for k in ds if not (k.hang_muc or k.sai_so_cong_to or k.sai_so_tu_ti)), ds[0] if ds else None)
                dg.cach_tim = f"theo số sản xuất {so_sx}"
        if not lan:
            _thieu(dg, "Số GCN", "Không tìm thấy lần kiểm định nào trong sổ có số GCN hoặc số sản xuất ghi trên trang kết quả")
            return dg
        dg.vi_tri, dg.lan, dg.ke_hoach = lan.vi_tri, lan, "bo_sung_kq"
        if so_sx and lan.so_che_tao and gon(so_sx) != gon(lan.so_che_tao):
            dg.them("lech_so_che_tao", "Số sản xuất", f"Trang kết quả ghi {so_sx}, lần kiểm định trong sổ là của {lan.so_che_tao}")
        _quy_tac_chung(dg, g)
        return dg

    # ----- Bắt buộc -----
    if not so:
        _thieu(dg, "Số chế tạo", "Thiếu số chế tạo")
    if not g.get("ket_luan"):
        _thieu(dg, "Kết luận", "Thiếu kết luận Đạt / Không đạt")
    if loai_giay == GCN:
        if not g.get("so_gcn"):
            _thieu(dg, "Số GCN", "Thiếu số giấy chứng nhận")
        if not g.get("hieu_luc_den"):
            _thieu(dg, "Hiệu lực đến", "Thiếu ngày hiệu lực")
        elif not ngay(g.get("hieu_luc_den")):
            _thieu(dg, "Hiệu lực đến", f'"{g.get("hieu_luc_den")}" không phải ngày dd/mm/yyyy')

    # ----- Tìm vị trí -----
    vt = tim_theo_so_che_tao(db, so, loai)
    if vt:
        dg.vi_tri, dg.cach_tim = vt, "theo số chế tạo"
    else:
        cu = tim_thiet_bi_da_thao(db, so)
        if cu:
            dg.vi_tri, dg.cach_tim, dg.ke_hoach = cu.vi_tri, "theo số chế tạo của thiết bị đã tháo", "thiet_bi_cu"
            dg.them("thay_the", "Số chế tạo", f"{so} là thiết bị đã tháo khỏi vị trí này: giấy sẽ vào Lịch sử thay thế")
        else:
            vt = tim_theo_noi_su_dung(db, g.get("noi_su_dung"), loai)
            if vt:
                dg.vi_tri, dg.cach_tim = vt, "theo Nơi sử dụng (số chế tạo khác thiết bị đang lắp)"
    if not dg.vi_tri:
        _thieu(dg, "Nơi sử dụng", "Không xác định được vị trí: số chế tạo không có trong sổ và không nhận ra Nơi sử dụng")
        _quy_tac_chung(dg, g)
        return dg
    vt = dg.vi_tri
    ds = lan_hien_tai(vt)
    moi_nhat = next((ngay_lan(k) for k in ds if ngay_lan(k)), None)

    if not dg.ke_hoach and dg.cach_tim.startswith("theo Nơi sử dụng"):
        # R11: thay thế thiết bị
        if g.get("ket_luan") == "Không đạt" or (d and moi_nhat and d < moi_nhat):
            dg.ke_hoach = "thiet_bi_cu"
            dg.them("thay_the", "Số chế tạo", f"Vị trí đang lắp {vt.so_che_tao}, giấy ghi {so} "
                    f"({'Không đạt' if g.get('ket_luan') == 'Không đạt' else 'cũ hơn lần ' + ghi(moi_nhat)}): "
                    f"coi là thiết bị đã tháo, đưa vào Lịch sử thay thế, không đổi thiết bị đang lắp")
        else:
            dg.ke_hoach = "thay_thiet_bi"
            dg.them("thay_the", "Số chế tạo", f"Thay thế: {vt.so_che_tao} → {so}. Cập nhật sẽ chuyển {vt.so_che_tao} vào Lịch sử thay thế")

    if not dg.ke_hoach:
        # R6: số GCN đã có
        so_gcn = g.get("so_gcn")
        if so_gcn:
            cu = next((k for k in vt.lich_su if k.so_gcn and gon(k.so_gcn) == gon(so_gcn)), None)
            if cu:
                dg.ke_hoach, dg.lan = "thay_lan", cu
                dg.them("trung_gcn", "Số GCN", f"Số GCN {so_gcn} đã có trong sổ (lần {ghi(ngay_lan(cu))}). Bấm Cập nhật để ghi đè, Bỏ qua để giữ bản cũ")
    if not dg.ke_hoach and d:
        # R8: cùng lần kiểm định nhưng ngày hoặc tem khác sổ
        for k in ds:
            kd = ngay_lan(k)
            if kd == d or (kd and dao_ngay(kd) == d):
                if kd != d:
                    dg.them("lech_voi_so", "Ngày thực hiện", f"Giấy ghi {ghi(d)}, sổ ghi {ghi(kd)} – nghi đảo ngày/tháng. Cập nhật sẽ dùng ngày trên giấy")
                elif k.nguon != "Bảng theo dõi" and k.so_tem and g.get("so_tem") and gon(k.so_tem) != gon(g.get("so_tem")):
                    dg.them("lech_voi_so", "Số tem", f"Giấy ghi {g.get('so_tem')}, sổ ghi {k.so_tem} cho cùng lần {ghi(d)}")
                if k.nguon == "Bảng theo dõi" or (k.nguon == "Biên bản" and loai_giay == GCN):
                    dg.ke_hoach, dg.lan = "thay_lan", k
                break
    if not dg.ke_hoach:
        if d and moi_nhat and d < moi_nhat:
            dg.ke_hoach = "lich_su"  # R9: không làm phiếu phải chờ
            dg.ghi_chu = f"Giấy cũ hơn lần {ghi(moi_nhat)} trong sổ: chỉ thêm vào lịch sử, không đổi hạn"
        else:
            dg.ke_hoach = "moi"

    # R2, R3
    if g.get("so_gcn") and g.get("so_gcn_trang_kq") and gon(g["so_gcn"]) != gon(g["so_gcn_trang_kq"]):
        dg.them("lech_so_gcn", "Số GCN", f"Trang GCN ghi {g['so_gcn']}, trang kết quả ghi {g['so_gcn_trang_kq']}")
    if so and g.get("so_san_xuat_trang_kq") and gon(so) != gon(g["so_san_xuat_trang_kq"]):
        dg.them("lech_so_che_tao", "Số chế tạo", f"Trang GCN ghi {so}, trang kết quả ghi số sản xuất {g['so_san_xuat_trang_kq']}")
    # R4
    nc, hl, th = ngay(g.get("ngay_cap")), ngay(g.get("hieu_luc_den")), ngay(g.get("ngay_thuc_hien"))
    if nc and hl and hl <= nc:
        dg.them("ngay_sai", "Hiệu lực đến", f"Hiệu lực đến {ghi(hl)} không sau ngày cấp {ghi(nc)}")
    if nc and th and th > nc:
        dg.them("ngay_sai", "Ngày thực hiện", f"Ngày thực hiện {ghi(th)} sau ngày cấp {ghi(nc)}")
    _quy_tac_chung(dg, g)
    return dg


def _quy_tac_chung(dg: DanhGia, g: dict):
    # R5
    for o in g.get("o_khong_chac") or []:
        dg.them("ai_khong_chac", o.get("o", ""), f"AI đọc không chắc: {o.get('ly_do', '')}")
    # R7
    khong_dat = [h["ten"] for h in g.get("hang_muc") or [] if str(h.get("ket_qua", "")).strip().lower().startswith("không")]
    if g.get("ket_luan") == "Không đạt" or khong_dat:
        dg.them("khong_dat", "Kết luận", "Kết luận Không đạt" + (f" (hạng mục: {', '.join(khong_dat)})" if khong_dat else ""))
    # R13
    dg.canh_bao.extend(thieu_dau(g))


# ---------- Cập nhật sổ ----------
def lan_tu_giay(g: dict, so_che_tao: str | None, f: FileTaiLen | None) -> LanKiemDinh:
    tt = [[m["ten"], m["gia_tri"]] for m in g.get("thong_tin_them") or []]
    for nhan, k in (("Năm sản xuất", "nam_san_xuat"), ("Nơi sử dụng", "noi_su_dung"), ("Kết luận trên giấy", "ket_luan_nguyen_van")):
        if g.get(k):
            tt.append([nhan, g[k]])
    trang = f"{g.get('trang_dau')}" + (f"–{g.get('trang_cuoi')}" if g.get("trang_cuoi") and g.get("trang_cuoi") != g.get("trang_dau") else "")
    return LanKiemDinh(
        so_che_tao=so_che_tao, nguon="GCN" if g.get("loai_giay") == GCN else "Biên bản",
        ngay_thuc_hien=ngay(g.get("ngay_thuc_hien")), ngay_cap=ngay(g.get("ngay_cap")), hieu_luc_den=ngay(g.get("hieu_luc_den")),
        so_gcn=g.get("so_gcn"), so_tem=g.get("so_tem"), ket_luan=g.get("ket_luan"),
        don_vi=g.get("don_vi_kiem_dinh"), phuong_phap=g.get("phuong_phap"),
        file=f.ten if f else None, file_id=f.id if f else None, trang=trang, thong_tin=tt or None,
        hang_muc=[{"ten": h["ten"], "kq": h["ket_qua"]} for h in g.get("hang_muc") or []] or None,
        sai_so_cong_to=bang_cong_to(g) or None, sai_so_tu_ti=bang_tu_ti(g) or None,
    )


THONG_SO = {"Công tơ": ("kieu", "cap_chinh_xac"), "TU": ("kieu", "nsx", "ty_so", "cap_chinh_xac", "dung_luong"),
            "TI": ("kieu", "nsx", "ty_so", "cap_chinh_xac", "dung_luong")}
TU_GIAY = {"kieu": "kieu", "nsx": "nha_san_xuat", "ty_so": "ty_so", "cap_chinh_xac": "cap_chinh_xac", "dung_luong": "dung_luong"}


def _cap_nhat_thong_so(vt: ViTri, g: dict, luon: bool = False):
    for cot in THONG_SO[vt.loai]:
        v = g.get(TU_GIAY[cot])
        if v and (luon or gon(v) != gon(getattr(vt, cot))):
            setattr(vt, cot, v)


def _cap_nhat_han(vt: ViTri, lan: LanKiemDinh):
    """Lần mới là lần mới nhất của thiết bị đang lắp và là GCN có hiệu lực: đổi hạn và kế hoạch."""
    ds = lan_hien_tai(vt)
    if not ds or ds[0] is not lan:
        return False
    if lan.nguon == "GCN" and lan.hieu_luc_den:
        vt.han, vt.han_nguon = lan.hieu_luc_den, f"theo GCN {lan.so_gcn}"
        vt.ke_hoach = cong_nam(lan.hieu_luc_den, chu_ky(object_session(vt), vt.loai))
    return True


def ap_dung(db: Session, dg: DanhGia, g: dict, f: FileTaiLen | None) -> None:
    vt = dg.vi_tri
    kh = dg.ke_hoach
    if kh == "bo_sung_kq":
        k = dg.lan
        moi = lan_tu_giay(g, k.so_che_tao, f)
        k.hang_muc = moi.hang_muc or k.hang_muc
        k.sai_so_cong_to = moi.sai_so_cong_to or k.sai_so_cong_to
        k.sai_so_tu_ti = moi.sai_so_tu_ti or k.sai_so_tu_ti
        k.so_gcn = k.so_gcn or moi.so_gcn
        k.ket_luan = k.ket_luan or moi.ket_luan
        k.trang = f"{k.trang or ''}; kết quả: {moi.trang} ({moi.file})".strip("; ")
        db.flush()
        return
    if kh == "thiet_bi_cu":
        so = g["so_che_tao"]
        tt = next((t for t in vt.thay_the if gon(t.so_che_tao) == gon(so)), None)
        if not tt:
            tt = ThayThe(so_che_tao=so, kieu=g.get("kieu"))
            vt.thay_the.append(tt)
        d = ngay_giay(g)
        if d and (not tt.den_ngay or d > tt.den_ngay):
            tt.den_ngay = d
            tt.ket_luan = g.get("ket_luan_nguyen_van") or g.get("ket_luan")
        vt.lich_su.append(lan_tu_giay(g, so, f))
        db.flush()
        return
    if kh == "thay_thiet_bi":
        cu = [k for k in vt.lich_su if gon(k.so_che_tao) == gon(vt.so_che_tao)]
        tu = min((ngay_lan(k) for k in cu if ngay_lan(k)), default=None)
        vt.thay_the.append(ThayThe(so_che_tao=vt.so_che_tao or "", kieu=vt.kieu, tu_ngay=tu, den_ngay=ngay_giay(g)))
        vt.so_che_tao = g["so_che_tao"]
        _cap_nhat_thong_so(vt, g, luon=True)
        if vt.pdm or vt.so_qd_pdm:  # R14
            vt.can_xem = "Thiết bị mới thay thế: hạn PDM và số QĐ PDM có thể vẫn là của thiết bị cũ, nhập lại bằng nút Sửa"
        vt.han, vt.han_nguon = None, None
    if kh == "thay_lan" and dg.lan is not None:
        vt.lich_su.remove(dg.lan)
        db.flush()
    lan = lan_tu_giay(g, vt.so_che_tao, f)
    vt.lich_su.append(lan)
    db.flush()
    if _cap_nhat_han(vt, lan) and kh != "thay_thiet_bi":
        _cap_nhat_thong_so(vt, g)
    db.flush()


def xem_truoc(db: Session, dg: DanhGia, g: dict, f: FileTaiLen | None) -> list[dict]:
    """Các thay đổi sẽ áp dụng (áp thử rồi trả lại như cũ)."""
    if not dg.vi_tri or dg.ke_hoach in ("luu_kem", "trung") or dg.chan:
        return []
    vt = dg.vi_tri
    anh = chup(vt)
    truoc = tom_tat(vt)
    ap_dung(db, dg, g, f)
    sau = tom_tat(vt)
    khoi_phuc(db, vt, anh)
    return khac_nhau(truoc, sau)


def tieu_de(g: dict) -> str:
    if g.get("loai_giay") == KHAC:
        return g.get("mo_ta") or "Giấy khác"
    loai = g.get("loai_thiet_bi") or "Thiết bị"
    so = g.get("so_che_tao") or g.get("so_san_xuat_trang_kq") or "chưa rõ số"
    return f"{'Kết quả ' if g.get('loai_giay') == KQ else ''}{loai} {so}"


def _ten_vi_tri(vt: ViTri | None) -> str:
    if not vt:
        return ""
    return f"{vt.loai if not vt.ten.startswith(vt.loai) else ''} {vt.ten}{' pha ' + vt.pha if vt.pha else ''} – {vt.nha_may}".strip()


def danh_gia_phieu(db: Session, p: Phieu) -> DanhGia:
    dg = danh_gia(db, p.du_lieu, p.id)
    p.vi_tri_id = dg.vi_tri.id if dg.vi_tri else None
    p.cach_tim = f"{_ten_vi_tri(dg.vi_tri)} ({dg.cach_tim})" if dg.vi_tri else None
    p.canh_bao = dg.canh_bao
    p.ghi_chu = dg.ghi_chu or None
    p.thay_doi = xem_truoc(db, dg, p.du_lieu, p.file)
    p.tieu_de = tieu_de(p.du_lieu)
    if dg.vi_tri:  # xem trước có thể làm mới đối tượng: lấy lại vị trí sau khi khôi phục
        dg.vi_tri = db.get(ViTri, dg.vi_tri.id)
        if dg.lan is not None:
            dg.lan = db.get(LanKiemDinh, dg.lan.id)
    return dg


def _ghi_so(db: Session, p: Phieu, dg: DanhGia, cach: str, nguoi: str | None = None) -> NhatKy:
    vt = dg.vi_tri
    anh = chup(vt)
    truoc = tom_tat(vt)
    ap_dung(db, dg, p.du_lieu, p.file)
    nk = NhatKy(luc=datetime.now(), phieu_id=p.id, vi_tri_id=vt.id, file=p.file.ten, cach=cach,
                thay_doi=khac_nhau(truoc, tom_tat(vt)), truoc=anh, nguoi=nguoi)
    db.add(nk)
    p.thay_doi = nk.thay_doi
    return nk


def tao_phieu(db: Session, f: FileTaiLen, g: dict) -> Phieu:
    trang = f"{g.get('trang_dau')}" + (f"–{g.get('trang_cuoi')}" if g.get("trang_cuoi") and g.get("trang_cuoi") != g.get("trang_dau") else "")
    p = Phieu(file=f, trang=trang, kieu_giay=g.get("loai_giay") or KHAC, tieu_de=tieu_de(g), du_lieu=g,
              canh_bao=[], thay_doi=[], trang_thai=CHO_XEM, luc=datetime.now())
    db.add(p)
    db.flush()
    dg = danh_gia_phieu(db, p)
    if dg.ke_hoach == "luu_kem":
        p.trang_thai = LUU_KEM
    elif dg.ke_hoach == "trung":
        p.trang_thai = TRUNG
    elif dg.canh_bao or dg.chan:
        p.trang_thai = CHO_XEM
    else:
        _ghi_so(db, p, dg, "Tự động", f.nguoi)
        p.trang_thai = TU_CAP_NHAT
    db.flush()
    return p


class LoiThaoTac(Exception):
    """Thao tác không làm được, kèm lời giải thích."""


def duyet_phieu(db: Session, p: Phieu, nguoi: str | None = None) -> NhatKy:
    if p.trang_thai != CHO_XEM:
        raise LoiThaoTac(f"Phiếu này đang ở trạng thái \"{p.trang_thai}\", không cập nhật được.")
    dg = danh_gia_phieu(db, p)
    if dg.ke_hoach == "trung":
        p.trang_thai = TRUNG
        db.flush()
        raise LoiThaoTac(f"Giấy này {dg.ghi_chu}.")
    if dg.chan or not dg.vi_tri:
        thieu = ", ".join(c["o"] for c in dg.canh_bao if c["ma"] == "thieu_bat_buoc")
        raise LoiThaoTac(f"Chưa cập nhật được, còn thiếu: {thieu}. Sửa các ô này rồi bấm Cập nhật.")
    nk = _ghi_so(db, p, dg, "Bạn duyệt", nguoi)
    p.trang_thai = DA_CAP_NHAT
    db.flush()
    return nk


def sua_phieu(db: Session, p: Phieu, du_lieu: dict) -> None:
    if p.trang_thai != CHO_XEM:
        raise LoiThaoTac("Chỉ sửa được phiếu đang chờ xem.")
    p.du_lieu = {**p.du_lieu, **du_lieu}
    danh_gia_phieu(db, p)
    db.flush()


def hoan_tac(db: Session, nk: NhatKy, nguoi: str | None = None) -> None:
    if nk.da_hoan_tac:
        raise LoiThaoTac("Lần cập nhật này đã được hoàn tác.")
    sau = db.scalar(select(NhatKy).where(NhatKy.vi_tri_id == nk.vi_tri_id, NhatKy.id > nk.id, NhatKy.da_hoan_tac.is_(False)))
    if sau:
        raise LoiThaoTac(f'Vị trí này còn lần cập nhật sau (file "{sau.file}"). Hãy hoàn tác lần đó trước.')
    vt = db.get(ViTri, nk.vi_tri_id)
    khoi_phuc(db, vt, nk.truoc)
    nk.da_hoan_tac, nk.luc_hoan_tac, nk.nguoi_hoan_tac = True, datetime.now(), nguoi
    p = db.get(Phieu, nk.phieu_id)
    if p:
        p.trang_thai = DA_HOAN_TAC
    db.flush()
