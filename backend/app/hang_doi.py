"""Đọc lần lượt các file đã đẩy lên (chạy nền), mỗi giấy thành một phiếu."""
import logging
import os
import threading
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import chi_phi, doc_giay
from app.database import ROOT, SessionLocal
from app.models import FileTaiLen
from app.xu_ly import tao_phieu

log = logging.getLogger(__name__)
_co_viec = threading.Event()


def thu_muc_file() -> Path:
    return Path(os.getenv("THU_MUC_FILE") or ROOT / "data" / "pdfs")


def duong_dan_that(f: FileTaiLen) -> Path:
    """Đường dẫn file đã lưu. Ứng dụng dời sang máy khác hoặc chạy trong Docker thì tìm lại trong thư mục file."""
    p = Path(f.duong_dan)
    if p.is_file():
        return p
    return thu_muc_file() / f.dot / f.duong_dan.replace("\\", "/").rsplit("/", 1)[-1]


def xu_ly_file(db: Session, f: FileTaiLen, doc=None) -> None:
    """Gửi file cho AI đọc rồi tạo phiếu cho từng giấy. `doc` thay được khi kiểm thử."""
    doc = doc or doc_giay.doc_file
    f.trang_thai, f.loi = "Đang đọc", None
    db.commit()
    boi_canh = chi_phi.boi_canh.set({"file_id": f.id, "ten": f.ten, "nguoi": f.nguoi})
    try:
        ds, so_trang = doc(duong_dan_that(f))
    except doc_giay.LoiDoc as e:
        f.trang_thai, f.loi = "Lỗi", str(e)
        db.commit()
        return
    except Exception as e:  # lỗi bất ngờ: giữ file, báo để đọc lại
        log.exception("Lỗi khi đọc %s", f.ten)
        f.trang_thai, f.loi = "Lỗi", f"Lỗi khi đọc file: {e}"
        db.commit()
        return
    finally:
        chi_phi.boi_canh.reset(boi_canh)
    f.so_trang = so_trang
    try:
        for g in ds:
            tao_phieu(db, f, g)
            db.commit()
    except Exception as e:
        db.rollback()
        log.exception("Lỗi khi so với sổ %s", f.ten)
        f.trang_thai, f.loi = "Lỗi", f"Lỗi khi so với sổ: {e}"
        db.commit()
        return
    if not ds:
        f.loi = "AI không tìm thấy giấy kiểm định nào trong file này."
    f.trang_thai = "Xong"
    db.commit()


def bao_co_viec():
    _co_viec.set()


def _vong_lap():
    while True:
        _co_viec.wait(timeout=30)
        _co_viec.clear()
        while True:
            with SessionLocal() as db:
                f = db.scalar(select(FileTaiLen).where(FileTaiLen.trang_thai == "Chờ đọc").order_by(FileTaiLen.id))
                if not f:
                    break
                xu_ly_file(db, f)


def bat_dau():
    """Gọi khi ứng dụng khởi động: file đang đọc dở thì đọc lại."""
    with SessionLocal() as db:
        for f in db.scalars(select(FileTaiLen).where(FileTaiLen.trang_thai == "Đang đọc")):
            f.trang_thai = "Chờ đọc"
        db.commit()
    threading.Thread(target=_vong_lap, daemon=True, name="doc-file").start()
    bao_co_viec()
