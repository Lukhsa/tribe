@echo off
cd /d "%~dp0"
if exist "release\Tribe.html" (
  start "" "release\Tribe.html"
  exit /b
)
echo Run npm install and npm run package to create the local edition.
pause
