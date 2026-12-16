@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
set "PYTHONUTF8=1"
if exist ".venv\Scripts\python.exe" goto deps
python -m venv .venv || py -3 -m venv .venv || goto fail
:deps
".venv\Scripts\python.exe" -c "import fastapi,uvicorn,pydantic" 2>nul || ".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -r backend\requirements.txt || goto fail
".venv\Scripts\python.exe" run.py %*
if errorlevel 1 goto fail
exit /b 0
:fail
echo Проверьте установку Python 3.10+ и доступность портов 8000 и 5173.
pause
exit /b 1
