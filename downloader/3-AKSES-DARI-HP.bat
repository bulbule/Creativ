@echo off
echo Membuka downloader ke perangkat Tailscale lu...
set "TS=%ProgramFiles%\Tailscale\tailscale.exe"
"%TS%" serve --bg 8765
echo.
echo Buka alamat https://....ts.net di atas dari HP (Tailscale harus ON).
pause
