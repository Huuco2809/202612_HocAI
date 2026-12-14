"""So sánh sai số qua các lần kiểm định của cùng một thiết bị (F14)."""
import re

from app.doc_giay import gon
from app.models import LanKiemDinh, ViTri
from app.xu_ly import lan_hien_tai, ngay_lan

DL_CT = [("wh1", "Giao – Wh (%)"), ("varh1", "Giao – Varh (%)"), ("wh2", "Nhận – Wh (%)"), ("varh2", "Nhận – Varh (%)")]
DL_TT = [("f", "Sai số tỉ số F (%)"), ("d", "Sai số góc δ (phút)")]


class LoiSoSanh(Exception):
    pass


def so(s) -> float | None:
    """'-0,030', '+3,4', '0.07' -> số; trống hoặc '/' -> None."""
    s = str(s or "").strip().replace(",", ".").replace("+", "").replace("−", "-")
    if not s or s == "/":
        return None
    try:
        return float(s)
    except ValueError:
        return None


def _pf(pf: str) -> str:
    return str(pf or "").strip().replace(".", ",").upper()


def _khoa_ct(r: dict) -> tuple[str, str]:
    """Khóa ghép điểm công tơ: Pha + %In + Cos; dòng Umax/Umin (hoặc ghi điện áp khác 100) ghép riêng."""
    u = str(r.get("u") or "").strip()
    pha, tai, pf = str(r.get("pha") or "").strip(), str(r.get("tai") or "").strip(), _pf(r.get("pf"))
    them = f"U {u}|" if u and u != "100" else ""
    nhan = f"{pha} · {'Imax' if tai.lower() == 'imax' else tai + '% In'} · cos {pf}" + (f" · U {u}" if them else "")
    return f"{them}{gon(pha)}|{gon(tai)}|{gon(pf)}", nhan


def _khoa_cuon(c: str) -> str:
    """'1S1–1S2 (0,2)' và '1S1-1S2 (0.2)' là một cuộn."""
    return gon(re.sub(r"\(.*?\)", "", c or ""))


def _phan_tram(dl: str, cung_cuon: list[str]) -> str:
    """Dung lượng quy về % định mức theo dung lượng lớn nhất của cuộn: 30 VA -> 100%, 7,5 VA -> 25%."""
    dl = str(dl or "").strip()
    if dl.endswith("%"):
        return f"{so(dl[:-1]):g}%" if so(dl[:-1]) is not None else dl
    ds = [x for x in (so(re.sub(r"[^\d.,]", "", v)) for v in cung_cuon) if x]
    x = so(re.sub(r"[^\d.,]", "", dl))
    if not ds or x is None:
        return dl
    return f"{round(x / max(ds) * 100):g}%"


def _muc(m: str) -> str:
    m = str(m or "").strip()
    return f"{so(m.rstrip('%')):g}%" if so(m.rstrip("%")) is not None else m


def _gia_tri(lan: LanKiemDinh, loai: str, dl: str, cuon: str | None) -> dict[str, tuple[str, float | None]]:
    """{khóa điểm: (nhãn, giá trị)} của một lần."""
    ra: dict[str, tuple[str, float | None]] = {}
    if loai == "Công tơ":
        for r in lan.sai_so_cong_to or []:
            k, nhan = _khoa_ct(r)
            ra[k] = (nhan, so(r.get(dl)))
        return ra
    rows = [r for r in lan.sai_so_tu_ti or [] if _khoa_cuon(r.get("cuon")) == cuon]
    dls = [r.get("dungLuong") for r in rows]
    don_vi = "In" if loai == "TI" else "Un"
    for r in rows:
        pt, m = _phan_tram(r.get("dungLuong"), dls), _muc(r.get("muc"))
        ra[f"{pt}|{m}"] = (f"{pt} dung lượng · {m} {don_vi}", so(r.get(dl)))
    return ra


