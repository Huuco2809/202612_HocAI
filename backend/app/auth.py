"""Đăng nhập, băm mật khẩu, phân quyền (xem / kỹ thuật / quản trị)."""
import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.database import SessionLocal, get_db
from app.models import NguoiDung, PhienDangNhap, VAI_TRO

COOKIE = "phien"
SO_NGAY = 7
MAT_KHAU_DAU = "Admin@123"  # tài khoản admin lần đầu; bị buộc đổi ngay khi đăng nhập
TEN_VAI_TRO = {"xem": "Chỉ xem", "ky_thuat": "Quản lý kỹ thuật", "quan_tri": "Quản trị"}

# ---------- Băm mật khẩu (scrypt, có sẵn trong Python) ----------
_N, _R, _P = 2**14, 8, 1


def bam(mat_khau: str) -> str:
    muoi = os.urandom(16)
    h = hashlib.scrypt(mat_khau.encode(), salt=muoi, n=_N, r=_R, p=_P, dklen=32)
    return f"scrypt${_N}${_R}${_P}${muoi.hex()}${h.hex()}"


def dung_mat_khau(mat_khau: str, da_bam: str) -> bool:
    try:
        _, n, r, p, muoi, h = da_bam.split("$")
        goc = hashlib.scrypt(mat_khau.encode(), salt=bytes.fromhex(muoi), n=int(n), r=int(r), p=int(p), dklen=32)
        return hmac.compare_digest(goc, bytes.fromhex(h))
    except Exception:
        return False


def kiem_tra_mat_khau(mk: str) -> None:
    if len(mk) < 8:
        raise HTTPException(422, "Mật khẩu cần ít nhất 8 ký tự.")


def tao_admin_neu_chua_co(db: Session) -> None:
    if db.scalar(select(func.count()).select_from(NguoiDung)):
        return
    db.add(NguoiDung(ten_dang_nhap="admin", ho_ten="Quản trị", mat_khau=bam(MAT_KHAU_DAU), vai_tro="quan_tri",
                     phai_doi_mat_khau=True, tao_luc=datetime.now()))
    db.commit()


def _ma_bam(ma: str) -> str:
    return hashlib.sha256(ma.encode()).hexdigest()


# ---------- Lấy người đang đăng nhập ----------
def nguoi_hien_tai(request: Request, db: Session = Depends(get_db)) -> NguoiDung:
    ma = request.cookies.get(COOKIE)
    ph = db.get(PhienDangNhap, _ma_bam(ma)) if ma else None
    if not ph or ph.het_han < datetime.now():
        raise HTTPException(401, "Hãy đăng nhập để tiếp tục.")
    u = db.get(NguoiDung, ph.nguoi_dung_id)
    if not u or u.khoa:
        raise HTTPException(401, "Tài khoản đã bị khóa.")
    return u


def can_dang_nhap(u: NguoiDung = Depends(nguoi_hien_tai)) -> NguoiDung:
    """Mọi màn hình cần đăng nhập; tài khoản đang bị buộc đổi mật khẩu thì chưa làm được gì khác."""
    if u.phai_doi_mat_khau:
        raise HTTPException(403, "Bạn cần đổi mật khẩu trước khi dùng tiếp.")
    return u


def can_vai_tro(*cho_phep: str):
    def kiem(u: NguoiDung = Depends(can_dang_nhap)) -> NguoiDung:
        if u.vai_tro not in cho_phep:
            raise HTTPException(403, "Tài khoản của bạn không có quyền làm việc này.")
        return u
    return kiem


can_ky_thuat = can_vai_tro("ky_thuat", "quan_tri")
can_quan_tri = can_vai_tro("quan_tri")

# ---------- API ----------
router = APIRouter(prefix="/api")


def nguoi_ra(u: NguoiDung) -> dict:
    return {"id": u.id, "tenDangNhap": u.ten_dang_nhap, "hoTen": u.ho_ten, "vaiTro": u.vai_tro, "tenVaiTro": TEN_VAI_TRO[u.vai_tro],
            "khoa": u.khoa, "phaiDoiMatKhau": u.phai_doi_mat_khau, "taoLuc": u.tao_luc.strftime("%d/%m/%Y")}


class DangNhap(BaseModel):
    tenDangNhap: str
    matKhau: str


@router.post("/dang-nhap")
def dang_nhap(body: DangNhap, response: Response, db: Session = Depends(get_db)):
    u = db.scalar(select(NguoiDung).where(func.lower(NguoiDung.ten_dang_nhap) == body.tenDangNhap.strip().lower()))
    if not u or not dung_mat_khau(body.matKhau, u.mat_khau):
        raise HTTPException(401, "Tên đăng nhập hoặc mật khẩu chưa đúng.")
    if u.khoa:
        raise HTTPException(403, "Tài khoản này đã bị khóa. Hãy liên hệ quản trị.")
    ma = secrets.token_urlsafe(32)
    db.execute(delete(PhienDangNhap).where(PhienDangNhap.het_han < datetime.now()))
    db.add(PhienDangNhap(ma_bam=_ma_bam(ma), nguoi_dung_id=u.id, het_han=datetime.now() + timedelta(days=SO_NGAY)))
    db.commit()
    response.set_cookie(COOKIE, ma, max_age=SO_NGAY * 86400, httponly=True, samesite="lax", path="/")
    return nguoi_ra(u)


