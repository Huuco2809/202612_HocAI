import hashlib
import os
import re
import uuid
from datetime import datetime
from pathlib import Path

import pymupdf
from app.auth import can_dang_nhap, can_ky_thuat
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import ROOT, get_db
from app.hang_doi import bao_co_viec, duong_dan_that, thu_muc_file
from app.models import FileTaiLen, NhatKy, Phieu
from app.api import lan_ra
from app.xu_ly import CHO_XEM, BO_QUA, KHAC, LoiThaoTac, duyet_phieu, hoan_tac, lan_tu_giay, sua_phieu

router = APIRouter(prefix="/api", dependencies=[Depends(can_dang_nhap)])
DOC_DUOC = {".pdf", ".docx", ".doc"}
BO_QUA_TEN = {"thumbs.db", "desktop.ini", ".ds_store"}
TOI_DA_MB = int(os.getenv("TOI_DA_MB_FILE") or 100)  # mỗi file tối đa bao nhiêu MB
DA_DOC = ("Xong", "Chờ đọc", "Đang đọc")  # file cùng nội dung ở các trạng thái này thì không đọc lại


async def _luu_file(up: UploadFile, dich: Path) -> tuple[str, int, bool]:
    """Ghi từng khúc xuống đĩa (không nạp cả file vào bộ nhớ), tính mã băm. Quá dài thì dừng và xóa phần đã ghi."""
    h, n = hashlib.sha256(), 0
    qua_dai = False
    with dich.open("wb") as out:
        while khuc := await up.read(1 << 20):
            n += len(khuc)
            if n > TOI_DA_MB * 1024 * 1024:
                qua_dai = True
                break
            h.update(khuc)
            out.write(khuc)
    if qua_dai:
        dich.unlink(missing_ok=True)
    return h.hexdigest(), n, qua_dai


def file_ra(f: FileTaiLen) -> dict:
    return {"id": f.id, "ten": f.ten, "trangThai": f.trang_thai, "loi": f.loi, "soTrang": f.so_trang,
            "luc": f.luc.strftime("%d/%m/%Y %H:%M")}


def phieu_ra(p: Phieu, db: Session | None = None) -> dict:
    lan = None
    if p.kieu_giay != KHAC:
        lan = lan_ra(lan_tu_giay(p.du_lieu, p.du_lieu.get("so_che_tao"), None))
        lan.update(fileId=p.file_id, file=p.file.ten)
    nk = None
    if db is not None:
        nk = db.scalar(select(NhatKy.id).where(NhatKy.phieu_id == p.id, NhatKy.da_hoan_tac.is_(False))
                       .order_by(NhatKy.id.desc()).limit(1))
    return {"lan": lan, "nhatKyId": nk, "loai": p.du_lieu.get("loai_thiet_bi"),"id": p.id, "fileId": p.file_id, "file": p.file.ten, "trang": p.trang, "kieuGiay": p.kieu_giay,
            "tieuDe": p.tieu_de, "viTriId": p.vi_tri_id, "cachTim": p.cach_tim, "duLieu": p.du_lieu,
            "canhBao": p.canh_bao, "thayDoi": p.thay_doi, "trangThai": p.trang_thai, "ghiChu": p.ghi_chu,
            "luc": p.luc.strftime("%d/%m/%Y %H:%M")}


def nhat_ky_ra(n: NhatKy, db: Session) -> dict:
    p = db.get(Phieu, n.phieu_id)
    return {"tieuDe": p.tieu_de if p else "", "trang": p.trang if p else None, "fileId": p.file_id if p else None,
            "viTri": (p.cach_tim or "").rsplit(" (", 1)[0] if p else "","id": n.id, "luc": n.luc.strftime("%d/%m/%Y %H:%M"), "phieuId": n.phieu_id, "viTriId": n.vi_tri_id,
            "file": n.file, "cach": n.cach, "nguoi": n.nguoi, "nguoiHoanTac": n.nguoi_hoan_tac, "thayDoi": n.thay_doi, "daHoanTac": n.da_hoan_tac,
            "lucHoanTac": n.luc_hoan_tac.strftime("%d/%m/%Y %H:%M") if n.luc_hoan_tac else None}


