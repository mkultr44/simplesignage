# Signage Player - Installation Script
# Startet automatisch mit Admin-Rechten

param(
    [switch]$Uninstall,
    [switch]$Start,
    [switch]$Stop
)

# === ADMIN-RECHTE ANFORDERN ===
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "Fordere Administrator-Rechte an..." -ForegroundColor Yellow
    
    # Alle Parameter für Neustart sammeln
    $arguments = @()
    if ($Uninstall) { $arguments += "-Uninstall" }
    if ($Start) { $arguments += "-Start" }
    if ($Stop) { $arguments += "-Stop" }
    
    $scriptPath = $MyInvocation.MyCommand.Path
    $argString = if ($arguments.Count -gt 0) { $arguments -join " " } else { "" }
    
    Start-Process powershell.exe -Verb RunAs -ArgumentList "-ExecutionPolicy Bypass -File `"$scriptPath`" $argString"
    exit
}

$ServiceName = "SignagePlayer"
$ServiceDisplayName = "Signage Video Player"
$ServiceDescription = "Spielt Videos zeitgesteuert auf Signage-Displays ab"
$Port = 8080

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ServerPath = Join-Path $ScriptDir "server.js"
$MediaPath = Join-Path $ScriptDir "media"

# Farben für Output
function Write-Success { param($msg) Write-Host $msg -ForegroundColor Green }
function Write-Info { param($msg) Write-Host $msg -ForegroundColor Cyan }
function Write-Warn { param($msg) Write-Host $msg -ForegroundColor Yellow }
function Write-Err { param($msg) Write-Host $msg -ForegroundColor Red }

# Header
Write-Host ""
Write-Host "========================================" -ForegroundColor Magenta
Write-Host "  Signage Player Installer" -ForegroundColor Magenta
Write-Host "========================================" -ForegroundColor Magenta
Write-Host ""

# Service stoppen
function Stop-SignageService {
    $service = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
    if ($service -and $service.Status -eq 'Running') {
        Write-Info "Stoppe Service..."
        Stop-Service -Name $ServiceName -Force
        Start-Sleep -Seconds 2
    }
    
    # Node-Prozesse auf dem Port beenden
    $processes = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue | 
    Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($procId in $processes) {
        Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
    }
}

# Service deinstallieren
if ($Uninstall) {
    Write-Info "Deinstalliere Signage Player..."
    Stop-SignageService
    
    if (Get-Service -Name $ServiceName -ErrorAction SilentlyContinue) {
        sc.exe delete $ServiceName | Out-Null
        Write-Success "Service entfernt."
    }
    
    # NSSM entfernen
    $nssmPath = Join-Path $ScriptDir "nssm.exe"
    if (Test-Path $nssmPath) {
        Remove-Item $nssmPath -Force
    }
    
    Write-Success "Deinstallation abgeschlossen."
    exit 0
}

# Nur stoppen
if ($Stop) {
    Stop-SignageService
    Write-Success "Service gestoppt."
    exit 0
}

# Nur starten
if ($Start) {
    Start-Service -Name $ServiceName -ErrorAction SilentlyContinue
    if ($?) {
        Write-Success "Service gestartet."
        Write-Info "Player erreichbar unter: http://localhost:$Port"
    }
    else {
        Write-Err "Fehler beim Starten des Services."
    }
    exit 0
}

# === INSTALLATION ===

# 1. Node.js prüfen
Write-Info "Prüfe Node.js..."
$nodeVersion = node --version 2>$null
if (-not $nodeVersion) {
    Write-Warn "Node.js nicht gefunden. Installiere..."
    
    # Node.js herunterladen und installieren
    $nodeInstaller = Join-Path $env:TEMP "node-setup.msi"
    Invoke-WebRequest -Uri "https://nodejs.org/dist/v20.10.0/node-v20.10.0-x64.msi" -OutFile $nodeInstaller
    Start-Process msiexec.exe -ArgumentList "/i `"$nodeInstaller`" /qn" -Wait
    
    # PATH aktualisieren
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
    
    $nodeVersion = node --version 2>$null
    if ($nodeVersion) {
        Write-Success "Node.js $nodeVersion installiert."
    }
    else {
        Write-Err "Node.js Installation fehlgeschlagen. Bitte manuell installieren: https://nodejs.org"
        exit 1
    }
}
else {
    Write-Success "Node.js $nodeVersion gefunden."
}

