@echo off
setlocal
cd /d "%~dp0"
set "NPM="
for /f "delims=" %%I in ('where npm.cmd 2^>nul') do if not defined NPM set "NPM=%%I"
if not defined NPM if exist "%ProgramFiles%\nodejs\npm.cmd" set "NPM=%ProgramFiles%\nodejs\npm.cmd"
if not defined NPM if exist "%LocalAppData%\Programs\nodejs\npm.cmd" set "NPM=%LocalAppData%\Programs\nodejs\npm.cmd"
if not defined NPM (
  echo Node.js with npm was not found. Install the official Node.js LTS version.
  pause
  exit /b 1
)
for %%I in ("%NPM%") do set "NODEDIR=%%~dpI"
set "PATH=%NODEDIR%;%PATH%"
set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" (
  echo The Windows .NET Framework compiler was not found.
  pause
  exit /b 1
)
if not exist "DesktopBridge.exe" (
  echo Building the Windows desktop component.
  "%CSC%" /nologo /target:exe /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /out:DesktopBridge.exe DesktopBridge.cs
  if errorlevel 1 goto build_failed
)
if not exist "node_modules\electron\install.js" goto install
if not exist "node_modules\.bin\electron.cmd" goto install
goto electron_binary

:install
echo Installing Electron. This can take a few minutes.
call "%NPM%" install --no-audit --no-fund
if errorlevel 1 (
  echo Installation failed. See the message above.
  pause
  exit /b 1
)

:electron_binary
if exist "node_modules\electron\dist\electron.exe" goto launch
echo Downloading the Electron application. This can take a few minutes.
node "node_modules\electron\install.js"
if errorlevel 1 (
  echo Electron download failed. Check your internet connection and retry.
  pause
  exit /b 1
)

:launch
call "%NPM%" start -- %*
if errorlevel 1 (
  echo The popup could not start. See the message above.
  pause
  exit /b 1
)
exit /b 0

:build_failed
echo Could not build the desktop component.
pause
exit /b 1
