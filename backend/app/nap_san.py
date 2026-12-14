"""Nạp sẵn sổ vị trí từ bảng theo dõi (chỉ làm một lần, khi sổ còn trống)."""
import logging
import os
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.bang_theo_doi import doc_bang_theo_doi, doc_ngay
from app.database import ROOT
from app.models import LanKiemDinh, ViTri

log = logging.getLogger(__name__)
FILE_MAC_DINH = ROOT / "samples" / "Bangtheodoithietbidodem.pdf"


def file_bang() -> Path:
    return Path(os.getenv("BANG_THEO_DOI") or FILE_MAC_DINH)


def ma_vi_tri(v: dict) -> str:
    so = v["nha_may"].split()[-1]
    if v["loai"] == "Công tơ":
        return f"ct-{so}-{v['ten']}"
    return f"{v['loai']}-{so}-{v['ten']}-{v.get('pha') or ''}"


def _gt(v: dict, k: str) -> str | None:
    return v.get(k) or None


def nap_tu_bang(db: Session, path: str | Path) -> int:
    """Đọc bảng theo dõi và ghi các vị trí vào sổ. Trả về số vị trí đã nạp."""
    return ghi_vao_so(db, doc_bang_theo_doi(path), Path(path).name)


def ghi_vao_so(db: Session, ds: list[dict], ten_file: str) -> int:
    for i, v in enumerate(ds):
        vt = ViTri(
            id=ma_vi_tri(v), thu_tu=i, nha_may=v["nha_may"], loai=v["loai"], vi_tri_lap_dat=v.get("vi_tri_lap_dat", ""),
            ten=v["ten"], pha=_gt(v, "pha"), tinh_chat=v.get("tinh_chat", ""),
            hang=_gt(v, "hang"), kieu=_gt(v, "kieu"), nsx=_gt(v, "nsx"), so_che_tao=_gt(v, "so_che_tao"),
            ty_so=_gt(v, "ty_so"), dung_luong=_gt(v, "dung_luong"), cap_chinh_xac=_gt(v, "cap_chinh_xac"),
            he_so_nhan=_gt(v, "he_so_nhan"), ct=_gt(v, "ct"), pt=_gt(v, "pt"),
            pdm=_gt(v, "pdm"), so_qd_pdm=_gt(v, "so_qd_pdm"), ke_hoach_pdm=_gt(v, "ke_hoach_pdm"),
            thoi_han=_gt(v, "thoi_han"), ke_hoach=doc_ngay(v.get("ke_hoach")),
        )
        if vt.ke_hoach:  # chưa có giấy: tạm lấy cột Kế hoạch của bảng làm hạn
            vt.han, vt.han_nguon = vt.ke_hoach, "theo bảng theo dõi"
        if v.get("ngay_kiem_dinh") or v.get("so_tem"):
            vt.lich_su.append(LanKiemDinh(
                so_che_tao=vt.so_che_tao, nguon="Bảng theo dõi", ngay_thuc_hien=doc_ngay(v.get("ngay_kiem_dinh")),
                so_tem=_gt(v, "so_tem"), file=ten_file))
        db.add(vt)
    db.commit()
    return len(ds)


def nap_san_neu_trong(db: Session) -> int:
    if db.scalar(select(func.count()).select_from(ViTri)):
        return 0
    path = file_bang()
    if not path.is_file():
        log.warning("Không thấy bảng theo dõi %s, sổ vị trí còn trống", path)
        return 0
    return nap_tu_bang(db, path)
