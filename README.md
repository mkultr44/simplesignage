# SignagePi - Digital Signage Player für Raspberry Pi 4B

Ein moderner Digital Signage Player mit Web-UI zur Verwaltung von Videos, Playlists und Zeitplänen.

## Features

- ✅ **4K H.265 Hardware-Decoding** über mpv
- ✅ **Gapless Playback** - nahtlose Wiedergabe ohne Schwarzbild
- ✅ **Web-basierte Verwaltung** - Videos hochladen, Playlists erstellen
- ✅ **Zeitgesteuerte Wiedergabe** - täglich oder datumsspezifisch
- ✅ **Fullscreen-Modus** - startet automatisch beim Booten
- ✅ **One-Stop Installation** - ein Script installiert alles

## Schnellstart

### Installation auf Raspberry Pi

1. Raspberry Pi OS (Lite empfohlen) installieren
2. Diesen Ordner auf den Pi kopieren
3. Installation starten:

```bash
cd signagepi
sudo chmod +x install.sh
sudo ./install.sh
```

4. Nach Neustart: Web-UI unter `http://<PI-IP>:3000` aufrufen

### Lokale Entwicklung (Windows/Linux/Mac)

```bash
# Backend starten
cd server
npm install
npm run dev

# Frontend starten (neues Terminal)
cd client
npm install
npm run dev
```

## Projektstruktur

```
signagepi/
├── server/                 # Node.js Backend
│   └── src/
│       ├── index.js       # Express Server + API Routes
│       ├── player.js      # mpv Steuerung via IPC
│       └── scheduler.js   # Zeitplan-Logik
├── client/                 # React Frontend
│   ├── src/
│   │   ├── App.jsx        # Hauptkomponente mit Routing
│   │   ├── index.css      # Design System
│   │   └── pages/         # Dashboard, Library, Playlists, Schedule
│   └── dist/              # Build Output
├── media/                  # Video-Speicher
├── playlists/              # Playlist-Definitionen
├── install.sh              # Raspberry Pi Installations-Script
└── README.md
```

## API Endpoints

| Methode | Endpoint | Beschreibung |
|---------|----------|--------------|
| POST | /api/upload | Video hochladen |
| GET | /api/media | Alle Videos auflisten |
| DELETE | /api/media/:id | Video löschen |
| GET | /api/playlists | Alle Playlists |
| POST | /api/playlists | Playlist erstellen/updaten |
| DELETE | /api/playlists/:id | Playlist löschen |
| GET | /api/schedule | Zeitplan abrufen |
| POST | /api/schedule | Zeitplan speichern |
| POST | /api/player/play | Playlist abspielen |
| POST | /api/player/stop | Wiedergabe stoppen |
| GET | /api/player/status | Player-Status |

## Zeitplan-Konfiguration

### Täglich
Definiere Zeitslots die jeden Tag gelten:
- 06:00 - 12:00 → Playlist "Vormittag"
- 12:00 - 18:00 → Playlist "Nachmittag"

### Datum-Bereich
Für spezielle Zeiträume:
- 03.03. - 05.03., 12:00-14:00 → Playlist "Aktion"

Datumsbereiche haben Vorrang vor täglichen Zeitslots.

## Hardware-Empfehlungen

- Raspberry Pi 4B (4GB empfohlen)
- microSD Karte 32GB+ (Class 10)
- HDMI 2.0 Kabel für 4K
- USB-Stick oder externe SSD für Videos

## Service-Befehle

```bash
# Status prüfen
sudo systemctl status signagepi

# Neustarten
sudo systemctl restart signagepi

# Logs anzeigen
journalctl -u signagepi -f
```

## Lizenz

MIT
