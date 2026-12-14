@echo off
rem Bấm đúp để bật Sổ kiểm định thiết bị đo đếm cho cả mạng nội bộ. Đóng cửa sổ này thì ứng dụng dừng.
chcp 65001 >nul
title So kiem dinh thiet bi do dem - DANG CHAY (dong cua so nay la ung dung dung)
cd /d "%~dp0"
set PYTHONIOENCODING=utf-8

if not exist ".venv\Scripts\python.exe" (
  echo Khong tim thay Python cua ung dung ^(.venv^). Hay mo VS Code va go /webapp:deploy.
  pause
  exit /b 1
)

".venv\Scripts\python.exe" -c "import urllib.request,sys; urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=2); sys.exit(0)" >nul 2>&1
if %errorlevel%==0 (
  echo Ung dung DA DANG CHAY roi. Mo trinh duyet vao dia chi ben duoi.
  ".venv\Scripts\python.exe" scripts\lan_ip.py
  pause
  exit /b 0
)

echo Dang cap nhat co so du lieu...
".venv\Scripts\python.exe" -m alembic upgrade head
if errorlevel 1 (
  echo Loi khi cap nhat co so du lieu. Chup man hinh nay gui cho nguoi ho tro.
  pause
  exit /b 1
)

echo.
echo ==========================================================
echo  Ung dung dang chay. Tren may nay mo: http://localhost:8000
echo  May khac trong mang mo dia chi:
".venv\Scripts\python.exe" scripts\lan_ip.py
echo  KHONG dong cua so nay. Dong cua so = tat ung dung.
echo ==========================================================
echo.
".venv\Scripts\python.exe" -m uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
echo.
echo Ung dung da dung. Neu bao loi "address already in use" thi ung dung dang chay o cua so khac.
pause
