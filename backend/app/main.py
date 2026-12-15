from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse

from app import api_bao_cao, api_tai_len, auth, chat, chi_phi, hang_doi
from app.api import router
from app.database import ROOT, SessionLocal
from app.nap_san import nap_san_neu_trong


@asynccontextmanager
async def lifespan(_app: FastAPI):
    with SessionLocal() as db:
        nap_san_neu_trong(db)
    auth.khoi_tao()
    hang_doi.bat_dau()
    yield


app = FastAPI(lifespan=lifespan)
DIST = (ROOT / "frontend" / "dist").resolve()


@app.get("/api/health")
def health():
    return {"ok": True}


app.include_router(auth.router)
app.include_router(router)
app.include_router(api_tai_len.router)
app.include_router(api_bao_cao.router)
app.include_router(chat.router)
app.include_router(chi_phi.router)


# Giữ route này ở cuối file: trả file tĩnh, còn lại trả index.html để tải lại trang con không lỗi
@app.get("/{path:path}", include_in_schema=False)
def frontend(path: str):
    if path == "api" or path.startswith("api/"):
        raise HTTPException(404, "Không tìm thấy")
    file = (DIST / path).resolve()
    if file.is_file() and file.is_relative_to(DIST):
        return FileResponse(file)
    if (DIST / "index.html").is_file():
        return FileResponse(DIST / "index.html")
    raise HTTPException(404, "Giao diện chưa được build")
