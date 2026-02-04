#!/bin/bash
# ================================================================
# SignagePi Installation Script
# Raspberry Pi 4B Digital Signage Player
# ================================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[SignagePi]${NC} $1"; }
warn() { echo -e "${YELLOW}[Warning]${NC} $1"; }
error() { echo -e "${RED}[Error]${NC} $1"; exit 1; }

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    error "Bitte als root ausführen: sudo ./install.sh"
fi

INSTALL_DIR="/opt/signagepi"
SERVICE_USER=${SUDO_USER:-pi}

log "SignagePi Installation gestartet..."
log "Installation nach: $INSTALL_DIR"
log "Service User: $SERVICE_USER"

# ================================================================
# System Update
# ================================================================
log "System-Pakete werden aktualisiert..."
apt-get update -y

# ================================================================
# Install Node.js (LTS)
# ================================================================
if ! command -v node &> /dev/null; then
    log "Node.js wird installiert..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
else
    NODE_VERSION=$(node -v)
    log "Node.js bereits installiert: $NODE_VERSION"
fi

# ================================================================
# Install MPV (Media Player)
# ================================================================
if ! command -v mpv &> /dev/null; then
    log "MPV Player wird installiert..."
    apt-get install -y mpv
else
    log "MPV bereits installiert"
fi

# ================================================================
# Install additional dependencies
# ================================================================
log "Zusätzliche Abhängigkeiten werden installiert..."
apt-get install -y ffmpeg

# ================================================================
# Copy application files
# ================================================================
log "Anwendungsdateien werden kopiert..."
mkdir -p $INSTALL_DIR
cp -r . $INSTALL_DIR/
chown -R $SERVICE_USER:$SERVICE_USER $INSTALL_DIR

# ================================================================
# Install npm dependencies
# ================================================================
log "Server-Abhängigkeiten werden installiert..."
cd $INSTALL_DIR/server
sudo -u $SERVICE_USER npm install --production

log "Client-Abhängigkeiten werden installiert..."
cd $INSTALL_DIR/client
sudo -u $SERVICE_USER npm install

log "Client wird gebaut..."
sudo -u $SERVICE_USER npm run build

# ================================================================
# Create directories
# ================================================================
log "Verzeichnisse werden erstellt..."
mkdir -p $INSTALL_DIR/media
mkdir -p $INSTALL_DIR/playlists
chown -R $SERVICE_USER:$SERVICE_USER $INSTALL_DIR/media
chown -R $SERVICE_USER:$SERVICE_USER $INSTALL_DIR/playlists

# ================================================================
# Create systemd service for SignagePi Server
# ================================================================
log "Systemd Service wird erstellt..."

cat > /etc/systemd/system/signagepi.service << EOF
[Unit]
Description=SignagePi Digital Signage Server
After=network.target

[Service]
Type=simple
User=$SERVICE_USER
WorkingDirectory=$INSTALL_DIR/server
ExecStart=/usr/bin/node src/index.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production
Environment=PORT=3000

[Install]
WantedBy=multi-user.target
EOF

# ================================================================
# Configure autologin and autostart for fullscreen player
# ================================================================
log "Autologin wird konfiguriert..."

# For Raspberry Pi OS Lite with X11
mkdir -p /etc/systemd/system/getty@tty1.service.d
cat > /etc/systemd/system/getty@tty1.service.d/autologin.conf << EOF
[Service]
ExecStart=
ExecStart=-/sbin/agetty --autologin $SERVICE_USER --noclear %I \$TERM
EOF

# Create .xinitrc for fullscreen mpv
XINITRC_PATH="/home/$SERVICE_USER/.xinitrc"
cat > $XINITRC_PATH << 'EOF'
#!/bin/bash
xset -dpms
xset s off
xset s noblank

# Wait for SignagePi server to start
sleep 5

# Keep X running - mpv is controlled by the server
while true; do
    sleep 60
done
EOF
chown $SERVICE_USER:$SERVICE_USER $XINITRC_PATH
chmod +x $XINITRC_PATH

# Auto-start X on login
BASH_PROFILE="/home/$SERVICE_USER/.bash_profile"
if ! grep -q "startx" $BASH_PROFILE 2>/dev/null; then
    cat >> $BASH_PROFILE << 'EOF'
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
    startx
fi
EOF
    chown $SERVICE_USER:$SERVICE_USER $BASH_PROFILE
fi

# ================================================================
# Enable and start services
# ================================================================
log "Services werden aktiviert..."
systemctl daemon-reload
systemctl enable signagepi.service
systemctl start signagepi.service

# ================================================================
# Configure boot settings for performance
# ================================================================
log "Boot-Konfiguration wird optimiert..."

# Enable KMS overlay for hardware acceleration (if not set)
CONFIG_TXT="/boot/config.txt"
if [ -f "$CONFIG_TXT" ]; then
    # Ensure GPU memory is sufficient for 4K
    if ! grep -q "gpu_mem=256" $CONFIG_TXT; then
        echo "gpu_mem=256" >> $CONFIG_TXT
    fi
    
    # Enable 4K output
    if ! grep -q "hdmi_enable_4kp60=1" $CONFIG_TXT; then
        echo "hdmi_enable_4kp60=1" >> $CONFIG_TXT
    fi
fi

# ================================================================
# Installation complete
# ================================================================
echo ""
log "========================================"
log "  SignagePi Installation abgeschlossen!"
log "========================================"
echo ""
log "Web-Interface: http://$(hostname -I | awk '{print $1}'):3000"
log "Service Status: systemctl status signagepi"
echo ""
log "Befehle:"
log "  Starten:   sudo systemctl start signagepi"
log "  Stoppen:   sudo systemctl stop signagepi"
log "  Neustart:  sudo systemctl restart signagepi"
log "  Logs:      journalctl -u signagepi -f"
echo ""
warn "Ein Neustart wird empfohlen: sudo reboot"
echo ""
