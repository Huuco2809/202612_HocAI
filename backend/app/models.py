from datetime import date, datetime

from sqlalchemy import JSON, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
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
    han: Mapped[date | None] = mapped_column(Date)
    han_nguon: Mapped[str | None] = mapped_column(String(120))
    can_xem: Mapped[str | None] = mapped_column(String(300))  # nhắc việc, vd nhập lại PDM sau khi thay thiết bị

    lich_su: Mapped[list["LanKiemDinh"]] = relationship(back_populates="vi_tri", cascade="all, delete-orphan")
    thay_the: Mapped[list["ThayThe"]] = relationship(back_populates="vi_tri", cascade="all, delete-orphan")


class LanKiemDinh(Base):
    """Một lần kiểm định của một thiết bị (theo số chế tạo) tại vị trí."""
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
    file_id: Mapped[int | None] = mapped_column(Integer)
    trang: Mapped[str | None] = mapped_column(String(20))
    don_vi: Mapped[str | None] = mapped_column(String(200))
    phuong_phap: Mapped[str | None] = mapped_column(String(80))
    thong_tin: Mapped[list | None] = mapped_column(JSON)  # [[tên, giá trị], ...]
    hang_muc: Mapped[list | None] = mapped_column(JSON)  # [{ten, kq}]
    sai_so_cong_to: Mapped[list | None] = mapped_column(JSON)
    sai_so_tu_ti: Mapped[list | None] = mapped_column(JSON)

    vi_tri: Mapped[ViTri] = relationship(back_populates="lich_su")


class ThayThe(Base):
    """Thiết bị đã tháo khỏi vị trí."""
    __tablename__ = "thay_the"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    vi_tri_id: Mapped[str] = mapped_column(ForeignKey("vi_tri.id"), index=True)
    so_che_tao: Mapped[str] = mapped_column(String(80))
    kieu: Mapped[str | None] = mapped_column(String(80))
    tu_ngay: Mapped[date | None] = mapped_column(Date)
    den_ngay: Mapped[date | None] = mapped_column(Date)
    ket_luan: Mapped[str | None] = mapped_column(String(200))

    vi_tri: Mapped[ViTri] = relationship(back_populates="thay_the")


class FileTaiLen(Base):
    """Một file người dùng đẩy lên."""
    __tablename__ = "file_tai_len"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    dot: Mapped[str] = mapped_column(String(40), index=True)  # mã lần đẩy
    ten: Mapped[str] = mapped_column(String(300))  # tên kèm thư mục con
    duong_dan: Mapped[str] = mapped_column(String(500))
    luc: Mapped[datetime] = mapped_column(DateTime)
    trang_thai: Mapped[str] = mapped_column(String(20), default="Chờ đọc")  # Chờ đọc / Đang đọc / Xong / Lỗi / Không đọc
    loi: Mapped[str | None] = mapped_column(Text)
    so_trang: Mapped[int | None] = mapped_column(Integer)
    nguoi: Mapped[str | None] = mapped_column(String(80))  # tên đăng nhập người đẩy file
    ma_bam: Mapped[str | None] = mapped_column(String(64), index=True)  # SHA-256 nội dung file, để nhận ra file đã đọc


class Phieu(Base):
    """Một giấy AI tìm thấy trong file, kèm kết quả so với sổ."""
    __tablename__ = "phieu"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    file_id: Mapped[int] = mapped_column(ForeignKey("file_tai_len.id"), index=True)
    trang: Mapped[str | None] = mapped_column(String(20))
    kieu_giay: Mapped[str] = mapped_column(String(40))
    tieu_de: Mapped[str] = mapped_column(String(200))
    vi_tri_id: Mapped[str | None] = mapped_column(String(80))
    cach_tim: Mapped[str | None] = mapped_column(String(200))
    du_lieu: Mapped[dict] = mapped_column(JSON)  # nội dung AI đọc (người dùng sửa được)
    canh_bao: Mapped[list] = mapped_column(JSON, default=list)  # [{ma, o, ly_do}]
    thay_doi: Mapped[list] = mapped_column(JSON, default=list)  # [{muc, cu, moi}]
    trang_thai: Mapped[str] = mapped_column(String(20))  # Tự cập nhật / Chờ xem / Đã cập nhật / Bỏ qua / Trùng / Lưu kèm / Đã hoàn tác
    ghi_chu: Mapped[str | None] = mapped_column(Text)
    luc: Mapped[datetime] = mapped_column(DateTime)

    file: Mapped[FileTaiLen] = relationship()


