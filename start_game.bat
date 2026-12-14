@echo off
rem Starts a small local web server for the game and opens it in the browser.
rem Close this window to stop the server.
cd /d "%~dp0"
python tools\serve.py
pause
