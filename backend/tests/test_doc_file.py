"""Giai đoạn 2: đẩy file, AI đọc (dùng câu trả lời lưu sẵn), tự cập nhật, chờ xem, nhật ký, hoàn tác."""
import copy
import json
from datetime import datetime
from pathlib import Path

import pytest

from app.database import SessionLocal
from app.doc_giay import LoiDoc, doc_ket_qua
from app.hang_doi import xu_ly_file
from app.models import FileTaiLen

FIX = Path(__file__).parent / "fixtures"
GCN_MAU = json.loads((FIX / "gcn_2024.json").read_text(encoding="utf-8"))["giay"]
TEN_GCN = "Giay chung nhan kiem dinh cong to TU TI nam 2024.pdf"


def day_len(ds: list[dict] | Exception, ten: str = "thu.pdf") -> int:
    """Giống như người dùng đẩy một file lên và AI trả về `ds`. Trả về mã file."""
    def doc(_path):
        if isinstance(ds, Exception):
            raise ds
        return copy.deepcopy(ds), 7
    with SessionLocal() as db:
        f = FileTaiLen(dot="t", ten=ten, duong_dan="khong-co.pdf", luc=datetime.now(), trang_thai="Chờ đọc")
        db.add(f)
        db.commit()
        xu_ly_file(db, f, doc)
        return f.id


def phieu_cua(client, file_id: int) -> list[dict]:
    r = client.get("/api/tai-len?dot=t").json()
    return [p for p in r["phieu"] if p["fileId"] == file_id]


def giay(**k) -> dict:
    g = copy.deepcopy(GCN_MAU[2])  # giấy TU làm khung
    g.update(k)
    return g


def o(p: dict, ma: str) -> list[dict]:
    return [c for c in p["canhBao"] if c["ma"] == ma]


def doi(p: dict) -> dict:
    return {t["muc"]: (t["cu"], t["moi"]) for t in p["thayDoi"]}


# ---------- Khung câu trả lời AI ----------
def test_cau_tra_loi_ai_dung_khung():
    ds = doc_ket_qua(json.dumps({"giay": GCN_MAU}, ensure_ascii=False))
    assert len(ds) == 3 and len(ds[0]["sai_so_cong_to"]) == 33


def test_cau_tra_loi_ai_sai_khung():
    with pytest.raises(LoiDoc):
        doc_ket_qua('{"giay": [{"loai_giay": "GCN đầy đủ"}]}')


# ---------- C2 – C5, C9: GCN mẫu 7 trang ----------
def test_c2_ba_phieu_ghep_dung_vi_tri(so):
    fid = day_len(GCN_MAU, TEN_GCN)
    ds = {p["trang"]: p for p in phieu_cua(so, fid)}
    assert set(ds) == {"1–3", "4–5", "6–7"}
    assert (ds["1–3"]["viTriId"], ds["1–3"]["trangThai"]) == ("ct-4-231M", "Tự cập nhật")
    assert (ds["4–5"]["viTriId"], ds["4–5"]["trangThai"]) == ("TI-3-TI 271-C", "Chờ xem")
    assert (ds["6–7"]["viTriId"], ds["6–7"]["trangThai"]) == ("TU-3-TUC212-A", "Chờ xem")
    assert "theo số chế tạo" in ds["6–7"]["cachTim"]
    cho = so.get("/api/tai-len").json()["choXem"]
    assert len(cho) == 2
    # Không phiếu nào bị R2 – R7 hoặc R11
    for p in ds.values():
        assert not [c for c in p["canhBao"] if c["ma"] not in ("lech_voi_so",)]


def test_r9_giay_cu_hon_tu_vao_lich_su(so):
    day_len(GCN_MAU, TEN_GCN)
    ct = so.get("/api/vi-tri/ct-4-231M").json()
    assert ct["han"] == "03/04/2027" and ct["hanNguon"] == "theo bảng theo dõi"
    assert [l["nguon"] for l in ct["lichSu"]] == ["Bảng theo dõi", "GCN"]
    assert ct["lichSu"][1]["ngayCap"] == "07/05/2024"


