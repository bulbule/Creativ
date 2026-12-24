@echo off
rem Sama seperti 2-JALANKAN, tapi tidak membuka browser sendiri
cd /d "%~dp0"
py -3.13 app.py --diam
pause
