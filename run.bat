@echo off
setlocal
cd /d "%~dp0"

if not exist "venv\Scripts\python.exe" (
    echo Creating virtual environment...
    python -m venv venv
    if errorlevel 1 goto :error
)

call "venv\Scripts\activate.bat"
if errorlevel 1 goto :error

echo Installing or checking project dependencies...
python -m pip install -r requirements.txt
if errorlevel 1 goto :error

echo.
echo Starting QR Studio at http://127.0.0.1:8010
python app.py
goto :end

:error
echo.
echo QR Studio could not start. Check that Python is installed and try again.
pause

:end
endlocal
