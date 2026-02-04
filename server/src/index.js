const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { Server } = require('socket.io');
const http = require('http');

const player = require('./player');
const scheduler = require('./scheduler');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const PORT = process.env.PORT || 3000;

// Paths
const MEDIA_DIR = path.join(__dirname, '../../media');
const PLAYLISTS_DIR = path.join(__dirname, '../../playlists');
const CLIENT_DIR = path.join(__dirname, '../../client/dist');

// Ensure directories exist
[MEDIA_DIR, PLAYLISTS_DIR].forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// Middleware
app.use(cors());
app.use(express.json());
app.use('/media', express.static(MEDIA_DIR));
app.use(express.static(CLIENT_DIR));

// File upload config
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, MEDIA_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, `${uuidv4()}${ext}`);
    }
});
const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const allowed = ['.mp4', '.mkv', '.webm', '.avi', '.mov'];
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, allowed.includes(ext));
    }
});

// ==================== API Routes ====================

// Upload video
app.post('/api/upload', upload.single('video'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    res.json({
        id: req.file.filename,
        name: req.file.originalname,
        path: `/media/${req.file.filename}`,
        size: req.file.size
    });
});

// List all media files
app.get('/api/media', (req, res) => {
    const files = fs.readdirSync(MEDIA_DIR).filter(f => {
        const ext = path.extname(f).toLowerCase();
        return ['.mp4', '.mkv', '.webm', '.avi', '.mov'].includes(ext);
    }).map(f => {
        const stats = fs.statSync(path.join(MEDIA_DIR, f));
        return {
            id: f,
            name: f,
            path: `/media/${f}`,
            size: stats.size,
            created: stats.birthtime
        };
    });
    res.json(files);
});

// Delete media file
app.delete('/api/media/:id', (req, res) => {
    const filePath = path.join(MEDIA_DIR, req.params.id);
    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        res.json({ success: true });
    } else {
        res.status(404).json({ error: 'File not found' });
    }
});

// ==================== Playlist Routes ====================

// Get all playlists
app.get('/api/playlists', (req, res) => {
    const playlists = fs.readdirSync(PLAYLISTS_DIR)
        .filter(f => f.endsWith('.json'))
        .map(f => {
            const data = JSON.parse(fs.readFileSync(path.join(PLAYLISTS_DIR, f)));
            return { id: f.replace('.json', ''), ...data };
        });
    res.json(playlists);
});

// Create/Update playlist
app.post('/api/playlists', (req, res) => {
    const { id, name, files } = req.body;
    const playlistId = id || uuidv4();
    const playlistPath = path.join(PLAYLISTS_DIR, `${playlistId}.json`);
    fs.writeFileSync(playlistPath, JSON.stringify({ name, files }, null, 2));
    res.json({ id: playlistId, name, files });
});

// Delete playlist
app.delete('/api/playlists/:id', (req, res) => {
    const playlistPath = path.join(PLAYLISTS_DIR, `${req.params.id}.json`);
    if (fs.existsSync(playlistPath)) {
        fs.unlinkSync(playlistPath);
        res.json({ success: true });
    } else {
        res.status(404).json({ error: 'Playlist not found' });
    }
});

// ==================== Schedule Routes ====================

// Get schedule
app.get('/api/schedule', (req, res) => {
    res.json(scheduler.scheduleConfig);
});

// Save schedule
app.post('/api/schedule', (req, res) => {
    scheduler.save(req.body);
    res.json({ success: true });
});

// ==================== Player Control ====================

app.post('/api/player/play', (req, res) => {
    const { playlistId } = req.body;
    scheduler.triggerPlaylist(playlistId);
    res.json({ success: true });
});

app.post('/api/player/stop', (req, res) => {
    player.stop();
    res.json({ success: true });
});

app.get('/api/player/status', (req, res) => {
    res.json({
        isPlaying: player.isPlaying,
        currentPlaylist: player.currentPlaylist
    });
});

// ==================== Socket.IO for realtime status ====================
io.on('connection', (socket) => {
    console.log('Client connected');
    socket.emit('status', { isPlaying: player.isPlaying });
});

player.on('ready', () => io.emit('status', { isPlaying: false, event: 'ready' }));
player.on('exit', () => io.emit('status', { isPlaying: false, event: 'stopped' }));

// SPA fallback
app.get('*', (req, res) => {
    res.sendFile(path.join(CLIENT_DIR, 'index.html'));
});

// ==================== Start Server ====================
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);

    // Start player and scheduler
    player.start();
    scheduler.load();
});
