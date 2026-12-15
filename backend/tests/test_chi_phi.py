"""Ghi số token và tiền mỗi lần gọi AI, báo cáo theo file và theo tính năng."""
from datetime import datetime
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app import chat, chi_phi, hang_doi
from app.database import SessionLocal
from app.main import app
from app.models import FileTaiLen, LuotGoiAi
from tests.conftest import dang_nhap_san


def usage(vao=1000, ra=500, cd=0, cg=0):
    return SimpleNamespace(input_tokens=vao, output_tokens=ra, cache_read_input_tokens=cd, cache_creation_input_tokens=cg)


def test_tinh_tien_theo_bang_gia():
    # Sonnet 5.5: 2 USD vào, 10 USD ra mỗi triệu token
    assert chi_phi.tinh_usd("claude-sonnet-5-5", 1_000_000, 1_000_000) == pytest.approx(12.0)
    assert chi_phi.tinh_usd("claude-sonnet-5-5", 2732, 2000) == pytest.approx(0.005464 + 0.02)
    assert chi_phi.tinh_usd("claude-sonnet-5-5", 0, 0, cache_doc=1_000_000) == pytest.approx(0.2)  # đọc từ bộ nhớ đệm bằng 0,1 lần
    assert chi_phi.tinh_usd("mo-hinh-la", 100, 100) is None  # chưa có giá thì không đoán


def test_gia_doi_bang_env(monkeypatch):
    monkeypatch.setenv("GIA_AI_VAO", "1")
    monkeypatch.setenv("GIA_AI_RA", "3")
    assert chi_phi.tinh_usd("mo-hinh-la", 1_000_000, 1_000_000) == pytest.approx(4.0)


def test_ghi_va_bao_cao_theo_file(client, monkeypatch):
    monkeypatch.setenv("ANTHROPIC_MODEL", "claude-sonnet-5-5")
    with SessionLocal() as db:
        f = FileTaiLen(dot="d", ten="bien-ban.pdf", duong_dan="x", luc=datetime.now(), so_trang=4, nguoi="quan_tri")
        db.add(f)
        db.commit()
        fid = f.id
    tk = chi_phi.boi_canh.set({"file_id": fid, "ten": "bien-ban.pdf", "nguoi": "quan_tri"})
    try:
        chi_phi.ghi("doc_file", "claude-sonnet-5-5", usage(10_000, 8_000))
        chi_phi.ghi("doc_file", "claude-sonnet-5-5", usage(10_000, 8_000))
    finally:
        chi_phi.boi_canh.reset(tk)
    chi_phi.ghi("chat", "claude-sonnet-5-5", usage(3000, 200), nguoi="quan_tri")
    r = client.get("/api/chi-phi-ai").json()
    assert r["tong"]["luot"] == 3 and r["docFile"]["luot"] == 2 and r["chat"]["luot"] == 1
    mot_luot = 10_000 * 2e-6 + 8_000 * 10e-6
    assert r["docFile"]["usd"] == pytest.approx(2 * mot_luot)
    assert r["docFile"]["tokenVao"] == 20_000 and r["docFile"]["tokenRa"] == 16_000
    f = r["theoFile"][0]
    assert f["ten"] == "bien-ban.pdf" and f["soTrang"] == 4 and f["usdMoiTrang"] == pytest.approx(2 * mot_luot / 4)
    assert f["vndMoiTrang"] == pytest.approx(f["usdMoiTrang"] * r["tyGia"])
    assert r["luot"][0]["tinhNang"] == "chat" and r["luot"][0]["nguoi"] == "quan_tri"  # mới nhất trước


def test_chi_phi_chi_cho_ky_thuat_tro_len(client):
    assert TestClient(app).get("/api/chi-phi-ai").status_code == 401
    xem = dang_nhap_san(TestClient(app), "xem", "nguoi_xem")
    assert xem.get("/api/chi-phi-ai").status_code == 403
    kt = dang_nhap_san(TestClient(app), "ky_thuat", "nguoi_kt")
    assert kt.get("/api/chi-phi-ai").status_code == 200


def test_ghi_loi_khong_lam_hong_viec_chinh(monkeypatch):
    monkeypatch.setattr(chi_phi, "SessionLocal", lambda: (_ for _ in ()).throw(RuntimeError("hỏng")))
    chi_phi.ghi("chat", "claude-sonnet-5-5", usage())  # không được ném lỗi
    chi_phi.ghi("chat", "claude-sonnet-5-5", None)


def test_hoi_dap_ghi_chi_phi_moi_lan_goi(client, monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "thu")
    monkeypatch.setenv("ANTHROPIC_MODEL", "claude-sonnet-5-5")
    luot = iter([
        SimpleNamespace(stop_reason="tool_use", usage=usage(2000, 100), content=[SimpleNamespace(type="tool_use", id="t", name="thong_ke", input={})]),
        SimpleNamespace(stop_reason="end_turn", usage=usage(3000, 300), content=[SimpleNamespace(type="text", text="Xong")]),
    ])
    monkeypatch.setattr(chat, "_goi", lambda _c, **kw: next(luot))
    monkeypatch.setattr(chat, "tao_client", lambda: None)
    assert client.post("/api/chat", json={"noiDung": "có bao nhiêu thiết bị?"}).status_code == 200
    r = client.get("/api/chi-phi-ai").json()
    assert r["chat"]["luot"] == 2 and r["chat"]["tokenVao"] == 5000 and r["chat"]["tokenRa"] == 400
    assert r["luot"][0]["nguoi"] == "quan_tri"


def test_doc_file_ghi_kem_ten_file(client, monkeypatch):
    """Hàng đợi đặt ngữ cảnh: lần gọi AI trong lúc đọc file được gắn đúng file và người đẩy."""
    with SessionLocal() as db:
        f = FileTaiLen(dot="d", ten="a.pdf", duong_dan="x", luc=datetime.now(), nguoi="nguoi_day")
        db.add(f)
        db.commit()

        def doc_gia(_path):
            chi_phi.ghi("doc_file", "claude-sonnet-5-5", usage(100, 50))
            return [], 2
        hang_doi.xu_ly_file(db, f, doc=doc_gia)
        fid = f.id
    assert chi_phi.boi_canh.get() is None  # ngữ cảnh đã được trả lại
    with SessionLocal() as db:
        l = db.query(LuotGoiAi).one()
        assert (l.file_id, l.ten, l.nguoi, l.tinh_nang) == (fid, "a.pdf", "nguoi_day", "doc_file")


def test_goi_ai_doc_file_ghi_chi_phi_ke_ca_khi_bi_cat_cut(client, monkeypatch):
    from app import doc_giay
    monkeypatch.setenv("ANTHROPIC_MODEL", "claude-sonnet-5-5")

    class Dong:
        def __enter__(self): return self
        def __exit__(self, *a): return False
        def get_final_message(self):
            return SimpleNamespace(stop_reason="max_tokens", usage=usage(4000, 64000), content=[])

    monkeypatch.setattr(doc_giay.anthropic, "Anthropic", lambda **kw: SimpleNamespace(messages=SimpleNamespace(stream=lambda **k: Dong())))
    with pytest.raises(doc_giay.LoiDoc):
        doc_giay._goi_ai([], "x")
    with SessionLocal() as db:
        l = db.query(LuotGoiAi).one()
        assert (l.token_vao, l.token_ra) == (4000, 64000) and l.usd == pytest.approx(0.008 + 0.64)  # đã tốn tiền dù không dùng được
