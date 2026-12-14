import os
import tempfile
from pathlib import Path

_TAM = Path(tempfile.mkdtemp())
os.environ["DATABASE_URL"] = "sqlite:///" + (_TAM / "test.db").as_posix()
os.environ["THU_MUC_FILE"] = str(_TAM / "pdfs")

import pytest
from fastapi.testclient import TestClient

from app import models  # noqa: F401
from app.database import Base, SessionLocal, engine
from app.main import app
from app.bang_theo_doi import doc_bang_theo_doi
from app.nap_san import FILE_MAC_DINH, ghi_vao_so


@pytest.fixture
def client():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    return TestClient(app)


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