def test_c9_cong_to_hang_muc_va_sai_so(so):
    day_len(GCN_MAU, TEN_GCN)
    lan = so.get("/api/vi-tri/ct-4-231M").json()["lichSu"][1]
    assert len(lan["hangMuc"]) == 10 and all(h["kq"] == "Đạt" for h in lan["hangMuc"])
    assert len(lan["saiSoCongTo"]) == 33
    d2 = lan["saiSoCongTo"][1]
    assert (d2["pha"], d2["tai"], d2["pf"], d2["wh1"], d2["varh1"]) == ("ABC", "100", "1", "-0,030", "-0,100")
    assert lan["fileId"] and lan["trang"] == "1–3"


def test_c3_phieu_tu_nghi_dao_ngay(so):
    fid = day_len(GCN_MAU, TEN_GCN)
    p = next(p for p in phieu_cua(so, fid) if p["trang"] == "6–7")
    c = o(p, "lech_voi_so")
    assert c and c[0]["o"] == "Ngày thực hiện"
    assert "Giấy ghi 12/04/2024, sổ ghi 04/12/2024 – nghi đảo ngày/tháng" in c[0]["ly_do"]
    d = doi(p)
    assert d["Ngày kiểm định"] == ("04/12/2024", "12/04/2024")
    assert d["Hạn"] == ("04/12/2029 (theo bảng theo dõi)", "30/04/2029 (theo GCN 240500286/TNĐMN-ĐL)")
    assert d["Kế hoạch"] == ("04/12/2029", "30/04/2034")
    # xem trước không làm thay đổi sổ
    assert so.get("/api/vi-tri/TU-3-TUC212-A").json()["han"] == "04/12/2029"


def test_c4_c5_cap_nhat_roi_hoan_tac(so):
    fid = day_len(GCN_MAU, TEN_GCN)
    p = next(p for p in phieu_cua(so, fid) if p["trang"] == "6–7")
    so_nk = len(so.get("/api/nhat-ky").json())
    r = so.post(f"/api/phieu/{p['id']}/cap-nhat")
    assert r.status_code == 200 and r.json()["trangThai"] == "Đã cập nhật"
    tu = so.get("/api/vi-tri/TU-3-TUC212-A").json()
    assert (tu["han"], tu["hanNguon"], tu["keHoach"]) == ("30/04/2029", "theo GCN 240500286/TNĐMN-ĐL", "30/04/2034")
    lan = tu["lichSu"][0]
    assert lan["ngayThucHien"] == "12/04/2024" and len(lan["hangMuc"]) == 3
    assert {r["cuon"] for r in lan["saiSoTuTi"]} == {"1a–1n (0,2)", "2a–2n (0,2)"}
    assert len(tu["lichSu"]) == 1  # lần của bảng theo dõi được thay bằng GCN
    nk = so.get("/api/nhat-ky").json()
    assert len(nk) == so_nk + 1 and nk[0]["cach"] == "Bạn duyệt" and nk[0]["viTriId"] == "TU-3-TUC212-A"
    # C5
    r = so.post(f"/api/nhat-ky/{nk[0]['id']}/hoan-tac")
    assert r.status_code == 200 and r.json()["daHoanTac"]
    tu = so.get("/api/vi-tri/TU-3-TUC212-A").json()
    assert (tu["han"], tu["hanNguon"], tu["keHoach"]) == ("04/12/2029", "theo bảng theo dõi", "04/12/2029")
    assert [l["nguon"] for l in tu["lichSu"]] == ["Bảng theo dõi"] and tu["lichSu"][0]["ngayThucHien"] == "04/12/2024"
    assert so.post(f"/api/nhat-ky/{nk[0]['id']}/hoan-tac").status_code == 400


