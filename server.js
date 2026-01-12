const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8080;

// Statische Dateien
app.use(express.static(__dirname));

// Zeitslots definieren
const TIME_SLOTS = [
    { folder: '06-12', start: 6, end: 12 },
    { folder: '12-18', start: 12, end: 18 },
    { folder: '18-19', start: 18, end: 19 },
    { folder: '19-22', start: 19, end: 22 }
];

// Aktuellen Zeitslot ermitteln
function getCurrentTimeSlot() {
    const hour = new Date().getHours();
    
    for (const slot of TIME_SLOTS) {
        if (hour >= slot.start && hour < slot.end) {
            return slot.folder;
        }
    }
    
    // Fallback: Außerhalb der definierten Zeiten (22-06 Uhr) -> 06-12 Ordner
    return '06-12';
}

// Videos aus aktuellem Zeitslot-Ordner lesen
function getVideosForCurrentSlot() {
    const currentSlot = getCurrentTimeSlot();
    const mediaPath = path.join(__dirname, 'media', currentSlot);
    
    if (!fs.existsSync(mediaPath)) {
        console.log(`Ordner nicht gefunden: ${mediaPath}`);
        return { slot: currentSlot, videos: [] };
    }
    
    const files = fs.readdirSync(mediaPath);
    const videoExtensions = ['.mp4', '.webm', '.mov', '.avi', '.mkv'];
    
    const videos = files
        .filter(file => videoExtensions.includes(path.extname(file).toLowerCase()))
        .map(file => `/media/${currentSlot}/${file}`);
    
    console.log(`Zeitslot ${currentSlot}: ${videos.length} Videos gefunden`);
    return { slot: currentSlot, videos };
}

// API: Aktuelle Videos abrufen
app.get('/api/videos', (req, res) => {
    const data = getVideosForCurrentSlot();
    res.json(data);
});

// API: Alle Zeitslots mit Videos
app.get('/api/status', (req, res) => {
    const status = TIME_SLOTS.map(slot => {
        const mediaPath = path.join(__dirname, 'media', slot.folder);
        let videoCount = 0;
        
        if (fs.existsSync(mediaPath)) {
            const files = fs.readdirSync(mediaPath);
            const videoExtensions = ['.mp4', '.webm', '.mov', '.avi', '.mkv'];
            videoCount = files.filter(f => videoExtensions.includes(path.extname(f).toLowerCase())).length;
        }
        
        return {
            folder: slot.folder,
            timeRange: `${slot.start}:00 - ${slot.end}:00`,
            videoCount,
            isActive: slot.folder === getCurrentTimeSlot()
        };
    });
    
    res.json({
        currentTime: new Date().toLocaleTimeString('de-DE'),
        currentSlot: getCurrentTimeSlot(),
        slots: status
    });
});

// Server starten
app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n========================================`);
    console.log(`  Signage Player Server`);
    console.log(`  http://localhost:${PORT}`);
    console.log(`  Aktueller Zeitslot: ${getCurrentTimeSlot()}`);
    console.log(`========================================\n`);
});
