"""Chatbot: công cụ tra sổ chỉ đọc, lưu lịch sử theo tài khoản, báo lỗi tiếng Việt. Không gọi AI thật."""
import json
from datetime import date, datetime, timedelta
from types import SimpleNamespace

import anthropic
import httpx
import pytest
from fastapi.testclient import TestClient

from app import chat
from app.database import SessionLocal
from app.main import app
from app.models import LanKiemDinh, NguoiDung, TinNhanChat, ViTri
from tests.conftest import dang_nhap_san

HOM_NAY = date(2026, 12, 15)


@pytest.fixture
def so_nho(client, monkeypatch):
    """Sổ nhỏ: 3 vị trí với hạn khác nhau."""
    monkeypatch.setenv("ANTHROPIC_API_KEY", "thu")
    monkeypatch.setenv("ANTHROPIC_MODEL", "mo-hinh-thu")
    with SessionLocal() as db:
        def them(id, nm, loai, ten, han, so):
            db.add(ViTri(id=id, thu_tu=len(db.new) + 1, nha_may=nm, loai=loai, ten=ten, vi_tri_lap_dat="Tủ A", pha=None,
                         tinh_chat="Chính", so_che_tao=so, kieu="K1", han=han))
        them("ct-3-a", "Đồng Nai 3", "Công tơ", "Công tơ 231M", HOM_NAY + timedelta(days=20), "111")
        them("ct-3-b", "Đồng Nai 3", "Công tơ", "Công tơ 232M", HOM_NAY + timedelta(days=400), "222")
        them("ct-4-a", "Đồng Nai 4", "Công tơ", "Công tơ 471M", HOM_NAY - timedelta(days=5), "333")
        db.add(LanKiemDinh(vi_tri_id="ct-4-a", so_che_tao="333", nguon="GCN", ngay_thuc_hien=HOM_NAY, ket_luan="Không đạt",
                           file="a.pdf", hang_muc=[{"ten": "Ngoại quan", "kq": "Đạt"}]))
        db.commit()
    return client


def tra_loi_chu(chu):
    return SimpleNamespace(stop_reason="end_turn", content=[SimpleNamespace(type="text", text=chu)])


def dung_ai(monkeypatch, *luot):
    """AI giả trả lần lượt các câu; ghi lại những gì được gửi."""
    gui = []
    ds = iter(luot)

    def gia(_client, **kw):
        gui.append(json.loads(json.dumps(kw, default=lambda o: "<khoi>")))
        r = next(ds)
        if isinstance(r, Exception):
            raise r
        return r
    monkeypatch.setattr(chat, "_goi", gia)
    monkeypatch.setattr(chat, "tao_client", lambda: None)
    return gui


# ---------- Công cụ tra sổ ----------
def test_cong_cu_tim_theo_han_va_nha_may(so_nho):
    with SessionLocal() as db:
        kq = chat.cong_cu_tim(db, HOM_NAY, nha_may="Đồng Nai 3", trang_thai_han="Gấp")
        assert [d["id"] for d in kq["ketQua"]] == ["ct-3-a"]
        assert kq["ketQua"][0]["soNgayConLai"] == 20
        tat_ca = chat.cong_cu_tim(db, HOM_NAY)
        assert tat_ca["tongSo"] == 3
        assert tat_ca["ketQua"][0]["id"] == "ct-4-a"  # quá hạn lên đầu
        assert chat.cong_cu_tim(db, HOM_NAY, ket_luan="Không đạt")["ketQua"][0]["id"] == "ct-4-a"
        assert chat.cong_cu_tim(db, HOM_NAY, tu_khoa="232m")["ketQua"][0]["id"] == "ct-3-b"


def test_cong_cu_chi_tiet_va_thong_ke(so_nho):
    with SessionLocal() as db:
        d = chat.cong_cu_chi_tiet(db, HOM_NAY, "ct-4-a")
        assert d["trangThaiHan"] == "Quá hạn" and d["lichSu"][0]["hangMuc"].startswith("1 dòng")
        assert chat.cong_cu_chi_tiet(db, HOM_NAY, "ct-4-a", True)["lichSu"][0]["hangMuc"][0]["ten"] == "Ngoại quan"
        assert "loi" in chat.cong_cu_chi_tiet(db, HOM_NAY, "khong-co")
        tk = chat.cong_cu_thong_ke(db, HOM_NAY)
        assert tk["tongSoViTri"] == 3 and tk["ketLuanKhongDat"] == 1
        assert tk["theoNhaMayVaLoai"]["Đồng Nai 3"]["Công tơ"]["tong"] == 2


