"""Tối ưu: không đọc lại file giống hệt, giới hạn dung lượng, nén dữ liệu, chế độ ghi WAL."""
from pathlib import Path

from sqlalchemy import text

from app import api_tai_len, hang_doi
from app.database import SessionLocal
from app.models import FileTaiLen

PDF = b"%PDF-1.4 noi dung file thu " * 50


def day(c, ten="a.pdf", nd=PDF):
    r = c.post("/api/tai-len", files=[("files", (ten, nd, "application/pdf"))], data={"duong_dan": [ten]})
    assert r.status_code == 200, r.text
    return r.json(), c.get(f"/api/tai-len?dot={r.json()['dot']}").json()["files"][0]


def doc_xong(fid, doc=lambda p: ([], 1)):
    with SessionLocal() as db:
        hang_doi.xu_ly_file(db, db.get(FileTaiLen, fid), doc=doc)


def test_file_giong_het_khong_doc_lai(client):
    r1, f1 = day(client)
    assert f1["trangThai"] == "Chờ đọc" and r1["trung"] == 0
    doc_xong(f1["id"])
    r2, f2 = day(client, "ban-sao-doi-ten.pdf")  # đổi tên vẫn nhận ra vì so nội dung
    assert f2["trangThai"] == "Đã đọc rồi" and r2["trung"] == 1
    assert "a.pdf" in f2["loi"] and "khỏi tốn phí" in f2["loi"]
    _, khac = day(client, "b.pdf", PDF + b"khac")
    assert khac["trangThai"] == "Chờ đọc"  # nội dung khác thì đọc bình thường


def test_trung_ngay_trong_mot_lan_day(client):
    r = client.post("/api/tai-len", files=[("files", ("x.pdf", PDF, "application/pdf")), ("files", ("y.pdf", PDF, "application/pdf"))],
                    data={"duong_dan": ["x.pdf", "y.pdf"]})
    ds = client.get(f"/api/tai-len?dot={r.json()['dot']}").json()["files"]
    assert [f["trangThai"] for f in ds] == ["Chờ đọc", "Đã đọc rồi"]  # AI chỉ đọc một lần


def test_doc_lai_file_trung_va_file_loi_cu_khong_chan(client):
    _, f1 = day(client)
    with SessionLocal() as db:
        db.get(FileTaiLen, f1["id"]).trang_thai = "Lỗi"  # lần trước lỗi, chưa tốn tiền đọc xong
        db.commit()
    _, f2 = day(client)
    assert f2["trangThai"] == "Chờ đọc"  # file lỗi không chặn lần đẩy lại
    doc_xong(f2["id"])
    _, f3 = day(client)
    assert f3["trangThai"] == "Đã đọc rồi"
    r = client.post(f"/api/file/{f3['id']}/doc-lai")  # người dùng vẫn đọc lại được nếu muốn
    assert r.status_code == 200 and r.json()["trangThai"] == "Chờ đọc"
    assert client.post(f"/api/file/{f2['id']}/doc-lai").status_code == 400  # file đã Xong thì không cần


def test_file_qua_lon_bi_tu_choi_va_xoa(client, monkeypatch):
    monkeypatch.setattr(api_tai_len, "TOI_DA_MB", 1)
    r, f = day(client, "lon.pdf", b"x" * (1024 * 1024 + 1))
    assert f["trangThai"] == "Không đọc" and "quá lớn" in f["loi"] and "1 MB" in f["loi"]
    with SessionLocal() as db:
        row = db.get(FileTaiLen, f["id"])
        assert row.ma_bam is None and not Path(row.duong_dan).exists()  # không giữ file dở trên đĩa
    _, nho = day(client, "nho.pdf", b"x" * 1000)
    assert nho["trangThai"] == "Chờ đọc"  # file nhỏ cùng lần vẫn nhận bình thường


def test_gui_nen_gzip_chu_khong_nen_file_goc(so):
    r = so.get("/api/vi-tri", headers={"Accept-Encoding": "gzip"})
    assert r.status_code == 200 and r.headers.get("content-encoding") == "gzip" and len(r.json()) == 116
    _, f = day(so)
    g = so.get(f"/api/file/{f['id']}", headers={"Accept-Encoding": "gzip"})
    assert g.content == PDF and "content-encoding" not in g.headers  # file gốc giữ nguyên


def test_co_so_du_lieu_o_che_do_wal(client):
    with SessionLocal() as db:
        assert db.execute(text("pragma journal_mode")).scalar() == "wal"
        assert db.execute(text("pragma busy_timeout")).scalar() >= 30000
