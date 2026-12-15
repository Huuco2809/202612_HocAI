"""Cài đặt và xuất Excel."""
from datetime import date

from app.auth import can_dang_nhap, can_quan_tri
from fastapi import APIRouter, Body, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app import cai_dat
from app.bang_theo_doi import doc_ngay
from app.database import get_db
from app.models import ViTri
from app.xu_ly import cong_nam, lan_hien_tai
from app.xuat import xuat_excel

router = APIRouter(prefix="/api", dependencies=[Depends(can_dang_nhap)])
XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


@router.get("/cai-dat")
def lay_cai_dat(db: Session = Depends(get_db)):
    return cai_dat.doc(db)


@router.put("/cai-dat")
def luu_cai_dat(body: dict = Body(...), db: Session = Depends(get_db), _=Depends(can_quan_tri)):
    cu = cai_dat.doc(db)
    try:
        moi = cai_dat.luu(db, {**cu, **body})
    except (cai_dat.LoiCaiDat, KeyError, TypeError) as e:
        raise HTTPException(400, str(e) if isinstance(e, cai_dat.LoiCaiDat) else "Thiếu hoặc sai giá trị cài đặt.")
    # Đổi chu kỳ: tính lại kế hoạch cho các vị trí có hạn theo GCN
    doi = 0
    if moi["chuKy"] != cu["chuKy"]:
        for v in db.scalars(select(ViTri).options(selectinload(ViTri.lich_su))):
            ds = lan_hien_tai(v)
            if ds and ds[0].nguon == "GCN" and ds[0].hieu_luc_den and (v.han_nguon or "").startswith("theo GCN"):
                kh = cong_nam(ds[0].hieu_luc_den, moi["chuKy"][v.loai])
                if kh != v.ke_hoach:
                    v.ke_hoach, doi = kh, doi + 1
    db.commit()
    return {**moi, "soKeHoachDoi": doi}


def _ngay(s: str | None) -> date:
    if not s:
        return date.today()
    d = doc_ngay(s)
    if not d:
        raise HTTPException(400, "Ngày phải ghi dạng dd/mm/yyyy.")
    return d


def _file(noi_dung: bytes, ten: str) -> Response:
    return Response(noi_dung, media_type=XLSX, headers={"Content-Disposition": f'attachment; filename="{ten}"'})


def _tat_ca(db: Session) -> list[ViTri]:
    return list(db.scalars(select(ViTri).options(selectinload(ViTri.lich_su))))


@router.get("/xuat/bao-cao")
def xuat_bao_cao(ngay: str | None = None, db: Session = Depends(get_db)):
    d = _ngay(ngay)
    return _file(xuat_excel(_tat_ca(db), d), f"bao-cao-kiem-dinh-{d:%Y%m%d}.xlsx")


@router.post("/xuat/theo-loc")
def xuat_theo_loc(body: dict = Body(...), db: Session = Depends(get_db)):
    ids = set(body.get("ids") or [])
    if not ids:
        raise HTTPException(400, "Không có thiết bị nào đang hiện để xuất.")
    d = _ngay(body.get("ngay"))
    cd = cai_dat.doc(db)
    ds = [v for v in _tat_ca(db) if v.id in ids]
    return _file(xuat_excel(ds, d, them_cot=True, sap_het=cd["sapHet"], gap=cd["gap"]), f"thiet-bi-theo-loc-{d:%Y%m%d}.xlsx")


@router.get("/vi-tri/{id}/so-sanh")
def so_sanh_cac_nam(id: str, chon: str | None = None, dl: str | None = None, cuon: str | None = None, db: Session = Depends(get_db)):
    from app.so_sanh import so_sanh
    v = db.get(ViTri, id)
    if not v:
        raise HTTPException(404, "Không tìm thấy vị trí này")
    ids = [int(x) for x in (chon or "").split(",") if x.strip().isdigit()]
    cd = cai_dat.doc(db)
    return so_sanh(v, ids, dl, cuon, cd["nguongPct"], cd["nguongPhut"])
