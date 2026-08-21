@echo off
rem Double-click this on Windows to launch Prick.
cd /d "%~dp0"
if not exist node_modules (
  echo First launch - downloading Electron this takes 1-3 min, please wait...
  call npm install || ( echo. & echo !! Install failed. Screenshot this and send it. & pause & exit /b 1 )
)
echo Launching Prick...
call npm start
pause
