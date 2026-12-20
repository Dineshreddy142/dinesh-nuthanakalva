@echo off
echo Starting local web server...
start /b python -m http.server 8080
echo Opening browser...
timeout /t 1 >nul
start "" http://localhost:8080
echo Server is running on http://localhost:8080.
echo Keep this window open while using the website. Close this window to stop the server.
pause
