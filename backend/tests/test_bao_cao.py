"""Giai đoạn 3: trạng thái hạn, cài đặt, xuất Excel."""
from datetime import date
from io import BytesIO

from openpyxl import load_workbook

from app.cai_dat import trang_thai
from tests.test_doc_file import GCN_MAU, TEN_GCN, day_len

HOM_NAY = date(2026, 12, 12)


def test_c11_trang_thai_han():
    assert trang_thai(date(2026, 12, 10), HOM_NAY) == ("Quá hạn", -2)
    assert trang_thai(date(2027, 1, 6), HOM_NAY) == ("Gấp", 25)
    assert trang_thai(date(2027, 1, 31), HOM_NAY) == ("Sắp hết hạn", 50)
    assert trang_thai(date(2027, 4, 1), HOM_NAY) == ("Còn hạn", 110)
    assert trang_thai(None, HOM_NAY) == ("Chưa có hạn", None)
    # Mốc ranh giới không chồng lên nhau
    assert trang_thai(date(2026, 12, 12), HOM_NAY)[0] == "Gấp"
    assert trang_thai(date(2027, 1, 11), HOM_NAY)[0] == "Gấp"  # 30 ngày
    assert trang_thai(date(2027, 1, 12), HOM_NAY)[0] == "Sắp hết hạn"  # 31 ngày
    assert trang_thai(date(2027, 2, 10), HOM_NAY)[0] == "Sắp hết hạn"  # 60 ngày
    assert trang_thai(date(2027, 2, 11), HOM_NAY)[0] == "Còn hạn"
    # Mốc lấy theo cài đặt
    assert trang_thai(date(2027, 1, 31), HOM_NAY, sap_het=90, gap=50)[0] == "Gấp"


def test_cai_dat_mac_dinh_luu_va_bao_sai(client):
    cd = client.get("/api/cai-dat").json()
    assert (cd["sapHet"], cd["gap"], cd["chuKy"], cd["nguongPct"], cd["nguongPhut"]) == (60, 30, {"Công tơ": 3, "TU": 5, "TI": 5}, 0.1, 1.0)
    r = client.put("/api/cai-dat", json={"sapHet": 90, "gap": 45, "nguongPct": "0,05"})
    assert r.status_code == 200
    cd = client.get("/api/cai-dat").json()
    assert (cd["sapHet"], cd["gap"], cd["nguongPct"]) == (90, 45, 0.05)
    r = client.put("/api/cai-dat", json={"sapHet": 30, "gap": 30})
    assert r.status_code == 400 and "Gấp phải nhỏ hơn" in r.json()["detail"]
    r = client.put("/api/cai-dat", json={"chuKy": {"Công tơ": "ba", "TU": 5, "TI": 5}})
    assert r.status_code == 400 and "Chu kỳ Công tơ" in r.json()["detail"]
    assert client.get("/api/cai-dat").json()["sapHet"] == 90


def test_doi_chu_ky_tinh_lai_ke_hoach(so):
    day_len(GCN_MAU, TEN_GCN)
    tu = next(p for p in so.get("/api/tai-len?dot=t").json()["phieu"] if p["trang"] == "6–7")
    so.post(f"/api/phieu/{tu['id']}/cap-nhat")
    assert so.get("/api/vi-tri/TU-3-TUC212-A").json()["keHoach"] == "30/04/2034"
    r = so.put("/api/cai-dat", json={"chuKy": {"Công tơ": 3, "TU": 4, "TI": 5}}).json()
    assert r["soKeHoachDoi"] == 1
    v = so.get("/api/vi-tri/TU-3-TUC212-A").json()
    assert v["keHoach"] == "30/04/2033" and v["han"] == "30/04/2029"
    # Vị trí chưa có GCN giữ nguyên kế hoạch theo bảng
    assert so.get("/api/vi-tri/TU-3-TUC212-B").json()["keHoach"] != "30/04/2033"


