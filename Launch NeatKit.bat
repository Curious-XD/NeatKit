@echo off
cd /d "%~dp0"
python main.py
if errorlevel 1 (
  echo.
  echo NeatKit failed to start. Make sure Python and requirements are installed.
  pause
)