def test_cong_cu_chi_doc_khong_doi_so(so_nho):
    with SessionLocal() as db:
        truoc = db.query(ViTri).count(), db.query(LanKiemDinh).count()
        for ten, ts in [("tim_thiet_bi", {"loai": "Công tơ"}), ("xem_chi_tiet", {"id": "ct-3-a"}), ("thong_ke", {}),
                        ("xoa_het", {}), ("tim_thiet_bi", {"loai": 5, "la": "x"}), ("lich_kiem_dinh_nam", {"nam": 2027})]:
            json.loads(chat.chay_cong_cu(db, ten, ts, HOM_NAY))
        assert (db.query(ViTri).count(), db.query(LanKiemDinh).count()) == truoc
        assert {c["name"] for c in chat.CONG_CU} == {"tim_thiet_bi", "xem_chi_tiet", "thong_ke", "lich_kiem_dinh_nam"}


# ---------- Hỏi đáp ----------
def test_hoi_dap_co_tra_so_roi_tra_loi(so_nho, monkeypatch):
    tim = SimpleNamespace(stop_reason="tool_use", content=[
        SimpleNamespace(type="tool_use", id="t1", name="tim_thiet_bi", input={"nha_may": "Đồng Nai 3", "trang_thai_han": "Gấp"})])
    gui = dung_ai(monkeypatch, tim, tra_loi_chu("Công tơ 231M sắp hết hạn, còn 20 ngày."))
    r = so_nho.post("/api/chat", json={"noiDung": "công tơ nào gấp ở Đồng Nai 3?"})
    assert r.status_code == 200, r.text
    assert r.json()["traLoi"]["noiDung"].startswith("Công tơ 231M")
    # kết quả tra sổ đã được trả lại cho AI ở lượt hai
    assert len(gui) == 2 and gui[0]["model"] == "mo-hinh-thu"
    ket_qua_tra = gui[1]["messages"][-1]["content"][0]
    assert ket_qua_tra["type"] == "tool_result" and "ct-3-a" in ket_qua_tra["content"]
    # lưu lịch sử
    ls = so_nho.get("/api/chat").json()
    assert [t["vai"] for t in ls] == ["user", "assistant"]


def test_lich_su_rieng_tung_tai_khoan_va_xoa(so_nho, monkeypatch):
    dung_ai(monkeypatch, tra_loi_chu("Một"), tra_loi_chu("Hai"))
    so_nho.post("/api/chat", json={"noiDung": "câu của quản trị"})
    khac = dang_nhap_san(TestClient(app), "xem", "nguoi_xem")
    assert khac.get("/api/chat").json() == []  # người khác không thấy
    khac.post("/api/chat", json={"noiDung": "câu của người xem"})
    assert len(so_nho.get("/api/chat").json()) == 2
    assert khac.delete("/api/chat").status_code == 200
    assert khac.get("/api/chat").json() == [] and len(so_nho.get("/api/chat").json()) == 2


def test_chua_dang_nhap_bi_chan(so_nho):
    k = TestClient(app)
    assert k.get("/api/chat").status_code == 401
    assert k.post("/api/chat", json={"noiDung": "xin chào"}).status_code == 401
    assert k.delete("/api/chat").status_code == 401


def test_cau_hoi_rong_va_qua_dai(so_nho):
    assert so_nho.post("/api/chat", json={"noiDung": "   "}).status_code == 422
    assert so_nho.post("/api/chat", json={"noiDung": "a" * 3000}).status_code == 422


def test_chi_gui_ai_cac_tin_gan_day_bat_dau_bang_cau_hoi(so_nho, monkeypatch):
    with SessionLocal() as db:
        uid = db.query(NguoiDung).first().id
        for i in range(30):
            db.add(TinNhanChat(nguoi_dung_id=uid, vai="user" if i % 2 == 0 else "assistant", noi_dung=f"tin {i}", luc=datetime.now()))
        db.commit()
    gui = dung_ai(monkeypatch, tra_loi_chu("ok"))
    so_nho.post("/api/chat", json={"noiDung": "mới"})
    msgs = gui[0]["messages"]
    assert len(msgs) <= chat.SO_TIN_GUI_AI and msgs[0]["role"] == "user" and msgs[-1]["content"] == "mới"


