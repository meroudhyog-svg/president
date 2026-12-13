@echo off
setlocal
cd /d "%~dp0"

where py >nul 2>nul
if not errorlevel 1 (
  start "Rise to Power server" cmd /k py -3 -m http.server 8765 --bind 127.0.0.1 --directory "%~dp0"
  goto open_game
)

where python >nul 2>nul
if not errorlevel 1 (
  start "Rise to Power server" cmd /k python -m http.server 8765 --bind 127.0.0.1 --directory "%~dp0"
  goto open_game
)

echo Python was not found. Install Python 3, then double-click Play Game.bat again.
pause
exit /b 1

:open_game
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8765/index.html"
