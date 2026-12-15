import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env", encoding="utf-8-sig")

url = os.getenv("DATABASE_URL") or "sqlite:///./data/app.db"
if url.startswith("sqlite:///./"):
    url = "sqlite:///" + (ROOT / url.removeprefix("sqlite:///./")).as_posix()
    (ROOT / "data").mkdir(exist_ok=True)

engine = create_engine(url, connect_args={"check_same_thread": False, "timeout": 30} if url.startswith("sqlite") else {})

if url.startswith("sqlite"):
    @event.listens_for(engine, "connect")
    def _che_do_ghi(conn, _):
        """WAL: người đọc không chặn người ghi và ngược lại (việc AI đọc file chạy nền cùng lúc người khác thao tác)."""
        cur = conn.cursor()
        cur.execute("PRAGMA journal_mode=WAL")
        cur.execute("PRAGMA synchronous=NORMAL")
        cur.execute("PRAGMA busy_timeout=30000")
        cur.close()
SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    with SessionLocal() as session:
        yield session
