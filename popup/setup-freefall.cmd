@echo off
setlocal
cd /d "%~dp0"
set "ROOT=%~dp0..\vendor\freefall"
set "PY=%ROOT%\.venv\Scripts\python.exe"
echo Freefall setup installs Python packages in the bundled source folder.
if exist "%PY%" goto install
py -3.12 -c "import sys" >nul 2>&1
if not errorlevel 1 goto python312
py -3.13 -c "import sys" >nul 2>&1
if not errorlevel 1 goto python313
echo Python 3.12 or 3.13 was not found by the Python launcher.
echo Install Python from https://www.python.org/downloads/ with the launcher, then retry.
echo Local mode works without Python.
pause
exit /b 1

:python312
py -3.12 -m venv "%ROOT%\.venv"
if errorlevel 1 goto failed
goto install

:python313
py -3.13 -m venv "%ROOT%\.venv"
if errorlevel 1 goto failed

:install
"%PY%" -c "import sys; print(sys.version)"
if errorlevel 1 goto failed
"%PY%" -m pip install -e "%ROOT%"
if errorlevel 1 goto failed
echo Freefall setup completed. Return to the popup.
pause
exit /b 0

:failed
echo Freefall setup failed. See the message above.
echo If an old .venv is incomplete, use a fresh extracted project folder and retry.
pause
exit /b 1
