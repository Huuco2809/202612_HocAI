import os
import tempfile
from pathlib import Path

_TAM = Path(tempfile.mkdtemp())
os.environ["DATABASE_URL"] = "sqlite:///" + (_TAM / "test.db").as_posix()
os.environ["THU_MUC_FILE"] = str(_TAM / "pdfs")

from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from app import models  # noqa: F401
from app.auth import bam
from app.database import Base, SessionLocal, engine
from app.models import NguoiDung
from app.main import app
from app.bang_theo_doi import doc_bang_theo_doi
from app.nap_san import FILE_MAC_DINH, ghi_vao_so


def dang_nhap_san(c: TestClient, vai_tro: str, ten: str | None = None) -> TestClient:
    """Tạo tài khoản mẫu rồi đăng nhập; mặc định các test cũ chạy bằng quản trị."""
    ten = ten or vai_tro
    with SessionLocal() as db:
        db.add(NguoiDung(ten_dang_nhap=ten, ho_ten=ten, mat_khau=bam("matkhau123"), vai_tro=vai_tro, tao_luc=datetime.now()))
        db.commit()
    r = c.post("/api/dang-nhap", json={"tenDangNhap": ten, "matKhau": "matkhau123"})
    assert r.status_code == 200, r.text
    return c


@pytest.fixture
def client():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    return dang_nhap_san(TestClient(app), "quan_tri")


@pytest.fixture(scope="session")
def bang_mau():
    """Bảng theo dõi mẫu, đọc một lần cho mọi test."""
    if not FILE_MAC_DINH.is_file():
        pytest.skip("Thiếu file mẫu Bangtheodoithietbidodem.pdf")
    return doc_bang_theo_doi(FILE_MAC_DINH)


@pytest.fixture
def so(client, bang_mau):
    """Sổ đã nạp sẵn từ bảng theo dõi mẫu."""
    with SessionLocal() as db:
        ghi_vao_so(db, bang_mau, FILE_MAC_DINH.name)
    return client