def test_hoan_tac_tu_dong(so):
    day_len(GCN_MAU, TEN_GCN)
    nk = so.get("/api/nhat-ky").json()
    assert nk[0]["cach"] == "Tự động" and nk[0]["viTriId"] == "ct-4-231M"
    assert so.post(f"/api/nhat-ky/{nk[0]['id']}/hoan-tac").status_code == 200
    assert len(so.get("/api/vi-tri/ct-4-231M").json()["lichSu"]) == 1


def test_phai_hoan_tac_lan_sau_truoc(so):
    day_len([giay(so_che_tao="13004528", noi_su_dung=None, ngay_thuc_hien="20/11/2026", ngay_cap="01/12/2026",
                  hieu_luc_den="30/11/2031", so_gcn="261100001/TNĐMN-ĐL", so_gcn_trang_kq="261100001/TNĐMN-ĐL", so_san_xuat_trang_kq=None)])
    day_len([giay(so_che_tao="13004528", noi_su_dung=None, ngay_thuc_hien="10/12/2026", ngay_cap="12/12/2026",
                  hieu_luc_den="30/12/2031", so_gcn="261200002/TNĐMN-ĐL", so_gcn_trang_kq="261200002/TNĐMN-ĐL", so_san_xuat_trang_kq=None)])
    nk = [n for n in so.get("/api/nhat-ky").json() if n["viTriId"] == "TU-3-TUC212-B"]
    assert len(nk) == 2
    r = so.post(f"/api/nhat-ky/{nk[1]['id']}/hoan-tac")
    assert r.status_code == 400 and "hoàn tác lần đó trước" in r.json()["detail"]
    assert so.post(f"/api/nhat-ky/{nk[0]['id']}/hoan-tac").status_code == 200
    assert so.post(f"/api/nhat-ky/{nk[1]['id']}/hoan-tac").status_code == 200
    assert so.get("/api/vi-tri/TU-3-TUC212-B").json()["han"] == "04/12/2029"


# ---------- C6: giấy sạch tự cập nhật ----------
def test_c6_giay_sach_tu_cap_nhat(so):
    fid = day_len([giay(so_che_tao="13004528", so_san_xuat_trang_kq="13004528", noi_su_dung="TU C212 – Pha B – Nhà máy Thủy Điện Đồng Nai 3",
                        ngay_thuc_hien="20/11/2026", ngay_cap="01/12/2026", hieu_luc_den="30/11/2031",
                        so_gcn="261100001/TNĐMN-ĐL", so_gcn_trang_kq="261100001/TNĐMN-ĐL", so_tem="26K 01234")])
    p = phieu_cua(so, fid)[0]
    assert p["trangThai"] == "Tự cập nhật" and not p["canhBao"]
    assert doi(p)["Hạn"] == ("04/12/2029 (theo bảng theo dõi)", "30/11/2031 (theo GCN 261100001/TNĐMN-ĐL)")
    tu = so.get("/api/vi-tri/TU-3-TUC212-B").json()
    assert tu["han"] == "30/11/2031" and tu["lichSu"][0]["soTem"] == "26K 01234" and len(tu["lichSu"]) == 2
    assert so.get("/api/tai-len").json()["choXem"] == []


