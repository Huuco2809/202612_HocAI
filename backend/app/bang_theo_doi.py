"""Đọc "Bảng theo dõi thiết bị đo đếm" (PDF có lớp chữ) để nạp sẵn các vị trí đo đếm."""
import re
import unicodedata
from datetime import date
from pathlib import Path

import pymupdf


def chuan(s: str | None) -> str:
    """Bỏ xuống dòng, gộp dấu cách, chuẩn hóa dấu tiếng Việt (NFC)."""
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", s or "")).strip()


def doc_ngay(s: str | None) -> date | None:
    """'1/4/2026' -> date(2026, 4, 1). Không phải ngày đầy đủ thì trả None."""
    m = re.fullmatch(r"(\d{1,2})/(\d{1,2})/(\d{4})", chuan(s))
    if not m:
        return None
    d, mo, y = map(int, m.groups())
    try:
        return date(y, mo, d)
    except ValueError:
        return None


# Tên cột trong bảng -> tên mục trong sổ
COT = {
    "Vị trí lắp đặt": "vi_tri_lap_dat", "Tên thiết bị": "ten", "Pha": "pha", "Tính chất": "tinh_chat",
    "Loại Công tơ": "hang", "Kiểu Công tơ": "kieu", "Kiểu": "kieu", "Nhà sản xuất": "nsx", "Số chế tạo": "so_che_tao",
    "Hệ số nhân": "he_so_nhan", "CT ratio": "ct", "PT ratio": "pt", "Tỉ số": "ty_so", "Dung lượng": "dung_luong",
    "Cấp chính xác": "cap_chinh_xac", "Ngày kiểm định định kỳ gần nhất": "ngay_kiem_dinh", "Số tem kiểm định": "so_tem",
    "Thời hạn kiểm định": "thoi_han", "Kế hoạch thực hiện kiểm định/thay thế": "ke_hoach",
    "Phê duyệt mẫu": "pdm", "Số QĐ phê duyệt mẫu": "so_qd_pdm", "Số quyết định phê duyệt mẫu": "so_qd_pdm",
    "Kế hoạch thực hiện phê duyệt mẫu": "ke_hoach_pdm",
}


def _loai_bang(text: str, cot: list[str]) -> str | None:
    if "Loại Công tơ" in cot:
        return "Công tơ"
    if "BẢNG 2" in text or "ĐIỆN ÁP" in text:
        return "TU"
    if "BẢNG 3" in text or "BIẾN DÒNG" in text:
        return "TI"
    return None


def doc_bang_theo_doi(path: str | Path) -> list[dict]:
    """Trả về danh sách vị trí, theo đúng thứ tự trong bảng."""
    ket_qua: list[dict] = []
    cot: list[str] = []
    loai: str | None = None
    nha_may: str | None = None
    with pymupdf.open(path) as doc:
        for page in doc:
            text = chuan(page.get_text())
            for bang in page.find_tables().tables:
                for row in bang.extract():
                    o = [chuan(c) for c in row]
                    if o and o[0] == "STT":
                        cot = o
                        loai = _loai_bang(text, cot) or loai
                        nha_may = None
                        continue
                    if not cot or len(o) < 2:
                        continue
                    if o[0] in ("I", "II", "III") and o[1].startswith("NMTĐ"):
                        nha_may = o[1].removeprefix("NMTĐ").strip()
                        continue
                    if not o[0].isdigit() or not nha_may or not loai:
                        continue
                    v = {COT[h]: o[i] for i, h in enumerate(cot) if h in COT and i < len(o)}
                    if not v.get("ten"):
                        continue
                    v.update(loai=loai, nha_may=nha_may)
                    ket_qua.append(v)
    return ket_qua
