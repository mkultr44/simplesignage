const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const EventEmitter = require('events');

class Player extends EventEmitter {
    constructor() {
        super();
        this.mpvProcess = null;
        this.socketPath = process.platform === 'win32'
            ? '\\\\.\\pipe\\mpvsocket'
            : '/tmp/mpvsocket';
        this.currentPlaylist = [];
        this.isPlaying = false;
        this.commandQueue = [];
        this.isConnected = false;
        this.socket = null;
        this.mpvAvailable = true;
        this.retryCount = 0;
        this.maxRetries = 3;
    }

    start() {
        if (this.mpvProcess || !this.mpvAvailable) return;

        // Remove existing socket file on Unix
        if (process.platform !== 'win32' && fs.existsSync(this.socketPath)) {
            try { fs.unlinkSync(this.socketPath); } catch (e) { }
        }

        const args = [
            '--idle=yes',
            '--force-window=yes',
            '--fullscreen',
            `--input-ipc-server=${this.socketPath}`,
            '--keep-open=yes',
            '--loop-playlist=inf',
            '--hr-seek=yes',
            '--hwdec=auto',
            '--vo=gpu',
            '--prefetch-playlist=yes',
            '--cache=yes',
            '--demuxer-max-bytes=100MiB',
            '--demuxer-readahead-secs=20',
            '--osd-level=0',
            '--no-terminal',
            '--really-quiet',
        ];

        console.log('Starting mpv player...');

        try {
            this.mpvProcess = spawn('mpv', args, {
                detached: false,
                stdio: 'ignore'
            });

            this.mpvProcess.on('error', (err) => {
                console.warn('[Player] mpv not available:', err.message);
                console.warn('[Player] Playback disabled. Install mpv for video output.');
                this.mpvAvailable = false;
                this.mpvProcess = null;
            });

            this.mpvProcess.on('exit', (code) => {
                console.log(`[Player] mpv exited with code ${code}`);
                this.mpvProcess = null;
                this.isPlaying = false;
                this.isConnected = false;
                this.emit('exit', code);
            });

            // Wait for socket to be available then connect
            setTimeout(() => this.connectToMpv(), 1500);
        } catch (err) {
            console.warn('[Player] Could not spawn mpv:', err.message);
            this.mpvAvailable = false;
        }
    }

    connectToMpv() {
        if (!this.mpvAvailable || !this.mpvProcess) {
            console.log('[Player] Skipping IPC connection - mpv not available');
            return;
        }

        if (this.retryCount >= this.maxRetries) {
            console.warn('[Player] Max connection retries reached. Giving up.');
            return;
        }

        try {
            const client = net.connect(this.socketPath);

            client.on('connect', () => {
                console.log('[Player] Connected to mpv IPC socket');
                this.isConnected = true;
                this.socket = client;
                this.retryCount = 0;
                this.emit('ready');

                while (this.commandQueue.length > 0) {
                    const cmd = this.commandQueue.shift();
                    this.sendCommand(cmd);
                }
            });

            client.on('data', (data) => {
                const lines = data.toString().split('\n').filter(l => l);
                lines.forEach(line => {
                    try {
                        JSON.parse(line);
                    } catch (e) { }
                });
            });

            client.on('error', (err) => {
                this.isConnected = false;
                if (this.mpvAvailable && this.mpvProcess && this.retryCount < this.maxRetries) {
                    this.retryCount++;
                    console.log(`[Player] IPC retry ${this.retryCount}/${this.maxRetries}...`);
                    setTimeout(() => this.connectToMpv(), 2000);
                }
            });

            client.on('close', () => {
                this.isConnected = false;
            });
        } catch (err) {
            console.warn('[Player] IPC connection error:', err.message);
        }
    }

    sendCommand(command) {
        if (!this.mpvAvailable) {
            console.log('[Player] Command ignored (mpv not available):', command[0]);
            return;
        }

        if (!this.isConnected || !this.socket) {
            this.commandQueue.push(command);
            return;
        }

        const msg = JSON.stringify({ command }) + '\n';
        try {
            this.socket.write(msg);
        } catch (err) {
            console.warn('[Player] Failed to send command:', err.message);
        }
    }

    playPlaylist(files) {
        if (!files || files.length === 0) {
            console.log('[Player] No files to play');
            return;
        }

        this.currentPlaylist = files;
        console.log('[Player] Playing playlist with', files.length, 'files');

        if (!this.mpvProcess && this.mpvAvailable) {
            this.start();
        }

        this.sendCommand(['loadfile', files[0], 'replace']);
        for (let i = 1; i < files.length; i++) {
            this.sendCommand(['loadfile', files[i], 'append']);
        }
        this.sendCommand(['set_property', 'loop-playlist', 'inf']);

        this.isPlaying = true;
        this.emit('playing', { files });
    }

    pause() {
        this.sendCommand(['set_property', 'pause', true]);
    }

    resume() {
        this.sendCommand(['set_property', 'pause', false]);
    }

    stop() {
        this.sendCommand(['stop']);
        this.isPlaying = false;
    }

    quit() {
        if (this.mpvProcess) {
            this.sendCommand(['quit']);
            this.mpvProcess = null;
            this.isPlaying = false;
            this.isConnected = false;
        }
    }
}

module.exports = new Player();
