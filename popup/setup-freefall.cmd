@echo off
cd /d "%~dp0"
set "ROOT=%~dp0..\vendor\freefall"
set "PY=%ROOT%\.venv\Scripts\python.exe"
echo Freefall setup installs Python packages into the bundled source folder.
echo Python 3.12 and the Python launcher are required.
if not exist "%PY%" (
  py -3.12 -m venv "%ROOT%\.venv"
  if errorlevel 1 (
    echo Install Python 3.12 from python.org, including the Python launcher, then retry.
    pause
    exit /b 1
  )
)
"%PY%" -m pip install -e "%ROOT%"
if errorlevel 1 (
  echo Freefall setup failed. See the message above.
  pause
  exit /b 1
)
echo Freefall setup completed. Return to the popup.
pause
