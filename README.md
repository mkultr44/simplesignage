# Signage Video Player

Vollbild-Videoplayer mit zeitgesteuerten Inhalten für Samsung Signage Displays.

## Installation

1. Ordner auf Zielrechner kopieren
2. PowerShell als Administrator öffnen
3. Ausführen:
   ```powershell
   powershell -ExecutionPolicy Bypass -File install.ps1
   ```

## Ordnerstruktur

Lege Videos in die entsprechenden Zeitslot-Ordner:

```
media/
  ├── 06-12/   →  06:00 - 12:00 Uhr (Vormittag)
  ├── 12-18/   →  12:00 - 18:00 Uhr (Nachmittag)
  ├── 18-19/   →  18:00 - 19:00 Uhr (Feierabend)
  └── 19-22/   →  19:00 - 22:00 Uhr (Abend)
```

**Außerhalb der Zeiten (22-06 Uhr):** Fallback auf `06-12`

## URLs

| URL | Beschreibung |
|-----|-------------|
| `http://IP:8080` | Fullscreen Player |
| `http://IP:8080/api/status` | Status-API (JSON) |

## Service-Befehle

```powershell
.\install.ps1 -Stop       # Service stoppen
.\install.ps1 -Start      # Service starten
.\install.ps1 -Uninstall  # Deinstallieren
```

## Samsung Display Setup

1. IP des Servers ermitteln: `ipconfig`
2. Am Display Browser öffnen → `http://SERVER-IP:8080`
3. Vollbildmodus aktivieren (einmal klicken)