# ---------- C7, R14: thay thế thiết bị ----------
def test_c7_thay_the_thiet_bi(so):
    fid = day_len([giay(loai_thiet_bi="TI", so_che_tao="2600001", so_san_xuat_trang_kq="2600001", kieu="IOSK 245",
                        noi_su_dung="TI 271 – Pha C – Nhà máy Thủy Điện Đồng Nai 3", ngay_thuc_hien="01/12/2026",
                        ngay_cap="05/12/2026", hieu_luc_den="30/11/2031", so_gcn="261200009/TNĐMN-ĐL", so_gcn_trang_kq="261200009/TNĐMN-ĐL",
                        sai_so_tu_ti=[], hang_muc=[])])
    p = phieu_cua(so, fid)[0]
    assert p["trangThai"] == "Chờ xem" and p["viTriId"] == "TI-3-TI 271-C"
    assert "Thay thế: 1901825 → 2600001" in o(p, "thay_the")[0]["ly_do"]
    assert so.post(f"/api/phieu/{p['id']}/cap-nhat").status_code == 200
    ti = so.get("/api/vi-tri/TI-3-TI 271-C").json()
    assert ti["soCheTao"] == "2600001" and ti["han"] == "30/11/2031"
    assert ti["thayThe"][0]["soCheTao"] == "1901825" and ti["thayThe"][0]["den"] == "01/12/2026"
    assert ti["thayThe"][0]["lichSu"][0]["nguon"] == "Bảng theo dõi"
    assert [l["soCheTao"] for l in ti["lichSu"]] == ["2600001"]
    assert ti["canXem"] and "PDM" in ti["canXem"]  # R14
    ds = so.get("/api/vi-tri").json()
    assert sum(1 for d in ds if d["nhaMay"] == "Đồng Nai 3" and d["loai"] == "TI") == 30
    so.patch("/api/vi-tri/TI-3-TI 271-C", json={"pdm": "30/12/2031"})
    assert "canXem" not in so.get("/api/vi-tri/TI-3-TI 271-C").json() or so.get("/api/vi-tri/TI-3-TI 271-C").json()["canXem"] is None


def test_r11_giay_cua_thiet_bi_da_thao(so):
    fid = day_len([giay(loai_thiet_bi="Công tơ", so_che_tao="13130609", so_san_xuat_trang_kq=None, loai_giay="Biên bản kiểm định",
                        so_gcn=None, so_gcn_trang_kq=None, hieu_luc_den=None, ngay_cap=None, kieu="PB3KAAGHT-5",
                        noi_su_dung="NMTĐ Đồng Nai 3 – Máy phát H1", ngay_thuc_hien="01/04/2026", ket_luan="Không đạt",
                        ket_luan_nguyen_van="Không đạt cấp chính xác 0.5Wh", sai_so_tu_ti=[], hang_muc=[])])
    p = phieu_cua(so, fid)[0]
    assert p["trangThai"] == "Chờ xem" and p["viTriId"] == "ct-3-H1"
    assert "thiết bị đã tháo" in o(p, "thay_the")[0]["ly_do"] and o(p, "khong_dat")
    assert so.post(f"/api/phieu/{p['id']}/cap-nhat").status_code == 200
    h1 = so.get("/api/vi-tri/ct-3-H1").json()
    assert h1["soCheTao"] == "23000126"
    assert h1["thayThe"][0]["soCheTao"] == "13130609" and h1["thayThe"][0]["ketLuan"] == "Không đạt cấp chính xác 0.5Wh"
    assert h1["thayThe"][0]["lichSu"][0]["ketLuan"] == "Không đạt"


# ---------- C8: chỉ trang kết quả ----------
def test_c8_chi_trang_ket_qua(so):
    ti = copy.deepcopy(GCN_MAU[1])
    kq = {**copy.deepcopy(ti), "loai_giay": "Chỉ trang kết quả", "trang_dau": 1, "trang_cuoi": 1, "so_gcn": None, "so_che_tao": None,
          "ngay_cap": None, "hieu_luc_den": None}
    ti.update(trang_cuoi=4, hang_muc=[], sai_so_tu_ti=[], so_gcn_trang_kq=None, so_san_xuat_trang_kq=None)
    p = phieu_cua(so, day_len([ti]))[0]
    assert so.post(f"/api/phieu/{p['id']}/cap-nhat").status_code == 200
    assert not so.get("/api/vi-tri/TI-3-TI 271-C").json()["lichSu"][0].get("hangMuc")
    p = phieu_cua(so, day_len([kq], "trang 5.pdf"))[0]
    assert p["cachTim"].endswith("(theo số GCN 240500285/TNĐMN-ĐL)") and p["trangThai"] == "Tự cập nhật"
    lan = so.get("/api/vi-tri/TI-3-TI 271-C").json()["lichSu"][0]
    assert lan["soGcn"] == "240500285/TNĐMN-ĐL" and len(lan["hangMuc"]) == 3 and len(lan["saiSoTuTi"]) == 8


