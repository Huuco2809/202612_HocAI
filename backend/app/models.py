from datetime import date

from sqlalchemy import Date, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class ViTri(Base):
    """Vị trí đo đếm cố định, kèm thiết bị đang lắp."""
    __tablename__ = "vi_tri"

    id: Mapped[str] = mapped_column(String(80), primary_key=True)  # vd "ct-3-231M", "TU-3-TUC212-A"
    thu_tu: Mapped[int] = mapped_column(Integer)
    nha_may: Mapped[str] = mapped_column(String(40))
    loai: Mapped[str] = mapped_column(String(20))  # Công tơ / TU / TI
    vi_tri_lap_dat: Mapped[str] = mapped_column(String(200), default="")
    ten: Mapped[str] = mapped_column(String(80))
    pha: Mapped[str | None] = mapped_column(String(5))
    tinh_chat: Mapped[str] = mapped_column(String(80), default="")
    # Thiết bị đang lắp: mục có trên giấy
    hang: Mapped[str | None] = mapped_column(String(80))
    kieu: Mapped[str | None] = mapped_column(String(80))
    nsx: Mapped[str | None] = mapped_column(String(80))
    so_che_tao: Mapped[str | None] = mapped_column(String(80))
    ty_so: Mapped[str | None] = mapped_column(String(120))
    dung_luong: Mapped[str | None] = mapped_column(String(120))
    cap_chinh_xac: Mapped[str | None] = mapped_column(String(120))
    # Mục nhập tay (giấy mới không ghi đè)
    he_so_nhan: Mapped[str | None] = mapped_column(String(40))
    ct: Mapped[str | None] = mapped_column(String(40))
    pt: Mapped[str | None] = mapped_column(String(40))
    pdm: Mapped[str | None] = mapped_column(String(40))
    so_qd_pdm: Mapped[str | None] = mapped_column(String(120))
    ke_hoach_pdm: Mapped[str | None] = mapped_column(String(80))
    # Hạn, kế hoạch
    thoi_han: Mapped[str | None] = mapped_column(String(40))
    ke_hoach: Mapped[date | None] = mapped_column(Date)

    lich_su: Mapped[list["LanKiemDinh"]] = relationship(
        back_populates="vi_tri", cascade="all, delete-orphan", order_by="LanKiemDinh.ngay_thuc_hien.desc()")


class LanKiemDinh(Base):
    """Một lần kiểm định của thiết bị tại vị trí."""
    __tablename__ = "lan_kiem_dinh"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    vi_tri_id: Mapped[str] = mapped_column(ForeignKey("vi_tri.id"), index=True)
    so_che_tao: Mapped[str | None] = mapped_column(String(80))
    nguon: Mapped[str] = mapped_column(String(20))  # GCN / Biên bản / Bảng theo dõi
    ngay_thuc_hien: Mapped[date | None] = mapped_column(Date)
    so_tem: Mapped[str | None] = mapped_column(String(80))
    so_gcn: Mapped[str | None] = mapped_column(String(80))
    ngay_cap: Mapped[date | None] = mapped_column(Date)
    hieu_luc_den: Mapped[date | None] = mapped_column(Date)
    ket_luan: Mapped[str | None] = mapped_column(String(40))
    file: Mapped[str | None] = mapped_column(String(300))

    vi_tri: Mapped[ViTri] = relationship(back_populates="lich_su")
