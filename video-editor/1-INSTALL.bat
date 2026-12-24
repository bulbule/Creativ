@echo off
echo Install kebutuhan (sekali saja, butuh internet)...
winget install -e --id Python.Python.3.13
winget install -e --id Gyan.FFmpeg
py -3.13 -m pip install -U numpy pillow faster-whisper
echo.
echo Selesai. Kalau ada error merah, foto dan kirim ke Claude.
echo Kalau lancar, tutup lalu klik 2-JALANKAN.bat
pause