def _ten_an_toan(ten: str) -> str:
    return re.sub(r'[\\/:*?"<>|]+', "_", Path(ten).name)[:150] or "file"


@router.post("/tai-len")
async def tai_len(files: list[UploadFile] = File(...), duong_dan: list[str] = Form(default=[]), db: Session = Depends(get_db), me=Depends(can_ky_thuat)):
    dot = uuid.uuid4().hex[:12]
    thu_muc = thu_muc_file() / dot
    thu_muc.mkdir(parents=True, exist_ok=True)
    nhan = trung = 0
    for i, up in enumerate(files):
        ten = (duong_dan[i] if i < len(duong_dan) and duong_dan[i] else up.filename or "file").replace("\\", "/")
        if Path(ten).name.lower() in BO_QUA_TEN:
            continue
        dich = thu_muc / f"{i:03d}_{_ten_an_toan(ten)}"
        ma, kich_thuoc, qua_dai = await _luu_file(up, dich)
        doc_duoc = Path(ten).suffix.lower() in DOC_DUOC
        trang_thai, loi = ("Chờ đọc", None) if doc_duoc else ("Không đọc", "Chỉ đọc được file PDF hoặc Word (.docx).")
        if qua_dai:
            trang_thai, loi = "Không đọc", f"File quá lớn (tối đa {TOI_DA_MB} MB). Hãy tách nhỏ file rồi đẩy lại."
        elif doc_duoc:
            cu = db.scalar(select(FileTaiLen).where(FileTaiLen.ma_bam == ma, FileTaiLen.trang_thai.in_(DA_DOC)).order_by(FileTaiLen.id))
            if cu:
                trang_thai = "Đã đọc rồi"
                loi = (f"Giống file \"{cu.ten}\" đã đẩy lúc {cu.luc:%d/%m/%Y %H:%M}, nên không đọc lại để khỏi tốn phí AI. "
                       "Bấm Đọc lại nếu vẫn muốn đọc.")
                trung += 1
        db.add(FileTaiLen(dot=dot, ten=ten, duong_dan=str(dich), luc=datetime.now(), nguoi=me.ten_dang_nhap,
                          trang_thai=trang_thai, loi=loi, ma_bam=None if qua_dai else ma))
        db.flush()
        nhan += 1
    if not nhan:
        raise HTTPException(400, "Không có file nào để đọc.")
    db.commit()
    bao_co_viec()
    return {"dot": dot, "trung": trung}


@router.get("/tai-len")
def tinh_hinh(dot: str | None = None, db: Session = Depends(get_db)):
    """Lần đẩy gần nhất (hoặc theo mã): các file và phiếu; kèm mọi phiếu đang chờ xem."""
    if not dot:
        dot = db.scalar(select(FileTaiLen.dot).order_by(FileTaiLen.id.desc()).limit(1))
    files = db.scalars(select(FileTaiLen).where(FileTaiLen.dot == dot).order_by(FileTaiLen.id)).all() if dot else []
    ids = [f.id for f in files]
    phieu_dot = db.scalars(select(Phieu).where(Phieu.file_id.in_(ids)).order_by(Phieu.id)).all() if ids else []
    cho = db.scalars(select(Phieu).where(Phieu.trang_thai == CHO_XEM).order_by(Phieu.id)).all()
    return {"dot": dot, "files": [file_ra(f) for f in files], "phieu": [phieu_ra(p, db) for p in phieu_dot],
            "choXem": [phieu_ra(p, db) for p in cho]}


def _phieu(db: Session, id: int) -> Phieu:
    p = db.get(Phieu, id)
    if not p:
        raise HTTPException(404, "Không tìm thấy phiếu này")
    return p


