@echo off
cd /d "%~dp0"
where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo Node.js with npm is required. Install the official Node.js LTS installer first.
  pause
  exit /b 1
)
set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "DesktopBridge.exe" (
  echo Building the Windows desktop component.
  "%CSC%" /nologo /target:exe /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /out:DesktopBridge.exe DesktopBridge.cs
  if errorlevel 1 (
    echo Could not build the desktop component. Windows .NET Framework 4 is required.
    pause
    exit /b 1
  )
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
