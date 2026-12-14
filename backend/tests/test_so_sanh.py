"""Giai đoạn 4: so sánh sai số qua các năm."""
import copy
import json

from tests.test_doc_file import FIX, GCN_MAU, TEN_GCN, day_len

BB_2026 = json.loads((FIX / "bb_2026_231m_dn4.json").read_text(encoding="utf-8"))["giay"]
CT = "ct-4-231M"


def _ss(client, vt, **q):
    r = client.get(f"/api/vi-tri/{vt}/so-sanh", params=q)
    assert r.status_code == 200
    return r.json()


def _dong(kq, nhan):
    return next(d for d in kq["dong"] if d["nhan"] == nhan)


def test_c9_bien_ban_2026_tu_vao_so(so):
    day_len(BB_2026, "231M.pdf")
    v = so.get(f"/api/vi-tri/{CT}").json()
    moi = v["lichSu"][0]
    assert moi["nguon"] == "Biên bản" and moi["ngayThucHien"] == "03/04/2026" and len(moi["saiSoCongTo"]) == 33


def test_c12_so_sanh_2024_2026(so):
    day_len(GCN_MAU, TEN_GCN)  # GCN 2024 tự vào lịch sử (R9)
    day_len(BB_2026, "231M.pdf")  # biên bản 2026 thay lần theo bảng theo dõi
    kq = _ss(so, CT, dl="wh1")
    assert kq["du"] and [l["nhan"] for l in kq["lan"]] == ["2024", "2026"]
    d = _dong(kq, "ABC · 100% In · cos 1")
    assert d["giaTri"] == [-0.03, -0.02] and d["chenh"] == 0.01 and not d["vuot"]
    assert (kq["soVuot"], kq["soCoChenh"]) == (4, 29)
    assert kq["lonNhat"]["nhan"] == "B · 100% In · cos 1" and kq["lonNhat"]["chenh"] == 0.18
    assert _dong(kq, "B · 100% In · cos 1")["vuot"]
    # Ô tóm tắt Giao Wh: lớn nhất 0,180 (2024) và 0,130 (2026)
    assert [t["max"] for t in kq["tomTat"]] == [0.18, 0.13]
    # 0.5L và 0,5L là một điểm
    assert _dong(kq, "ABC · 100% In · cos 0,5L")["chenh"] == 0.02


def test_ngưỡng_lay_theo_cai_dat(so):
    day_len(GCN_MAU, TEN_GCN)
    day_len(BB_2026, "231M.pdf")
    so.put("/api/cai-dat", json={"nguongPct": "0,05"})
    assert _ss(so, CT, dl="wh1")["soVuot"] > 4


def test_chua_du_hai_lan(so):
    kq = _ss(so, "TI-3-TI 271-A")
    assert kq["du"] is False


def _giay_ti(ngay: str, dl: tuple[str, str], f: list[str], tem: str) -> dict:
    """Dữ liệu thử: biên bản TI 271 pha A Đồng Nai 3 (2101036), cuộn 1S1–1S2, 2 mức dung lượng."""
    rows = []
    for d in dl:
        for muc, x in zip(["5%", "20%", "100%", "120%"], f):
            rows.append({"cuon": "1S1–1S2 (0,2)" if "%" in d else "1S1-1S2 (0.2)", "dung_luong": d, "muc": muc, "f": x, "delta": "+1,0"})
    g = copy.deepcopy(GCN_MAU[1])
    g.update(loai_giay="Biên bản kiểm định", so_gcn=None, so_gcn_trang_kq=None, hieu_luc_den=None, ngay_cap=None,
             so_che_tao="2101036", so_san_xuat_trang_kq=None, noi_su_dung="TI 271 – Pha A – Nhà máy Thủy Điện Đồng Nai 3",
             ngay_thuc_hien=ngay, so_tem=tem, sai_so_tu_ti=rows)
    return g


def test_c15_nhieu_lan_va_quy_dung_luong(so):
    day_len([_giay_ti("01/04/2026", ("30 VA", "7,5 VA"), ["-0,090", "-0,080", "-0,081", "-0,070"], "VN/N508 – A1")], "2026.pdf")
    day_len([_giay_ti("10/05/2021", ("100%", "25%"), ["-0,050", "-0,060", "-0,060", "-0,050"], "21K 1")], "2021.pdf")
    day_len([_giay_ti("12/04/2024", ("100%", "25%"), ["-0,070", "-0,070", "-0,067", "-0,060"], "C 1")], "2024.pdf")
    vt = "TI-3-TI 271-A"
    kq = _ss(so, vt)
    assert [l["nhan"] for l in kq["lan"]] == ["2021", "2024", "2026"]
    assert len(kq["cuon"]) == 1  # "1S1–1S2 (0,2)" và "1S1-1S2 (0.2)" là một cuộn
    ids = ",".join(str(l["id"]) for l in kq["lan"])
    kq = _ss(so, vt, chon=ids, dl="f")
    assert kq["chon"] == [0, 1, 2] and len(kq["tomTat"]) == 3
    d = _dong(kq, "100% dung lượng · 100% In")  # 100% (2021) và 30 VA (2026) cùng một dòng
    assert d["giaTri"] == [-0.06, -0.067, -0.081] and d["chenh"] == -0.021  # 2026 trừ 2021
    assert _dong(kq, "25% dung lượng · 5% In")["giaTri"] == [-0.05, -0.07, -0.09]
    assert len(kq["dong"]) == 8