class NhatKy(Base):
    """Một lần cập nhật sổ, có thể hoàn tác."""
    __tablename__ = "nhat_ky"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    luc: Mapped[datetime] = mapped_column(DateTime)
    phieu_id: Mapped[int] = mapped_column(ForeignKey("phieu.id"))
    vi_tri_id: Mapped[str] = mapped_column(String(80), index=True)
    file: Mapped[str] = mapped_column(String(300))
    cach: Mapped[str] = mapped_column(String(20))  # Tự động / Bạn duyệt
    thay_doi: Mapped[list] = mapped_column(JSON)
    truoc: Mapped[dict] = mapped_column(JSON)  # ảnh chụp vị trí trước khi cập nhật
    da_hoan_tac: Mapped[bool] = mapped_column(Boolean, default=False)
    luc_hoan_tac: Mapped[datetime | None] = mapped_column(DateTime)
    nguoi: Mapped[str | None] = mapped_column(String(80))  # ai cập nhật (với "Tự động": người đẩy file)
    nguoi_hoan_tac: Mapped[str | None] = mapped_column(String(80))


class CaiDat(Base):
    """Các giá trị cài đặt, mỗi khóa một dòng."""
    __tablename__ = "cai_dat"
    khoa: Mapped[str] = mapped_column(String(40), primary_key=True)
    gia_tri: Mapped[dict | float | int] = mapped_column(JSON)


VAI_TRO = ("xem", "ky_thuat", "quan_tri")


class NguoiDung(Base):
    """Tài khoản đăng nhập. Mật khẩu chỉ lưu dạng băm."""
    __tablename__ = "nguoi_dung"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    ten_dang_nhap: Mapped[str] = mapped_column(String(40), unique=True)
    ho_ten: Mapped[str] = mapped_column(String(80), default="")
    mat_khau: Mapped[str] = mapped_column(String(300))
    vai_tro: Mapped[str] = mapped_column(String(20))  # xem / ky_thuat / quan_tri
    khoa: Mapped[bool] = mapped_column(Boolean, default=False)
    phai_doi_mat_khau: Mapped[bool] = mapped_column(Boolean, default=False)
    tao_luc: Mapped[datetime] = mapped_column(DateTime)


class PhienDangNhap(Base):
    """Một lần đăng nhập còn hiệu lực. Chỉ lưu bản băm của mã trong cookie."""
    __tablename__ = "phien_dang_nhap"

    ma_bam: Mapped[str] = mapped_column(String(64), primary_key=True)
    nguoi_dung_id: Mapped[int] = mapped_column(ForeignKey("nguoi_dung.id"), index=True)
    het_han: Mapped[datetime] = mapped_column(DateTime)


class TinNhanChat(Base):
    """Một tin nhắn trong cuộc trò chuyện chatbot của một tài khoản."""
    __tablename__ = "tin_nhan_chat"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nguoi_dung_id: Mapped[int] = mapped_column(ForeignKey("nguoi_dung.id"), index=True)
    vai: Mapped[str] = mapped_column(String(10))  # user / assistant
    noi_dung: Mapped[str] = mapped_column(Text)
    luc: Mapped[datetime] = mapped_column(DateTime)


class LuotGoiAi(Base):
    """Một lần gọi AI: số token và tiền (USD) theo bảng giá lúc gọi."""
    __tablename__ = "luot_goi_ai"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    luc: Mapped[datetime] = mapped_column(DateTime, index=True)
    tinh_nang: Mapped[str] = mapped_column(String(20))  # doc_file / chat
    model: Mapped[str] = mapped_column(String(80))
    nguoi: Mapped[str | None] = mapped_column(String(80))
    file_id: Mapped[int | None] = mapped_column(Integer, index=True)
    ten: Mapped[str | None] = mapped_column(String(300))  # tên file (với doc_file)
    token_vao: Mapped[int] = mapped_column(Integer, default=0)
    token_ra: Mapped[int] = mapped_column(Integer, default=0)
    token_cache_doc: Mapped[int] = mapped_column(Integer, default=0)
    token_cache_ghi: Mapped[int] = mapped_column(Integer, default=0)
    usd: Mapped[float | None] = mapped_column(Float)  # None: chưa có giá của mô hình này
