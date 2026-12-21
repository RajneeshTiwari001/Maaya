@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  python -I -c "import sys; assert sys.version_info >= (3,10)" >nul 2>nul
  if errorlevel 1 goto missing
  python -I "Desktop\maaya.py"
) else (
  py -3 -I -c "import sys; assert sys.version_info >= (3,10)" >nul 2>nul
  if errorlevel 1 goto missing
  py -3 -I "Desktop\maaya.py"
)
if errorlevel 1 pause
exit /b
:missing
echo Install Python 3.10 or newer from https://www.python.org/downloads/windows/ and reopen this file.
pause
exit /b 1