@router.patch("/phieu/{id}")
def sua(id: int, body: dict, db: Session = Depends(get_db), _=Depends(can_ky_thuat)):
    p = _phieu(db, id)
    try:
        sua_phieu(db, p, body.get("duLieu") or {})
    except LoiThaoTac as e:
        raise HTTPException(400, str(e))
    db.commit()
    return phieu_ra(p, db)


@router.post("/phieu/{id}/cap-nhat")
def cap_nhat(id: int, db: Session = Depends(get_db), me=Depends(can_ky_thuat)):
    p = _phieu(db, id)
    try:
        duyet_phieu(db, p, me.ten_dang_nhap)
    except LoiThaoTac as e:
        db.commit()
        raise HTTPException(400, str(e))
    db.commit()
    return phieu_ra(p, db)


@router.post("/phieu/{id}/bo-qua")
def bo_qua(id: int, db: Session = Depends(get_db), _=Depends(can_ky_thuat)):
    p = _phieu(db, id)
    if p.trang_thai != CHO_XEM:
        raise HTTPException(400, "Chỉ bỏ qua được phiếu đang chờ xem.")
    p.trang_thai = BO_QUA
    db.commit()
    return phieu_ra(p, db)


@router.get("/nhat-ky")
def nhat_ky(db: Session = Depends(get_db)):
    return [nhat_ky_ra(n, db) for n in db.scalars(select(NhatKy).order_by(NhatKy.id.desc()).limit(500))]


@router.post("/nhat-ky/{id}/hoan-tac")
def bo_cap_nhat(id: int, db: Session = Depends(get_db), me=Depends(can_ky_thuat)):
    n = db.get(NhatKy, id)
    if not n:
        raise HTTPException(404, "Không tìm thấy lần cập nhật này")
    try:
        hoan_tac(db, n, me.ten_dang_nhap)
    except LoiThaoTac as e:
        raise HTTPException(400, str(e))
    db.commit()
    return nhat_ky_ra(n, db)


def _file(db: Session, id: int) -> FileTaiLen:
    f = db.get(FileTaiLen, id)
    if not f or not duong_dan_that(f).is_file():
        raise HTTPException(404, "Không tìm thấy file gốc")
    return f


@router.post("/file/{id}/doc-lai")
def doc_lai(id: int, db: Session = Depends(get_db), _=Depends(can_ky_thuat)):
    f = _file(db, id)
    if f.trang_thai not in ("Lỗi", "Đã đọc rồi"):
        raise HTTPException(400, "Chỉ đọc lại được file bị lỗi hoặc file đã đọc rồi.")
    f.trang_thai, f.loi = "Chờ đọc", None
    db.commit()
    bao_co_viec()
    return file_ra(f)


@router.get("/file/{id}")
def mo_file(id: int, db: Session = Depends(get_db)):
    f = _file(db, id)
    ten = Path(f.ten).name
    loai = "application/pdf" if ten.lower().endswith(".pdf") else None
    return FileResponse(duong_dan_that(f), media_type=loai, filename=ten, content_disposition_type="inline")


@router.get("/file/{id}/trang/{so}")
def anh_trang(id: int, so: int, db: Session = Depends(get_db)):
    f = _file(db, id)
    if not f.duong_dan.lower().endswith(".pdf"):
        raise HTTPException(404, "File này không có ảnh trang")
    try:
        doc = pymupdf.open(duong_dan_that(f))
    except Exception:
        raise HTTPException(404, "File PDF bị hỏng, không có ảnh trang")
    with doc:
        if not 1 <= so <= doc.page_count:
            raise HTTPException(404, "Không có trang này")
        anh = doc[so - 1].get_pixmap(dpi=110).tobytes("jpeg", jpg_quality=80)
    return Response(anh, media_type="image/jpeg", headers={"Cache-Control": "max-age=3600"})
