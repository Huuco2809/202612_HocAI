from fastapi.testclient import TestClient

from app.auth import MAT_KHAU_DAU, dung_mat_khau, bam, khoi_tao
from app.main import app
from tests.conftest import dang_nhap_san


def khach(client) -> TestClient:
    return TestClient(app)


def test_bam_mat_khau():
    h = bam("abc12345")
    assert "abc12345" not in h and h.startswith("scrypt$")
    assert dung_mat_khau("abc12345", h) and not dung_mat_khau("sai", h)
    assert bam("abc12345") != h  # mỗi lần một muối riêng


def test_chua_dang_nhap_bi_chan(client):
    k = khach(client)
    assert k.get("/api/vi-tri").status_code == 401
    assert k.get("/api/health").status_code == 200
    assert k.post("/api/dang-nhap", json={"tenDangNhap": "quan_tri", "matKhau": "sai"}).status_code == 401


def test_admin_lan_dau_phai_doi_mat_khau(client):
    from app.database import SessionLocal
    from app.models import NguoiDung
    with SessionLocal() as db:
        db.query(NguoiDung).delete()
        db.commit()
    khoi_tao()
    k = khach(client)
    r = k.post("/api/dang-nhap", json={"tenDangNhap": "admin", "matKhau": MAT_KHAU_DAU})
    assert r.status_code == 200 and r.json()["phaiDoiMatKhau"] is True
    assert k.get("/api/vi-tri").status_code == 403  # chưa đổi thì chưa dùng được
    assert k.post("/api/doi-mat-khau", json={"matKhauCu": MAT_KHAU_DAU, "matKhauMoi": "ngan"}).status_code == 422
    assert k.post("/api/doi-mat-khau", json={"matKhauCu": MAT_KHAU_DAU, "matKhauMoi": "MatKhauMoi9"}).status_code == 200
    assert k.get("/api/vi-tri").status_code == 200


def test_chi_xem_khong_cap_nhat_duoc(so):
    xem = dang_nhap_san(TestClient(app), "xem")
    assert xem.get("/api/vi-tri").status_code == 200
    assert xem.get("/api/xuat/bao-cao").status_code == 200
    assert xem.patch("/api/vi-tri/ct-3-231M", json={"ct": "1"}).status_code == 403
    assert xem.post("/api/tai-len", files={"files": ("a.pdf", b"x")}).status_code == 403
    assert xem.post("/api/phieu/1/cap-nhat").status_code == 403
    assert xem.post("/api/nhat-ky/1/hoan-tac").status_code == 403
    assert xem.put("/api/cai-dat", json={"sapHet": 50}).status_code == 403
    assert xem.get("/api/nguoi-dung").status_code == 403


def test_ky_thuat_cap_nhat_nhung_khong_cai_dat(so):
    kt = dang_nhap_san(TestClient(app), "ky_thuat")
    vt = kt.get("/api/vi-tri").json()
    cong_to = next(v for v in vt if v["loai"] == "Công tơ")
    assert kt.patch(f"/api/vi-tri/{cong_to['id']}", json={"ct": "200/1"}).status_code == 200
    assert kt.put("/api/cai-dat", json={"sapHet": 50}).status_code == 403
    assert kt.get("/api/nguoi-dung").status_code == 403


def test_quan_tri_quan_ly_tai_khoan(client):
    r = client.post("/api/nguoi-dung", json={"tenDangNhap": "an", "hoTen": "An", "vaiTro": "xem", "matKhau": "tamthoi123"})
    assert r.status_code == 200 and r.json()["phaiDoiMatKhau"] is True
    assert "mat_khau" not in r.text and "matKhau" not in r.text
    assert client.post("/api/nguoi-dung", json={"tenDangNhap": "AN", "vaiTro": "xem", "matKhau": "tamthoi123"}).status_code == 409
    an = khach(client)
    assert an.post("/api/dang-nhap", json={"tenDangNhap": "an", "matKhau": "tamthoi123"}).status_code == 200
    uid = r.json()["id"]
    # khóa thì phiên đang mở cũng mất hiệu lực
    assert client.patch(f"/api/nguoi-dung/{uid}", json={"khoa": True}).status_code == 200
    assert an.get("/api/toi").status_code == 401
    assert an.post("/api/dang-nhap", json={"tenDangNhap": "an", "matKhau": "tamthoi123"}).status_code == 403


def test_khong_tu_bo_het_quan_tri(client):
    me = client.get("/api/toi").json()
    assert client.patch(f"/api/nguoi-dung/{me['id']}", json={"vaiTro": "xem"}).status_code == 400
    assert client.patch(f"/api/nguoi-dung/{me['id']}", json={"khoa": True}).status_code == 400


def test_dang_xuat(client):
    assert client.post("/api/dang-xuat").status_code == 200
    assert client.get("/api/toi").status_code == 401
