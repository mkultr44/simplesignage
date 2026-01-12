# Signage Player - Deinstallation Script
# Startet automatisch mit Admin-Rechten

# === ADMIN-RECHTE ANFORDERN ===
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "Fordere Administrator-Rechte an..." -ForegroundColor Yellow
    $scriptPath = $MyInvocation.MyCommand.Path
    Start-Process powershell.exe -Verb RunAs -ArgumentList "-ExecutionPolicy Bypass -File `"$scriptPath`""
    exit
}

$ServiceName = "SignagePlayer"
$Port = 8080
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

# Farben
function Write-Success { param($msg) Write-Host $msg -ForegroundColor Green }
function Write-Info { param($msg) Write-Host $msg -ForegroundColor Cyan }
function Write-Warn { param($msg) Write-Host $msg -ForegroundColor Yellow }

# Header
Write-Host ""
Write-Host "========================================" -ForegroundColor Red
Write-Host "  Signage Player Deinstallation" -ForegroundColor Red
Write-Host "========================================" -ForegroundColor Red
Write-Host ""

# 1. Service stoppen
Write-Info "Stoppe Service..."
$service = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($service) {
    if ($service.Status -eq 'Running') {
        Stop-Service -Name $ServiceName -Force
        Start-Sleep -Seconds 2
    }
    Write-Success "Service gestoppt."
}
else {
    Write-Warn "Service nicht gefunden."
}

# 2. Node-Prozesse auf Port beenden
$processes = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue | 
Select-Object -ExpandProperty OwningProcess -Unique
foreach ($procId in $processes) {
    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
}

# 3. Service entfernen
Write-Info "Entferne Service..."
$nssmPath = Join-Path $ScriptDir "nssm.exe"
if (Test-Path $nssmPath) {
    & $nssmPath remove $ServiceName confirm 2>$null
}
elseif (Get-Service -Name $ServiceName -ErrorAction SilentlyContinue) {
    sc.exe delete $ServiceName | Out-Null
}
Write-Success "Service entfernt."

# 4. NSSM entfernen
if (Test-Path $nssmPath) {
    Remove-Item $nssmPath -Force
    Write-Success "NSSM entfernt."
}

# 5. Firewall-Regel entfernen
Write-Info "Entferne Firewall-Regel..."
$ruleName = "Signage Player"
$existingRule = Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
if ($existingRule) {
    Remove-NetFirewallRule -DisplayName $ruleName
    Write-Success "Firewall-Regel entfernt."
}

# 6. Logs-Ordner entfernen (optional)
$logsPath = Join-Path $ScriptDir "logs"
if (Test-Path $logsPath) {
    Remove-Item $logsPath -Recurse -Force
    Write-Success "Logs entfernt."
}

# Fertig
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Deinstallation abgeschlossen!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Info "Folgende Dateien wurden NICHT entfernt:"
Write-Host "  - index.html, server.js, package.json"
Write-Host "  - media/ Ordner mit Videos"
Write-Host "  - node_modules/"
Write-Host ""
Write-Warn "Zum vollständigen Entfernen: Lösche den gesamten Ordner manuell."
Write-Host ""

Read-Host "Drücke Enter zum Beenden"