# ---------- Lỗi ----------
def _loi(cls, ma, noi="x"):
    req = httpx.Request("POST", "http://x")
    return cls(noi, response=httpx.Response(ma, request=req), body={"error": {"message": noi}})


@pytest.mark.parametrize("loi,mong", [
    (_loi(anthropic.AuthenticationError, 401), "không đúng"),
    (_loi(anthropic.RateLimitError, 429), "quá tải"),
    (_loi(anthropic.BadRequestError, 400, "credit balance is too low"), "hết tiền"),
    (anthropic.APIConnectionError(request=httpx.Request("POST", "http://x")), "Không kết nối"),
])
def test_loi_ai_bao_tieng_viet_va_khong_mat_cau_hoi(so_nho, monkeypatch, loi, mong):
    dung_ai(monkeypatch, loi)
    r = so_nho.post("/api/chat", json={"noiDung": "hỏi thử"})
    assert r.status_code == 502 and mong in r.json()["detail"]
    ls = so_nho.get("/api/chat").json()
    assert [t["noiDung"] for t in ls] == ["hỏi thử"]  # câu hỏi vẫn còn


def test_thieu_khoa_ai(so_nho, monkeypatch):
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.delenv("ANTHROPIC_AUTH_TOKEN", raising=False)
    r = so_nho.post("/api/chat", json={"noiDung": "xin chào"})
    assert r.status_code == 502 and "Chưa có khóa AI" in r.json()["detail"]


def test_tra_so_qua_nhieu_lan_thi_dung(so_nho, monkeypatch):
    lap = SimpleNamespace(stop_reason="tool_use", content=[SimpleNamespace(type="tool_use", id="t", name="thong_ke", input={})])
    dung_ai(monkeypatch, *[lap] * (chat.VONG_TOI_DA + 1))
    r = so_nho.post("/api/chat", json={"noiDung": "hỏi mãi"})
    assert r.status_code == 502 and "quá nhiều lần" in r.json()["detail"]


# ---------- Lập lịch, câu trả lời rỗng ----------
def test_cong_cu_lich_nam_gom_theo_noi_lap_dat(so_nho):
    with SessionLocal() as db:
        db.get(ViTri, "ct-3-b").han = date(2027, 4, 1)
        db.get(ViTri, "ct-3-a").han = date(2027, 2, 10)
        db.get(ViTri, "ct-3-b").vi_tri_lap_dat = "Tủ  A"  # khác dấu cách vẫn là một nơi
        db.commit()
        kq = chat.cong_cu_lich_nam(db, HOM_NAY, 2027)
        assert kq["tongSoThietBi"] == 2 and len(kq["theoNoiLapDat"]) == 1
        n = kq["theoNoiLapDat"][0]
        assert n["nhaMay"] == "Đồng Nai 3" and list(n["theoThang"]) == ["02/2027", "04/2027"]
        assert kq["soThietBiMoiThang"] == {"02/2027": 1, "04/2027": 1}
        assert chat.cong_cu_lich_nam(db, HOM_NAY, 2031)["tongSoThietBi"] == 0
        assert [d["id"] for d in chat.cong_cu_tim(db, HOM_NAY, nam_han=2027)["ketQua"]] == ["ct-3-a", "ct-3-b"]


@pytest.mark.parametrize("phan_hoi,mong", [
    (SimpleNamespace(stop_reason="max_tokens", content=[SimpleNamespace(type="thinking")]), "chia nhỏ"),
    (SimpleNamespace(stop_reason="end_turn", content=[SimpleNamespace(type="text", text="  ")]), "chưa trả lời được"),
])
def test_tra_loi_rong_hoac_bi_cat_bao_ro_khong_luu_cau_gia(so_nho, monkeypatch, phan_hoi, mong):
    dung_ai(monkeypatch, phan_hoi)
    r = so_nho.post("/api/chat", json={"noiDung": "câu khó"})
    assert r.status_code == 502 and mong in r.json()["detail"]
    assert [t["vai"] for t in so_nho.get("/api/chat").json()] == ["user"]  # không lưu câu trả lời giả


def test_goi_ai_co_du_cho_suy_nghi(so_nho, monkeypatch):
    gui = dung_ai(monkeypatch, tra_loi_chu("ok"))
    so_nho.post("/api/chat", json={"noiDung": "lập lịch năm 2027"})
    assert gui[0]["max_tokens"] >= 8000 and gui[0]["output_config"]["effort"] in ("low", "medium", "high")
    assert "lich_kiem_dinh_nam" in {t["name"] for t in gui[0]["tools"]}