def _nhan_lan(ds: list[LanKiemDinh]) -> list[str]:
    nam = [ngay_lan(k).year if ngay_lan(k) else None for k in ds]
    return [str(n) if nam.count(n) == 1 else ngay_lan(k).strftime("%d/%m/%Y") if ngay_lan(k) else "Không rõ ngày"
            for k, n in zip(ds, nam)]


def so_sanh(v: ViTri, chon: list[int] | None, dl: str | None, cuon: str | None, nguong_pct: float, nguong_phut: float) -> dict:
    ct = v.loai == "Công tơ"
    lan = sorted((k for k in lan_hien_tai(v) if (k.sai_so_cong_to if ct else k.sai_so_tu_ti)),
                 key=lambda k: (ngay_lan(k) is not None, ngay_lan(k)))  # cũ -> mới
    nhan = _nhan_lan(lan)
    cac_dl = DL_CT if ct else DL_TT
    cac_cuon: list[tuple[str, str]] = []
    if not ct:
        for k in lan:
            for r in k.sai_so_tu_ti or []:
                kc = _khoa_cuon(r.get("cuon"))
                if kc not in [c[0] for c in cac_cuon]:
                    cac_cuon.append((kc, r.get("cuon")))
    co_ban = {"lan": [{"id": k.id, "nhan": n, "nguon": k.nguon} for k, n in zip(lan, nhan)],
              "daiLuong": [{"id": a, "ten": b} for a, b in cac_dl], "cuon": [{"id": a, "ten": b} for a, b in cac_cuon],
              "soThietBi": v.so_che_tao}
    if len(lan) < 2:
        return {**co_ban, "du": False}
    dl = dl if dl in [a for a, _ in cac_dl] else cac_dl[0][0]
    cuon = None if ct else (cuon if cuon in [c[0] for c in cac_cuon] else cac_cuon[0][0])
    ids = [k.id for k in lan]
    chon_i = sorted({ids.index(i) for i in (chon or []) if i in ids})
    if len(chon_i) < 2:
        chon_i = [len(lan) - 2, len(lan) - 1]
    bang = [_gia_tri(k, v.loai, dl, cuon) for k in lan]
    # các điểm đo theo thứ tự xuất hiện; chỉ giữ điểm có số liệu ở ít nhất một lần được chọn
    diem: dict[str, str] = {}
    for b in bang:
        for k, (n, _) in b.items():
            diem.setdefault(k, n)
    diem = {k: n for k, n in diem.items() if any(bang[i].get(k, ("", None))[1] is not None for i in chon_i)}
    dau, cuoi = chon_i[0], chon_i[-1]
    nguong = nguong_phut if dl == "d" else nguong_pct
    dong = []
    for k, n in diem.items():
        tat_ca = [b.get(k, ("", None))[1] for b in bang]
        a, b = tat_ca[dau], tat_ca[cuoi]
        chenh = None if a is None or b is None else round(b - a, 3)
        dong.append({"khoa": k, "nhan": n, "giaTri": tat_ca, "chenh": chenh,
                     "vuot": chenh is not None and abs(chenh) >= nguong - 1e-9})
    co_chenh = [d for d in dong if d["chenh"] is not None]
    lon_nhat = max(co_chenh, key=lambda d: abs(d["chenh"]), default=None)

    def tom_tat(i):
        vs = [x for x in (b[1] for b in bang[i].values()) if x is not None]
        return {"lan": i, "max": round(max(map(abs, vs)), 3) if vs else None,
                "tb": round(sum(vs) / len(vs), 3) if vs else None, "n": len(vs)}
    return {**co_ban, "du": True, "chon": chon_i, "dl": dl, "cuonChon": cuon, "nguong": nguong, "dong": dong,
            "tomTat": [tom_tat(i) for i in chon_i], "soVuot": sum(d["vuot"] for d in dong), "soCoChenh": len(co_chenh),
            "lonNhat": {"nhan": lon_nhat["nhan"], "chenh": lon_nhat["chenh"], "khoa": lon_nhat["khoa"]} if lon_nhat else None}