# 2. NPM Dependencies installieren
Write-Info "Installiere Abhängigkeiten..."
Set-Location $ScriptDir
npm install --silent
if ($LASTEXITCODE -eq 0) {
    Write-Success "Abhängigkeiten installiert."
}
else {
    Write-Err "Fehler bei npm install."
    exit 1
}

# 3. Media-Ordner erstellen
Write-Info "Erstelle Ordnerstruktur..."
$folders = @("06-12", "12-18", "18-19", "19-22")
foreach ($folder in $folders) {
    $folderPath = Join-Path $MediaPath $folder
    if (-not (Test-Path $folderPath)) {
        New-Item -ItemType Directory -Path $folderPath -Force | Out-Null
        Write-Info "  Erstellt: media\$folder"
    }
}
Write-Success "Ordnerstruktur bereit."

# 4. NSSM herunterladen (für Windows Service)
Write-Info "Bereite Service-Installation vor..."
$nssmPath = Join-Path $ScriptDir "nssm.exe"
if (-not (Test-Path $nssmPath)) {
    $nssmZip = Join-Path $env:TEMP "nssm.zip"
    $nssmExtract = Join-Path $env:TEMP "nssm-extract"
    
    Invoke-WebRequest -Uri "https://nssm.cc/release/nssm-2.24.zip" -OutFile $nssmZip
    Expand-Archive -Path $nssmZip -DestinationPath $nssmExtract -Force
    
    Copy-Item (Join-Path $nssmExtract "nssm-2.24\win64\nssm.exe") $nssmPath
    
    Remove-Item $nssmZip -Force
    Remove-Item $nssmExtract -Recurse -Force
}

# 5. Alten Service entfernen falls vorhanden
Stop-SignageService
if (Get-Service -Name $ServiceName -ErrorAction SilentlyContinue) {
    & $nssmPath remove $ServiceName confirm | Out-Null
}

# 6. Service installieren
Write-Info "Installiere Windows-Service..."
$nodePath = (Get-Command node).Source

& $nssmPath install $ServiceName "`"$nodePath`"" "`"$ServerPath`""
& $nssmPath set $ServiceName DisplayName "`"$ServiceDisplayName`""
& $nssmPath set $ServiceName Description "`"$ServiceDescription`""
& $nssmPath set $ServiceName AppDirectory "`"$ScriptDir`""
& $nssmPath set $ServiceName Start SERVICE_AUTO_START
& $nssmPath set $ServiceName AppStdout "`"$(Join-Path $ScriptDir "logs\stdout.log")`""
& $nssmPath set $ServiceName AppStderr "`"$(Join-Path $ScriptDir "logs\stderr.log")`""

# Logs-Ordner erstellen
$logsPath = Join-Path $ScriptDir "logs"
if (-not (Test-Path $logsPath)) {
    New-Item -ItemType Directory -Path $logsPath -Force | Out-Null
}

Write-Success "Service installiert."

# 7. Service starten
Write-Info "Starte Service..."
Start-Service -Name $ServiceName
Start-Sleep -Seconds 3

$service = Get-Service -Name $ServiceName
if ($service.Status -eq 'Running') {
    Write-Success "Service läuft!"
}
else {
    Write-Warn "Service konnte nicht gestartet werden. Starte manuell."
}

# Firewall-Regel
Write-Info "Konfiguriere Firewall..."
$ruleName = "Signage Player"
$existingRule = Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
if (-not $existingRule) {
    New-NetFirewallRule -DisplayName $ruleName -Direction Inbound -Protocol TCP -LocalPort $Port -Action Allow | Out-Null
    Write-Success "Firewall-Regel erstellt."
}

# Fertig
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Installation abgeschlossen!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Info "Player-URL: http://localhost:$Port"
Write-Info "Status-API: http://localhost:$Port/api/status"
Write-Host ""
Write-Info "Ordnerstruktur:"
Write-Host "  media\06-12  ->  Videos für 06:00 - 12:00 Uhr"
Write-Host "  media\12-18  ->  Videos für 12:00 - 18:00 Uhr"
Write-Host "  media\18-19  ->  Videos für 18:00 - 19:00 Uhr"
Write-Host "  media\19-22  ->  Videos für 19:00 - 22:00 Uhr"
Write-Host ""
Write-Info "Befehle:"
Write-Host "  .\install.ps1 -Stop      Service stoppen"
Write-Host "  .\install.ps1 -Start     Service starten"
Write-Host "  .\install.ps1 -Uninstall Deinstallieren"
Write-Host ""
