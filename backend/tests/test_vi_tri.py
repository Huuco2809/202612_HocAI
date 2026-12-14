from collections import Counter
from datetime import date

from app.bang_theo_doi import doc_ngay
from app.database import SessionLocal
from app.nap_san import nap_san_neu_trong


def test_doc_ngay():
    assert doc_ngay("1/4/2026") == date(2026, 4, 1)
    assert doc_ngay("30/02/2026") is None
    assert doc_ngay("Không") is None
    assert doc_ngay("") is None


def test_c1_so_luong_theo_nha_may(so):
    ds = so.get("/api/vi-tri").json()
    assert len(ds) == 116
    dem = Counter((d["nhaMay"], d["loai"]) for d in ds)
    for nm in ("Đồng Nai 3", "Đồng Nai 4"):
        assert (dem[(nm, "Công tơ")], dem[(nm, "TU")], dem[(nm, "TI")]) == (10, 18, 30)


def test_c1_bo_tuc212(so):
    ds = [d for d in so.get("/api/vi-tri").json() if d["nhaMay"] == "Đồng Nai 3" and d["ten"] == "TUC212"]
    assert [d["pha"] for d in ds] == ["A", "B", "C"]
    assert [d["soCheTao"] for d in ds] == ["13004525", "13004528", "13004529"]
    assert {d["tinhChat"] for d in ds} == {"Chính, Dự phòng 1"}


def test_thong_tin_nap_san(so):
    ct = so.get("/api/vi-tri/ct-3-231M").json()
    assert (ct["soCheTao"], ct["hang"], ct["kieu"], ct["heSoNhan"], ct["ct"], ct["pt"]) == ("20017052", "Elster-A1700", "PB3KAGGHT-5", "1", "300/1A", "220/0.11")
    assert ct["pdm"] == "30/8/2029" and ct["soQdPdm"] == "1811/QĐ-TĐC ngày 22/8/2019"
    assert ct["keHoach"] == "01/04/2027"
    assert ct["lichSu"][0]["nguon"] == "Bảng theo dõi"
    assert ct["lichSu"][0]["ngayThucHien"] == "01/04/2026" and ct["lichSu"][0]["soTem"] == "VN/N14-A73231"
    # Các pha có thể khác nhau trong cùng một bộ
    c = so.get("/api/vi-tri/TI-3-TI 271-C").json()
    a = so.get("/api/vi-tri/TI-3-TI 271-A").json()
    assert c["tySo"] == "600/1/1/1/1 A" and a["tySo"] == "600/1/1/1/1/1 A"
    assert c["lichSu"][0]["ngayThucHien"] == "04/12/2024" and c["lichSu"][0]["soTem"] == "C 45061"
    # Ô trống giữ trống
    tu = so.get("/api/vi-tri/TU-3-TU9T1-A").json()
    assert tu["pdm"] is None and tu["soQdPdm"] is None


def test_nap_san_chi_mot_lan(so):
    with SessionLocal() as db:
        assert nap_san_neu_trong(db) == 0
    assert len(so.get("/api/vi-tri").json()) == 116


def test_c10_sua_tay_pdm(so):
    h1 = so.get("/api/vi-tri/ct-3-H1").json()
    assert h1["pdm"] == "30/9/2018"
    r = so.patch("/api/vi-tri/ct-3-H1", json={"pdm": "30/09/2028", "soQdPdm": "999/QĐ-TĐC ngày 1/9/2028"})
    assert r.status_code == 200
    h1 = so.get("/api/vi-tri/ct-3-H1").json()
    assert h1["pdm"] == "30/09/2028" and h1["soQdPdm"] == "999/QĐ-TĐC ngày 1/9/2028"
    assert h1["heSoNhan"] == "1"  # mục không gửi thì giữ nguyên


def test_sua_tay_xoa_trang_va_chu(so):
    r = so.patch("/api/vi-tri/ct-3-H1", json={"pdm": "Được miễn", "keHoachPdm": "  "})
    assert r.json()["pdm"] == "Được miễn" and r.json()["keHoachPdm"] is None


def test_sua_tay_ngay_sai(so):
    r = so.patch("/api/vi-tri/ct-3-H1", json={"pdm": "31/02/2028"})
    assert r.status_code == 422 and "không phải ngày hợp lệ" in r.json()["detail"]
    assert so.get("/api/vi-tri/ct-3-H1").json()["pdm"] == "30/9/2018"


def test_tu_ti_khong_sua_he_so_nhan(so):
    r = so.patch("/api/vi-tri/TU-3-TUC212-A", json={"heSoNhan": "5", "pdm": "30/05/2029"})
    assert r.json()["heSoNhan"] is None and r.json()["pdm"] == "30/05/2029"


def test_khong_tim_thay(so):
    assert so.get("/api/vi-tri/khong-co").status_code == 404
    assert so.patch("/api/vi-tri/khong-co", json={}).status_code == 404
