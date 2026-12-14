# Sổ kiểm định thiết bị đo đếm: một image gồm giao diện (đã build) và máy chủ FastAPI.

# ---- Bước 1: build giao diện ----
FROM node:22-slim AS giao-dien
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---- Bước 2: máy chủ ----
FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 \
    PYTHONIOENCODING=utf-8 \
    PIP_NO_CACHE_DIR=1 \
    TZ=Asia/Ho_Chi_Minh
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install -r backend/requirements.txt
COPY alembic.ini ./
COPY backend/ backend/
COPY --from=giao-dien /app/frontend/dist frontend/dist
# Dữ liệu (cơ sở dữ liệu + file PDF đã đẩy) nằm ở /app/data, gắn ra ngoài bằng volume
RUN mkdir -p /app/data
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=4)"
# Cập nhật cơ sở dữ liệu rồi chạy ứng dụng
CMD ["sh", "-c", "python -m alembic upgrade head && exec python -m uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000"]
