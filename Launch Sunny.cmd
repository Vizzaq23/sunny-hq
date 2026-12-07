@echo off
setlocal
set "ELECTRON_RUN_AS_NODE="
set "SUNNY_DEV_URL="
set "SUNNY_DATA_DIR="
set "SUNNY_SHORTCUT=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Sunny HQ.lnk"
if exist "%SUNNY_SHORTCUT%" (
  start "" "%SUNNY_SHORTCUT%"
  exit /b
)
if exist "%~dp0release\win-unpacked\Sunny HQ.exe" (
  start "" "%~dp0release\win-unpacked\Sunny HQ.exe"
  exit /b
)
echo Install Sunny HQ or run npm run build and npm run desktop from this folder.
exit /b 1