# ---------- C10: giấy mới không ghi đè mục nhập tay ----------
def test_c10_giay_moi_khong_ghi_de_pdm(so):
    so.patch("/api/vi-tri/ct-3-H1", json={"pdm": "30/09/2028"})
    g = copy.deepcopy(GCN_MAU[0])
    g.update(so_che_tao="23000126", so_san_xuat_trang_kq="23000126", noi_su_dung=None, ngay_cap="05/12/2026", ngay_thuc_hien="01/12/2026",
             hieu_luc_den="30/11/2029", so_gcn="261200003/TNĐMN-ĐK", so_gcn_trang_kq="261200003/TNĐMN-ĐK")
    p = phieu_cua(so, day_len([g]))[0]
    assert p["trangThai"] == "Tự cập nhật"
    h1 = so.get("/api/vi-tri/ct-3-H1").json()
    assert h1["pdm"] == "30/09/2028" and h1["heSoNhan"] == "1" and h1["han"] == "30/11/2029" and h1["keHoach"] == "30/11/2032"


# ---------- Các quy tắc khác ----------
def test_r1_thieu_bat_buoc_va_sua_phieu(so):
    p = phieu_cua(so, day_len([giay(so_che_tao=None, so_san_xuat_trang_kq=None, ket_luan=None, noi_su_dung=None)]))[0]
    assert p["trangThai"] == "Chờ xem"
    assert {c["o"] for c in o(p, "thieu_bat_buoc")} >= {"Số chế tạo", "Kết luận", "Nơi sử dụng"}
    r = so.post(f"/api/phieu/{p['id']}/cap-nhat")
    assert r.status_code == 400 and "còn thiếu" in r.json()["detail"]
    r = so.patch(f"/api/phieu/{p['id']}", json={"duLieu": {"so_che_tao": "13004529", "ket_luan": "Đạt",
                                                         "ngay_thuc_hien": "20/11/2026", "ngay_cap": "01/12/2026", "hieu_luc_den": "30/11/2031"}})
    assert r.status_code == 200 and not o(r.json(), "thieu_bat_buoc") and r.json()["viTriId"] == "TU-3-TUC212-C"
    assert so.post(f"/api/phieu/{p['id']}/cap-nhat").status_code == 200


def test_r2_r3_r4_r5(so):
    p = phieu_cua(so, day_len([giay(so_gcn_trang_kq="240500999/TNĐMN-ĐL", so_san_xuat_trang_kq="13004599", ngay_cap="01/05/2024",
                                    hieu_luc_den="01/05/2024", ngay_thuc_hien="02/05/2024",
                                    o_khong_chac=[{"o": "so_tem", "ly_do": "dấu đỏ đè lên chữ"}])]))[0]
    ma = {c["ma"] for c in p["canhBao"]}
    assert {"lech_so_gcn", "lech_so_che_tao", "ngay_sai", "ai_khong_chac"} <= ma


def test_r6_so_gcn_da_co_ghi_de(so):
    fid = day_len(GCN_MAU, TEN_GCN)
    p = next(p for p in phieu_cua(so, fid) if p["trang"] == "6–7")
    so.post(f"/api/phieu/{p['id']}/cap-nhat")
    g = copy.deepcopy(GCN_MAU[2])
    g["so_tem"] = "C 45099"
    g["sai_so_tu_ti"][0]["f"] = "-0,027"
    p2 = phieu_cua(so, day_len([g]))[0]
    assert p2["trangThai"] == "Chờ xem" and o(p2, "trung_gcn")
    assert so.post(f"/api/phieu/{p2['id']}/cap-nhat").status_code == 200
    tu = so.get("/api/vi-tri/TU-3-TUC212-A").json()
    assert len(tu["lichSu"]) == 1 and tu["lichSu"][0]["soTem"] == "C 45099"


