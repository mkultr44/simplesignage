@echo off
REM Signage Player - Startet im Vollbild-Kiosk-Modus

REM Chrome im Kiosk-Modus starten (Vollbild ohne UI)
start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk --autoplay-policy=no-user-gesture-required "file:///%~dp0index.html"

REM Falls Chrome nicht am Standardort ist, Edge als Fallback:
REM start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --kiosk --autoplay-policy=no-user-gesture-required "file:///%~dp0index.html"
