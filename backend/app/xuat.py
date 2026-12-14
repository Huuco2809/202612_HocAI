"""Xuất Excel: báo cáo đúng mẫu bảng tổng hợp (3 sheet Công tơ, TU, TI) và theo bộ lọc đang xem."""
from datetime import date
from io import BytesIO

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

from app.bang_theo_doi import doc_ngay
from app.cai_dat import trang_thai
from app.models import ViTri
from app.xu_ly import lan_hien_tai, ngay_lan

NHA_MAY = [("I", "Đồng Nai 3", "NMTĐ Đồng Nai 3"), ("II", "Đồng Nai 4", "NMTĐ Đồng Nai 4")]
TIEU_DE = "BẢNG TỔNG HỢP KẾT QUẢ THỐNG KÊ, RÀ SOÁT TÌNH HÌNH THỰC HIỆN PHÊ DUYỆT MẪU, KIỂM ĐỊNH VÀ THAY THẾ THIẾT BỊ ĐO ĐẾM ĐẦU NGUỒN"
BANG = {"Công tơ": "BẢNG 1: CÔNG TƠ", "TU": "BẢNG 2: MÁY BIẾN ĐIỆN ÁP", "TI": "BẢNG 3: MÁY BIẾN DÒNG ĐIỆN"}


def _lan_moi(v: ViTri):
    ds = lan_hien_tai(v)
    return ds[0] if ds else None


def _pdm(s: str | None):
    """Hạn PDM là ngày thì ghi dạng ngày, còn lại (\"Được miễn\"…) giữ chữ."""
    return doc_ngay(s) or s


# Cột theo đúng thứ tự bảng tổng hợp hiện tại: (tên cột, cách lấy giá trị, độ rộng)
def _cot(loai: str, hom_nay: date):
    so_ngay = lambda v: (v.han - hom_nay).days if v.han else None  # noqa: E731
    ngay_kd = lambda v: ngay_lan(_lan_moi(v)) if _lan_moi(v) else None  # noqa: E731
    tem = lambda v: _lan_moi(v).so_tem if _lan_moi(v) else None  # noqa: E731
    if loai == "Công tơ":
        return [
            ("Vị trí lắp đặt", lambda v: v.vi_tri_lap_dat, 24), ("Tên thiết bị", lambda v: v.ten, 12), ("Tính chất", lambda v: v.tinh_chat, 16),
            ("Loại Công tơ", lambda v: v.hang, 14), ("Kiểu Công tơ", lambda v: v.kieu, 14), ("Số chế tạo", lambda v: v.so_che_tao, 12),
            ("Hệ số nhân", lambda v: v.he_so_nhan, 8), ("CT ratio", lambda v: v.ct, 10), ("PT ratio", lambda v: v.pt, 10),
            ("Cấp chính xác", lambda v: v.cap_chinh_xac, 10), ("Ngày kiểm định định kỳ gần nhất", ngay_kd, 13),
            ("Số tem kiểm định", tem, 16), ("Thời hạn kiểm định", lambda v: v.thoi_han, 9),
            ("Kế hoạch thực hiện kiểm định/thay thế", lambda v: v.ke_hoach, 13), ("Ngày hiện tại", lambda v: hom_nay, 12),
            ("Số ngày hết hạn kiểm định", so_ngay, 10), ("Phê duyệt mẫu", lambda v: _pdm(v.pdm), 12),
            ("Số QĐ phê duyệt mẫu", lambda v: v.so_qd_pdm, 22),
        ]
    return [
        ("Vị trí lắp đặt", lambda v: v.vi_tri_lap_dat, 22), ("Tên thiết bị", lambda v: v.ten, 10), ("Pha", lambda v: v.pha, 5),
        ("Tính chất", lambda v: v.tinh_chat, 16), ("Kiểu", lambda v: v.kieu, 12), ("Nhà sản xuất", lambda v: v.nsx, 12),
        ("Số chế tạo", lambda v: v.so_che_tao, 12), ("Tỉ số", lambda v: v.ty_so, 24), ("Dung lượng", lambda v: v.dung_luong, 16),
        ("Cấp chính xác", lambda v: v.cap_chinh_xac, 16), ("Số tem kiểm định", tem, 13),
        ("Ngày kiểm định định kỳ gần nhất", ngay_kd, 13), ("Thời hạn kiểm định", lambda v: v.thoi_han, 9),
        ("Kế hoạch thực hiện kiểm định/thay thế", lambda v: v.ke_hoach, 13), ("Phê duyệt mẫu", lambda v: _pdm(v.pdm), 12),
        ("Số quyết định phê duyệt mẫu", lambda v: v.so_qd_pdm, 22), ("Kế hoạch thực hiện phê duyệt mẫu", lambda v: v.ke_hoach_pdm, 14),
    ]