def test_r7_khong_dat(so):
    p = phieu_cua(so, day_len([giay(so_che_tao="13004528", noi_su_dung=None, ngay_thuc_hien="20/11/2026", ngay_cap="01/12/2026",
                                    hieu_luc_den="30/11/2031", so_gcn="261100001/TNĐMN-ĐL", so_gcn_trang_kq=None, so_san_xuat_trang_kq=None,
                                    hang_muc=[{"ten": "Kiểm tra cực tính", "ket_qua": "Không đạt"}])]))[0]
    assert p["trangThai"] == "Chờ xem" and "Kiểm tra cực tính" in o(p, "khong_dat")[0]["ly_do"]


def test_r12_trung_noi_dung(so):
    day_len(GCN_MAU, TEN_GCN)
    fid = day_len(GCN_MAU, "ban sao.pdf")
    ds = {p["trang"]: p for p in phieu_cua(so, fid)}
    assert ds["1–3"]["trangThai"] == "Trùng" and "trùng với lần 07/05/2024" in ds["1–3"]["ghiChu"]
    assert ds["6–7"]["trangThai"] == "Trùng" and "phiếu đang chờ xem" in ds["6–7"]["ghiChu"]
    assert len(so.get("/api/tai-len").json()["choXem"]) == 2


def test_r13_thieu_dau(so):
    g = giay(so_che_tao="13004528", noi_su_dung=None, ngay_thuc_hien="20/11/2026", ngay_cap="01/12/2026",
             hieu_luc_den="30/11/2031", so_gcn="261100001/TNĐMN-ĐL", so_gcn_trang_kq=None, so_san_xuat_trang_kq=None)
    g["sai_so_tu_ti"][1]["f"] = "0,024"
    p = phieu_cua(so, day_len([g]))[0]
    c = o(p, "thieu_dau")
    assert p["trangThai"] == "Chờ xem" and len(c) == 1 and '"0,024"' in c[0]["ly_do"] and "1a–1n" in c[0]["o"]


def test_giay_khac_chi_luu_kem(so):
    p = phieu_cua(so, day_len([giay(loai_giay="Khác", mo_ta="Biên bản nghiệm thu công tơ mới")]))[0]
    assert p["trangThai"] == "Lưu kèm" and "chỉ lưu kèm" in p["ghiChu"]


def test_bo_qua(so):
    fid = day_len(GCN_MAU, TEN_GCN)
    p = next(p for p in phieu_cua(so, fid) if p["trang"] == "4–5")
    assert so.post(f"/api/phieu/{p['id']}/bo-qua").json()["trangThai"] == "Bỏ qua"
    assert so.get("/api/vi-tri/TI-3-TI 271-C").json()["han"] == "04/12/2029"
    assert so.post(f"/api/phieu/{p['id']}/cap-nhat").status_code == 400


def test_loi_ai_bao_ro_va_doc_lai(so):
    fid = day_len(LoiDoc("Tài khoản AI đã hết tiền. Nạp thêm rồi bấm Đọc lại."))
    f = so.get("/api/tai-len?dot=t").json()["files"][0]
    assert f["trangThai"] == "Lỗi" and "hết tiền" in f["loi"]
    assert so.get("/api/vi-tri/ct-3-H1").json()["soCheTao"] == "23000126"  # không mất dữ liệu


def test_tai_len_luu_file(so, tmp_path):
    r = so.post("/api/tai-len", files=[("files", ("a.pdf", b"%PDF-1.4", "application/pdf")),
                                       ("files", ("Thumbs.db", b"x", "application/octet-stream")),
                                       ("files", ("ghi chu.txt", b"x", "text/plain"))],
                data={"duong_dan": ["2026/ĐN3/a.pdf", "2026/ĐN3/Thumbs.db", "2026/ghi chu.txt"]})
    assert r.status_code == 200
    ds = so.get(f"/api/tai-len?dot={r.json()['dot']}").json()["files"]
    assert [(f["ten"], f["trangThai"]) for f in ds] == [("2026/ĐN3/a.pdf", "Chờ đọc"), ("2026/ghi chu.txt", "Không đọc")]
    assert so.get(f"/api/file/{ds[0]['id']}").content == b"%PDF-1.4"


