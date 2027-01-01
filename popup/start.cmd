@echo off
cd /d "%~dp0"
where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo Node.js with npm is required. Install the official Node.js LTS installer first.
  pause
  exit /b 1
)
if not exist "node_modules\electron\dist\electron.exe" (
  echo First launch: installing popup dependencies. This may take a few minutes.
  call npm.cmd install
  if errorlevel 1 (
    echo Installation failed. See the message above.
    pause
    exit /b 1
  )
)
call npm.cmd start
if errorlevel 1 pause