def _mo(r):
    assert r.status_code == 200 and r.headers["content-type"].startswith("application/vnd.openxmlformats")
    return load_workbook(BytesIO(r.content))


def _dong(ws):
    return [[c.value for c in row] for row in ws.iter_rows()]


def test_c13_bao_cao_dung_mau(so):
    wb = _mo(so.get("/api/xuat/bao-cao?ngay=12/12/2026"))
    assert wb.sheetnames == ["Công tơ", "TU", "TI"]
    ct = _dong(wb["Công tơ"])
    dau = next(r for r in ct if r[0] == "STT")
    assert dau == ["STT", "Vị trí lắp đặt", "Tên thiết bị", "Tính chất", "Loại Công tơ", "Kiểu Công tơ", "Số chế tạo", "Hệ số nhân",
                   "CT ratio", "PT ratio", "Cấp chính xác", "Ngày kiểm định định kỳ gần nhất", "Số tem kiểm định", "Thời hạn kiểm định",
                   "Kế hoạch thực hiện kiểm định/thay thế", "Ngày hiện tại", "Số ngày hết hạn kiểm định", "Phê duyệt mẫu", "Số QĐ phê duyệt mẫu"]
    muc = [r[:2] for r in ct if r[0] in ("I", "II")]
    assert muc == [["I", "NMTĐ Đồng Nai 3"], ["II", "NMTĐ Đồng Nai 4"]]
    i_ii = [i for i, r in enumerate(ct) if r[0] in ("I", "II")]
    dong_231m_dn3 = next(r for r in ct[i_ii[0]:i_ii[1]] if r[2] == "231M")
    assert dong_231m_dn3[0] == 1 and dong_231m_dn3[16] == 110
    assert dong_231m_dn3[15].date() == HOM_NAY and dong_231m_dn3[14].date() == date(2027, 4, 1)
    assert dong_231m_dn3[12] == "VN/N14-A73231" and dong_231m_dn3[18].startswith("1811/QĐ-TĐC")
    # Đủ 116 vị trí: 20 công tơ, 36 TU, 60 TI
    so_dong = lambda ws: sum(1 for r in _dong(ws) if isinstance(r[0], int))  # noqa: E731
    assert (so_dong(wb["Công tơ"]), so_dong(wb["TU"]), so_dong(wb["TI"])) == (20, 36, 60)
    tu_dau = next(r for r in _dong(wb["TU"]) if r[0] == "STT")
    assert tu_dau[1:5] == ["Vị trí lắp đặt", "Tên thiết bị", "Pha", "Tính chất"] and tu_dau[-1] == "Kế hoạch thực hiện phê duyệt mẫu"


def test_xuat_theo_bo_loc(so):
    r = so.post("/api/xuat/theo-loc", json={"ids": ["ct-3-231M", "TU-3-TUC212-A"], "ngay": "12/12/2026"})
    wb = _mo(r)
    ct = [r for r in _dong(wb["Công tơ"]) if isinstance(r[0], int)]
    tu = [r for r in _dong(wb["TU"]) if isinstance(r[0], int)]
    assert len(ct) == 1 and len(tu) == 1 and not [r for r in _dong(wb["TI"]) if isinstance(r[0], int)]
    dau = next(r for r in _dong(wb["Công tơ"]) if r[0] == "STT")
    assert dau[-4:] == ["Hạn kiểm định", "Nguồn của hạn", "Trạng thái", "Kết quả kiểm định gần nhất"]
    assert ct[0][-2] == "Còn hạn" and ct[0][-1] == "Chưa có giấy"
    # Chỉ có mục II khi lọc không có Đồng Nai 4
    assert [r[0] for r in _dong(wb["Công tơ"]) if r[0] in ("I", "II")] == ["I"]
    assert so.post("/api/xuat/theo-loc", json={"ids": []}).status_code == 400