@router.post("/dang-xuat")
def dang_xuat(request: Request, response: Response, db: Session = Depends(get_db)):
    ma = request.cookies.get(COOKIE)
    if ma:
        db.execute(delete(PhienDangNhap).where(PhienDangNhap.ma_bam == _ma_bam(ma)))
        db.commit()
    response.delete_cookie(COOKIE, path="/")
    return {"ok": True}


@router.get("/toi")
def toi(u: NguoiDung = Depends(nguoi_hien_tai)):
    return nguoi_ra(u)


class DoiMatKhau(BaseModel):
    matKhauCu: str
    matKhauMoi: str


@router.post("/doi-mat-khau")
def doi_mat_khau(body: DoiMatKhau, u: NguoiDung = Depends(nguoi_hien_tai), db: Session = Depends(get_db)):
    if not dung_mat_khau(body.matKhauCu, u.mat_khau):
        raise HTTPException(400, "Mật khẩu hiện tại chưa đúng.")
    kiem_tra_mat_khau(body.matKhauMoi)
    if body.matKhauMoi == body.matKhauCu:
        raise HTTPException(422, "Mật khẩu mới phải khác mật khẩu cũ.")
    u.mat_khau, u.phai_doi_mat_khau = bam(body.matKhauMoi), False
    db.commit()
    return nguoi_ra(u)


# ---------- Quản lý tài khoản (chỉ quản trị) ----------
class TaoNguoi(BaseModel):
    tenDangNhap: str
    hoTen: str = ""
    vaiTro: str
    matKhau: str


class SuaNguoi(BaseModel):
    hoTen: str | None = None
    vaiTro: str | None = None
    khoa: bool | None = None
    matKhauMoi: str | None = None  # đặt lại; người đó bị buộc đổi ở lần đăng nhập sau


def _vai_tro(v: str) -> str:
    if v not in VAI_TRO:
        raise HTTPException(422, "Vai trò không hợp lệ.")
    return v


def _con_quan_tri(db: Session, tru: int) -> bool:
    return bool(db.scalar(select(func.count()).select_from(NguoiDung).where(NguoiDung.vai_tro == "quan_tri", NguoiDung.khoa.is_(False), NguoiDung.id != tru)))


@router.get("/nguoi-dung")
def ds_nguoi(_: NguoiDung = Depends(can_quan_tri), db: Session = Depends(get_db)):
    return [nguoi_ra(u) for u in db.scalars(select(NguoiDung).order_by(NguoiDung.id))]


@router.post("/nguoi-dung")
def them_nguoi(body: TaoNguoi, _: NguoiDung = Depends(can_quan_tri), db: Session = Depends(get_db)):
    ten = body.tenDangNhap.strip()
    if not ten or len(ten) > 40 or " " in ten:
        raise HTTPException(422, "Tên đăng nhập không được để trống, không có dấu cách, tối đa 40 ký tự.")
    if db.scalar(select(NguoiDung).where(func.lower(NguoiDung.ten_dang_nhap) == ten.lower())):
        raise HTTPException(409, "Tên đăng nhập này đã có người dùng.")
    kiem_tra_mat_khau(body.matKhau)
    u = NguoiDung(ten_dang_nhap=ten, ho_ten=body.hoTen.strip(), mat_khau=bam(body.matKhau), vai_tro=_vai_tro(body.vaiTro),
                  phai_doi_mat_khau=True, tao_luc=datetime.now())
    db.add(u)
    db.commit()
    return nguoi_ra(u)


@router.patch("/nguoi-dung/{id}")
def sua_nguoi(id: int, body: SuaNguoi, me: NguoiDung = Depends(can_quan_tri), db: Session = Depends(get_db)):
    u = db.get(NguoiDung, id)
    if not u:
        raise HTTPException(404, "Không tìm thấy tài khoản này")
    moi_vai_tro = _vai_tro(body.vaiTro) if body.vaiTro is not None else u.vai_tro
    moi_khoa = u.khoa if body.khoa is None else body.khoa
    if u.vai_tro == "quan_tri" and (moi_vai_tro != "quan_tri" or moi_khoa) and not _con_quan_tri(db, u.id):
        raise HTTPException(400, "Phải còn ít nhất một tài khoản quản trị đang hoạt động.")
    if u.id == me.id and moi_khoa:
        raise HTTPException(400, "Bạn không thể tự khóa tài khoản của mình.")
    if body.hoTen is not None:
        u.ho_ten = body.hoTen.strip()
    thu_hoi = moi_khoa or bool(body.matKhauMoi) or moi_vai_tro != u.vai_tro
    u.vai_tro, u.khoa = moi_vai_tro, moi_khoa
    if body.matKhauMoi:
        kiem_tra_mat_khau(body.matKhauMoi)
        u.mat_khau, u.phai_doi_mat_khau = bam(body.matKhauMoi), True
    if thu_hoi:  # khóa, đặt lại mật khẩu, đổi vai trò: buộc người đó đăng nhập lại
        db.execute(delete(PhienDangNhap).where(PhienDangNhap.nguoi_dung_id == u.id))
    db.commit()
    return nguoi_ra(u)


def khoi_tao() -> None:
    with SessionLocal() as db:
        tao_admin_neu_chua_co(db)
