"""Ghi lại số token và tiền của từng lần gọi AI, và báo cáo cho màn hình Chi phí AI."""
import logging
import os
from contextvars import ContextVar
from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import can_ky_thuat
from app.database import SessionLocal, get_db
from app.models import FileTaiLen, LuotGoiAi

log = logging.getLogger(__name__)

# Giá USD cho 1 triệu token (đầu vào, đầu ra). Đổi giá: đặt GIA_AI_VAO và GIA_AI_RA trong .env (áp cho mọi mô hình).
BANG_GIA = {
    "claude-sonnet-5-5": (2.0, 10.0), "claude-sonnet-5": (2.0, 10.0),
    "claude-opus-5-5": (4.0, 20.0), "claude-opus-5": (5.0, 25.0), "claude-opus-4-8": (5.0, 25.0),
    "claude-haiku-5-5": (0.10, 0.50), "claude-fable-5-2": (8.0, 40.0),
}
TY_GIA_MAC_DINH = 25500  # đồng / USD, đổi bằng TY_GIA_USD trong .env

# Ngữ cảnh của lần đọc file đang chạy (file nào, ai đẩy), do hàng đợi đọc file đặt
boi_canh: ContextVar[dict | None] = ContextVar("boi_canh_ai", default=None)


def ty_gia() -> float:
    try:
        return float(os.getenv("TY_GIA_USD") or TY_GIA_MAC_DINH)
    except ValueError:
        return TY_GIA_MAC_DINH


def gia_cua(model: str) -> tuple[float, float] | None:
    try:
        vao, ra = os.getenv("GIA_AI_VAO"), os.getenv("GIA_AI_RA")
        if vao and ra:
            return float(vao), float(ra)
    except ValueError:
        pass
    return BANG_GIA.get(model)


def tinh_usd(model: str, vao: int, ra: int, cache_doc: int = 0, cache_ghi: int = 0) -> float | None:
    g = gia_cua(model)
    if not g:
        return None
    gv, gr = g
    return (vao * gv + ra * gr + cache_doc * gv * 0.1 + cache_ghi * gv * 1.25) / 1_000_000


def ghi(tinh_nang: str, model: str, usage, nguoi: str | None = None) -> None:
    """Ghi một lượt gọi AI. Không bao giờ làm hỏng việc chính: lỗi ghi chỉ ghi vào nhật ký máy."""
    if usage is None:
        return
    try:
        bc = boi_canh.get() or {}
        vao, ra = int(getattr(usage, "input_tokens", 0) or 0), int(getattr(usage, "output_tokens", 0) or 0)
        cd, cg = int(getattr(usage, "cache_read_input_tokens", 0) or 0), int(getattr(usage, "cache_creation_input_tokens", 0) or 0)
        with SessionLocal() as db:
            db.add(LuotGoiAi(luc=datetime.now(), tinh_nang=tinh_nang, model=model, nguoi=nguoi or bc.get("nguoi"), file_id=bc.get("file_id"),
                             ten=bc.get("ten"), token_vao=vao, token_ra=ra, token_cache_doc=cd, token_cache_ghi=cg,
                             usd=tinh_usd(model, vao, ra, cd, cg)))
            db.commit()
    except Exception:
        log.exception("Không ghi được chi phí AI")


# ---------- Báo cáo ----------
router = APIRouter(prefix="/api")


def _ra(l: LuotGoiAi, tg: float) -> dict:
    return {"id": l.id, "luc": l.luc.strftime("%d/%m/%Y %H:%M"), "tinhNang": l.tinh_nang, "model": l.model, "nguoi": l.nguoi, "fileId": l.file_id,
            "ten": l.ten, "tokenVao": l.token_vao + l.token_cache_doc + l.token_cache_ghi, "tokenRa": l.token_ra, "usd": l.usd,
            "vnd": None if l.usd is None else l.usd * tg}


@router.get("/chi-phi-ai")
def chi_phi_ai(_=Depends(can_ky_thuat), db: Session = Depends(get_db)):
    tg = ty_gia()
    ds = list(db.scalars(select(LuotGoiAi).order_by(LuotGoiAi.id.desc())))
    ra = [_ra(l, tg) for l in ds]

    def cong(xs: list[dict]) -> dict:
        usd = sum(x["usd"] or 0 for x in xs)
        return {"luot": len(xs), "tokenVao": sum(x["tokenVao"] for x in xs), "tokenRa": sum(x["tokenRa"] for x in xs), "usd": usd, "vnd": usd * tg,
                "chuaCoGia": sum(1 for x in xs if x["usd"] is None)}
    theo_file = []
    for fid in dict.fromkeys(x["fileId"] for x in ra if x["fileId"]):
        xs = [x for x in ra if x["fileId"] == fid]
        f = db.get(FileTaiLen, fid)
        c = cong(xs)
        so_trang = f.so_trang if f and f.so_trang else None
        theo_file.append({"fileId": fid, "ten": (f.ten if f else xs[0]["ten"]) or f"File {fid}", "soTrang": so_trang, **c,
                          "usdMoiTrang": c["usd"] / so_trang if so_trang else None, "vndMoiTrang": c["vnd"] / so_trang if so_trang else None})
    return {"tyGia": tg, "tong": cong(ra), "docFile": cong([x for x in ra if x["tinhNang"] == "doc_file"]),
            "chat": cong([x for x in ra if x["tinhNang"] == "chat"]), "theoFile": theo_file, "luot": ra[:300]}
