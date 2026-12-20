@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo Follow the Windows setup instructions in README.md first.
  pause
  exit /b 1
)
if not exist "dist\school\index.html" (
  call npm run school:build
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
".venv\Scripts\python.exe" manage.py open
if errorlevel 1 pause
