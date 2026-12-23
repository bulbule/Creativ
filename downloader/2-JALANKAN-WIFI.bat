@echo off
cd /d "%~dp0"
py -m pip install -U "yt-dlp[default]"
py app.py --wifi
pause