def test_file_dai_doc_nhieu_luot(monkeypatch, tmp_path):
    """File dài chia lượt; giấy bắt đầu trong phần đọc nốt không bị lấy hai lần."""
    import pymupdf
    from app import doc_giay
    p = tmp_path / "dai.pdf"
    d = pymupdf.open()
    for _ in range(70):
        d.new_page()
    d.save(p)
    assert doc_giay.cac_luot(70) == [(1, 30, 38), (31, 60, 68), (61, 70, 70)]
    monkeypatch.setenv("ANTHROPIC_API_KEY", "thu")
    goi = []

    def gia(khoi, loi_dan):
        goi.append(loi_dan)
        dau = int(khoi[0]["text"].split()[2])
        # AI trả cả giấy bắt đầu ở trang đọc nốt; ứng dụng phải bỏ
        return [{"trang_dau": dau}, {"trang_dau": dau + 29}, {"trang_dau": dau + 31}]
    monkeypatch.setattr(doc_giay, "_goi_ai", gia)
    giay, so = doc_giay.doc_file(p)
    assert so == 70 and len(goi) == 3
    assert [g["trang_dau"] for g in giay] == [1, 30, 31, 60, 61]


def test_phieu_co_ket_qua_doc_duoc_va_ma_hoan_tac(so):
    fid = day_len(GCN_MAU, TEN_GCN)
    ds = {p["trang"]: p for p in phieu_cua(so, fid)}
    ct = ds["1–3"]
    assert ct["loai"] == "Công tơ" and len(ct["lan"]["saiSoCongTo"]) == 33 and len(ct["lan"]["hangMuc"]) == 10
    assert ct["lan"]["fileId"] == fid and ct["nhatKyId"]
    assert ds["6–7"]["nhatKyId"] is None and ds["6–7"]["lan"]["saiSoTuTi"]
    nk = so.get("/api/nhat-ky").json()
    assert nk[0]["tieuDe"] == ct["tieuDe"] and nk[0]["trang"] == "1–3" and "231M" in nk[0]["viTri"]
    assert so.post(f"/api/nhat-ky/{ct['nhatKyId']}/hoan-tac").status_code == 200
    ct2 = {p["trang"]: p for p in phieu_cua(so, fid)}["1–3"]
    assert ct2["trangThai"] == "Đã hoàn tác" and ct2["nhatKyId"] is None


def test_pdf_hong_va_thieu_khoa_bao_ro(monkeypatch, tmp_path):
    import pymupdf
    from app import doc_giay
    hong = tmp_path / "hong.pdf"
    hong.write_bytes(b"%PDF-1.4\n")
    with pytest.raises(LoiDoc, match="bị hỏng"):
        doc_giay.doc_file(hong)
    tot = tmp_path / "tot.pdf"
    d = pymupdf.open()
    d.new_page()
    d.save(tot)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.delenv("ANTHROPIC_AUTH_TOKEN", raising=False)
    with pytest.raises(LoiDoc, match="Chưa có khóa AI"):
        doc_giay.doc_file(tot)


def test_file_goc_tim_lai_khi_doi_may(client, tmp_path, monkeypatch):
    """Đường dẫn cũ kiểu Windows không còn (ví dụ chạy trong Docker): vẫn mở được file trong thư mục file."""
    import pymupdf
    monkeypatch.setenv("THU_MUC_FILE", str(tmp_path))
    (tmp_path / "dot1").mkdir()
    d = pymupdf.open()
    d.new_page()
    d.save(tmp_path / "dot1" / "000_giay.pdf")
    with SessionLocal() as db:
        f = FileTaiLen(dot="dot1", ten="giay.pdf", duong_dan=r"D:\may cu\data\pdfs\dot1\000_giay.pdf", luc=datetime.now(), trang_thai="Xong")
        db.add(f)
        db.commit()
        fid = f.id
    assert client.get(f"/api/file/{fid}").status_code == 200
    assert client.get(f"/api/file/{fid}/trang/1").headers["content-type"] == "image/jpeg"
