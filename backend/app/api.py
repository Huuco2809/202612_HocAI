import re
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.auth import can_dang_nhap, can_ky_thuat
from app.bang_theo_doi import chuan, doc_ngay
from app.database import get_db
from app.doc_giay import gon
from app.models import LanKiemDinh, ViTri
from app.xu_ly import _khoa_ngay, lan_hien_tai

router = APIRouter(prefix="/api", dependencies=[Depends(can_dang_nhap)])


def ghi_ngay(d: date | None) -> str | None:
    return d.strftime("%d/%m/%Y") if d else None


def lan_ra(k: LanKiemDinh) -> dict:
    return {
        "id": k.id, "nguon": k.nguon, "soCheTao": k.so_che_tao, "ngayThucHien": ghi_ngay(k.ngay_thuc_hien), "soTem": k.so_tem,
        "soGcn": k.so_gcn, "ngayCap": ghi_ngay(k.ngay_cap), "hieuLucDen": ghi_ngay(k.hieu_luc_den), "ketLuan": k.ket_luan, "file": k.file,
        "fileId": k.file_id, "trang": k.trang, "donVi": k.don_vi, "phuongPhap": k.phuong_phap, "thongTin": k.thong_tin,
        "hangMuc": k.hang_muc, "saiSoCongTo": k.sai_so_cong_to, "saiSoTuTi": k.sai_so_tu_ti,
    }


def vi_tri_ra(v: ViTri) -> dict:
    return {
        "id": v.id, "nhaMay": v.nha_may, "loai": v.loai, "viTri": v.vi_tri_lap_dat, "ten": v.ten, "pha": v.pha, "tinhChat": v.tinh_chat,
        "hang": v.hang, "kieu": v.kieu, "nsx": v.nsx, "soCheTao": v.so_che_tao, "tySo": v.ty_so, "dungLuong": v.dung_luong,
        "capChinhXac": v.cap_chinh_xac, "heSoNhan": v.he_so_nhan, "ct": v.ct, "pt": v.pt, "pdm": v.pdm, "soQdPdm": v.so_qd_pdm,
        "keHoachPdm": v.ke_hoach_pdm, "thoiHan": v.thoi_han, "keHoach": ghi_ngay(v.ke_hoach),
        "han": ghi_ngay(v.han), "hanNguon": v.han_nguon, "canXem": v.can_xem,
        "lichSu": [lan_ra(k) for k in lan_hien_tai(v)],
        "thayThe": [{
            "soCheTao": t.so_che_tao, "kieu": t.kieu, "tu": ghi_ngay(t.tu_ngay), "den": ghi_ngay(t.den_ngay), "ketLuan": t.ket_luan,
            "lichSu": [lan_ra(k) for k in sorted((k for k in v.lich_su if gon(k.so_che_tao) == gon(t.so_che_tao)), key=_khoa_ngay, reverse=True)],
        } for t in sorted(v.thay_the, key=lambda t: t.den_ngay or date.min, reverse=True)],
    }


@router.get("/vi-tri")
def danh_sach(db: Session = Depends(get_db)):
    ds = db.scalars(select(ViTri).options(selectinload(ViTri.lich_su), selectinload(ViTri.thay_the)).order_by(ViTri.thu_tu)).all()
    return [vi_tri_ra(v) for v in ds]


def _lay(db: Session, id: str) -> ViTri:
    v = db.get(ViTri, id)
    if not v:
        raise HTTPException(404, "Không tìm thấy vị trí này")
    return v


@router.get("/vi-tri/{id}")
def chi_tiet(id: str, db: Session = Depends(get_db)):
    return vi_tri_ra(_lay(db, id))


class SuaTay(BaseModel):
    heSoNhan: str | None = None
    ct: str | None = None
    pt: str | None = None
    pdm: str | None = None
    soQdPdm: str | None = None
    keHoachPdm: str | None = None


MUC_SUA = {"heSoNhan": "he_so_nhan", "ct": "ct", "pt": "pt", "pdm": "pdm", "soQdPdm": "so_qd_pdm", "keHoachPdm": "ke_hoach_pdm"}
CHI_CONG_TO = {"heSoNhan", "ct", "pt"}


def _chuan_pdm(s: str) -> str:
    """Hạn PDM: ngày dd/mm/yyyy, hoặc chữ như "Không", "Được miễn"."""
    if re.search(r"\d", s) and "/" in s:
        d = doc_ngay(s)
        if not d:
            raise HTTPException(422, f'Hạn phê duyệt mẫu "{s}" không phải ngày hợp lệ (dd/mm/yyyy)')
        return d.strftime("%d/%m/%Y")
    return s


@router.patch("/vi-tri/{id}")
def sua_tay(id: str, body: SuaTay, db: Session = Depends(get_db), _=Depends(can_ky_thuat)):
    v = _lay(db, id)
    for k, cot in MUC_SUA.items():
        if k not in body.model_fields_set:
            continue
        if k in CHI_CONG_TO and v.loai != "Công tơ":
            continue
        gt = chuan(getattr(body, k)) or None
        if k == "pdm" and gt:
            gt = _chuan_pdm(gt)
        setattr(v, cot, gt)
    if {"pdm", "soQdPdm"} & body.model_fields_set:
        v.can_xem = None  # đã nhập lại PDM sau khi thay thiết bị
    db.commit()
    db.refresh(v)
    return vi_tri_ra(v)
