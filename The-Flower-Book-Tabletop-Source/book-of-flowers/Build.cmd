@echo off
setlocal
cd /d "%~dp0"
where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 24 with npm and then open this file again.
  pause
  exit /b 1
)
call npm.cmd ci || goto failed
call npm.cmd test || goto failed
call npm.cmd run build || goto failed
echo The portable book is in dist\index.html
start "" "%~dp0dist"
exit /b 0
:failed
echo Build stopped. Check the last error printed above.
pause
exit /b 1