def _cot_them(hom_nay: date, sap_het: int, gap: int):
    """Cột thêm cho bản xuất theo bộ lọc: hạn, trạng thái, kết quả gần nhất."""
    def kq(v):
        k = _lan_moi(v)
        if not k or not (k.hang_muc or k.sai_so_cong_to or k.sai_so_tu_ti):
            return "Chưa có giấy"
        hm = k.hang_muc or []
        dat = sum(1 for h in hm if not str(h.get("kq", "")).startswith("Không"))
        return ", ".join(x for x in [k.ket_luan, f"{dat}/{len(hm)} hạng mục đạt" if hm else ""] if x)
    return [
        ("Hạn kiểm định", lambda v: v.han, 13), ("Nguồn của hạn", lambda v: v.han_nguon, 22),
        ("Trạng thái", lambda v: trang_thai(v.han, hom_nay, sap_het, gap)[0], 13),
        ("Kết quả kiểm định gần nhất", kq, 24),
    ]


VIEN = Border(*(Side(style="thin", color="999999"),) * 4)
DAM = Font(bold=True)
NEN_DAU = PatternFill("solid", fgColor="DDE7F3")


def _sheet(wb: Workbook, loai: str, ds: list[ViTri], cot: list, hom_nay: date):
    ws = wb.create_sheet(loai)
    cot = [("STT", None, 6)] + cot
    n = len(cot)
    ws.append([TIEU_DE])
    ws.append([BANG[loai]])
    ws.append([f"Ngày lập: {hom_nay.strftime('%d/%m/%Y')}"])
    for r in (1, 2, 3):
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=n)
        ws.cell(r, 1).font = Font(bold=r < 3, size=12 if r == 1 else 11)
        ws.cell(r, 1).alignment = Alignment(horizontal="center", wrap_text=True)
    ws.row_dimensions[1].height = 32
    ws.append([c[0] for c in cot])
    hang_dau = ws.max_row
    for i, (_, _, rong) in enumerate(cot, start=1):
        o = ws.cell(hang_dau, i)
        o.font, o.fill, o.border = DAM, NEN_DAU, VIEN
        o.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        ws.column_dimensions[get_column_letter(i)].width = rong
    ws.row_dimensions[hang_dau].height = 45
    for so_la_ma, nm, ten_nm in NHA_MAY:
        nhom = [v for v in ds if v.nha_may == nm]
        if not nhom:
            continue
        ws.append([so_la_ma, ten_nm])
        r = ws.max_row
        for i in range(1, n + 1):
            ws.cell(r, i).font, ws.cell(r, i).border = DAM, VIEN
        for stt, v in enumerate(nhom, start=1):
            ws.append([stt] + [f(v) for _, f, _ in cot[1:]])
            r = ws.max_row
            for i in range(1, n + 1):
                o = ws.cell(r, i)
                o.border = VIEN
                o.alignment = Alignment(vertical="center", wrap_text=True)
                if isinstance(o.value, date):
                    o.number_format = "dd/mm/yyyy"
    ws.freeze_panes = ws.cell(hang_dau + 1, 1)


def xuat_excel(ds: list[ViTri], hom_nay: date, them_cot: bool = False, sap_het: int = 60, gap: int = 30) -> bytes:
    wb = Workbook()
    wb.remove(wb.active)
    ds = sorted(ds, key=lambda v: v.thu_tu)
    for loai in ("Công tơ", "TU", "TI"):
        cot = _cot(loai, hom_nay) + (_cot_them(hom_nay, sap_het, gap) if them_cot else [])
        _sheet(wb, loai, [v for v in ds if v.loai == loai], cot, hom_nay)
    buf = BytesIO()
    wb.save(buf)
    return buf.getvalue()
