"""Cài đặt sửa được trong ứng dụng: mốc cảnh báo, chu kỳ kế hoạch, ngưỡng so sánh. Và cách tính trạng thái hạn."""
from datetime import date

from sqlalchemy.orm import Session

from app.models import CaiDat

MAC_DINH = {
    "sapHet": 60,  # còn tối đa bao nhiêu ngày thì "Sắp hết hạn"
    "gap": 30,  # còn tối đa bao nhiêu ngày thì "Gấp"
    "chuKy": {"Công tơ": 3, "TU": 5, "TI": 5},  # kế hoạch = hiệu lực đến + chu kỳ (năm)
    "nguongPct": 0.10,  # ngưỡng thay đổi sai số khi so sánh (%)
    "nguongPhut": 1.0,  # ngưỡng thay đổi góc δ (phút)
}
CHU_KY_NAM = MAC_DINH["chuKy"]  # giữ cho mã cũ


class LoiCaiDat(Exception):
    pass


def doc(db: Session) -> dict:
    kq = {k: (dict(v) if isinstance(v, dict) else v) for k, v in MAC_DINH.items()}
    for r in db.query(CaiDat).all():
        if r.khoa in kq:
            kq[r.khoa] = {**kq[r.khoa], **r.gia_tri} if isinstance(kq[r.khoa], dict) else r.gia_tri
    return kq


def kiem_tra(moi: dict) -> dict:
    """Kiểm tra giá trị mới, trả về bản đã chuẩn hóa; sai thì báo lời dễ hiểu."""
    def so_nguyen(v, ten, nho=0):
        try:
            n = int(str(v).strip())
        except ValueError:
            raise LoiCaiDat(f"{ten} phải là số nguyên.")
        if n < nho:
            raise LoiCaiDat(f"{ten} phải từ {nho} trở lên.")
        return n

    def so_thuc(v, ten):
        try:
            n = float(str(v).strip().replace(",", "."))
        except ValueError:
            raise LoiCaiDat(f"{ten} phải là số, ví dụ 0,10.")
        if n <= 0:
            raise LoiCaiDat(f"{ten} phải lớn hơn 0.")
        return n

    sap_het = so_nguyen(moi["sapHet"], "Số ngày Sắp hết hạn", 1)
    gap = so_nguyen(moi["gap"], "Số ngày Gấp", 0)
    if gap >= sap_het:
        raise LoiCaiDat("Số ngày Gấp phải nhỏ hơn số ngày Sắp hết hạn.")
    chu_ky = {k: so_nguyen(moi["chuKy"][k], f"Chu kỳ {k}", 1) for k in ("Công tơ", "TU", "TI")}
    return {"sapHet": sap_het, "gap": gap, "chuKy": chu_ky,
            "nguongPct": so_thuc(moi["nguongPct"], "Ngưỡng thay đổi sai số"),
            "nguongPhut": so_thuc(moi["nguongPhut"], "Ngưỡng thay đổi góc δ")}


def luu(db: Session, moi: dict) -> dict:
    gt = kiem_tra(moi)
    for k, v in gt.items():
        r = db.get(CaiDat, k)
        if r:
            r.gia_tri = v
        else:
            db.add(CaiDat(khoa=k, gia_tri=v))
    db.flush()
    return gt


def chu_ky(db: Session | None, loai: str) -> int:
    return doc(db)["chuKy"][loai] if db is not None else MAC_DINH["chuKy"][loai]


def trang_thai(han: date | None, hom_nay: date, sap_het: int = 60, gap: int = 30) -> tuple[str, int | None]:
    """(Trạng thái hạn, số ngày còn lại). Năm trạng thái không chồng lên nhau."""
    if han is None:
        return "Chưa có hạn", None
    n = (han - hom_nay).days
    if n < 0:
        return "Quá hạn", n
    if n <= gap:
        return "Gấp", n
    if n <= sap_het:
        return "Sắp hết hạn", n
    return "Còn hạn", n
