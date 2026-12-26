@echo off
title Build NeatKit EXE
cd /d "%~dp0"
echo Building NeatKit (--onedir, windowed, no console)...
python -m PyInstaller --noconfirm --clean --onedir --windowed ^
  --name "NeatKit" ^
  --icon "assets\neatkit.ico" ^
  --add-data "ui;ui" ^
  --add-data "assets;assets" ^
  --exclude-module pytest ^
  --collect-all webview ^
  --hidden-import pypdf ^
  --hidden-import qrcode ^
  --hidden-import PIL ^
  main.py
if %ERRORLEVEL% NEQ 0 (
  echo Build FAILED!
  pause
  exit /b %ERRORLEVEL%
)
echo.
echo Build SUCCEEDED: dist\NeatKit\NeatKit.exe
pause
