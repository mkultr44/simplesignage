const schedule = require('node-schedule');
const player = require('./player');
const fs = require('fs');
const path = require('path');

class Scheduler {
    constructor() {
        this.jobs = [];
        this.scheduleConfig = [];
        this.dataFile = path.join(__dirname, '../../schedule.json');
    }

    load() {
        try {
            if (fs.existsSync(this.dataFile)) {
                this.scheduleConfig = JSON.parse(fs.readFileSync(this.dataFile, 'utf8'));
                this.scheduleJobs();
            }
        } catch (error) {
            console.error('Error loading schedule:', error);
        }
    }

    save(config) {
        this.scheduleConfig = config;
        fs.writeFileSync(this.dataFile, JSON.stringify(config, null, 2));
        this.scheduleJobs();
    }

    scheduleJobs() {
        // Cancel existing jobs
        this.jobs.forEach(j => j.cancel());
        this.jobs = [];

        this.scheduleConfig.forEach(item => {
            // item example: { start: '06:00', end: '14:00', playlistId: 'abc', type: 'daily' }
            // For MVP, let's assume Cron format or simple time ranges

            // Simple approach: Check every minute for what SHOULD be playing? 
            // Better: 'node-schedule' jobs for start times.

            // If it's a daily schedule:
            if (item.type === 'daily') {
                const [startHour, startMinute] = item.start.split(':');

                const job = schedule.scheduleJob({ hour: startHour, minute: startMinute }, () => {
                    console.log(`Starting playlist ${item.playlistId} for slot ${item.start}`);
                    this.triggerPlaylist(item.playlistId);
                });
                this.jobs.push(job);
            }
            // Date specific logic would go here
        });

        // Also run a check NOW to see what should be playing immediately logic
        this.checkCurrentSlot();
    }

    checkCurrentSlot() {
        const now = new Date();
        const currentHour = now.getHours();
        const currentMinute = now.getMinutes();

        // Find matching slot
        const activeSlot = this.scheduleConfig.find(item => {
            // simplified time compare
            const [sH, sM] = item.start.split(':').map(Number);
            const [eH, eM] = item.end.split(':').map(Number);
            const startVal = sH * 60 + sM;
            const endVal = eH * 60 + eM;
            const nowVal = currentHour * 60 + currentMinute;

            return nowVal >= startVal && nowVal < endVal;
        });

        if (activeSlot) {
            this.triggerPlaylist(activeSlot.playlistId);
        } else {
            console.log('No active slot for current time');
            // player.stop(); // or play default
        }
    }

    triggerPlaylist(playlistId) {
        // Load playlist file and tell player to play
        const playlistPath = path.join(__dirname, `../../playlists/${playlistId}.json`);
        if (fs.existsSync(playlistPath)) {
            const playlist = JSON.parse(fs.readFileSync(playlistPath, 'utf8'));
            // transform playlist items to full paths
            const mediaFiles = playlist.files.map(f => path.join(__dirname, '../../media', f));
            player.playPlaylist(mediaFiles);
        }
    }
}

module.exports = new Scheduler();
