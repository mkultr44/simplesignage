# Port-Manager - Zeigt Services auf Netzwerk-Ports
# Startet automatisch mit Admin-Rechten

# === ADMIN-RECHTE ANFORDERN ===
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "Fordere Administrator-Rechte an..." -ForegroundColor Yellow
    $scriptPath = $MyInvocation.MyCommand.Path
    Start-Process powershell.exe -Verb RunAs -ArgumentList "-ExecutionPolicy Bypass -File `"$scriptPath`""
    exit
}

function Show-Menu {
    Clear-Host
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "  Port-Manager - Services auf Ports" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""

    # Alle lauschenden TCP-Verbindungen abrufen
    $connections = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | 
    Where-Object { $_.LocalAddress -eq "0.0.0.0" -or $_.LocalAddress -eq "::" } |
    Sort-Object LocalPort -Unique

    $global:portList = @()
    $index = 1

    Write-Host " Nr.  Port    Prozess                    PID" -ForegroundColor Yellow
    Write-Host " ---  ----    -------                    ---" -ForegroundColor Yellow

    foreach ($conn in $connections) {
        $process = Get-Process -Id $conn.OwningProcess -ErrorAction SilentlyContinue
        $processName = if ($process) { $process.ProcessName } else { "Unbekannt" }
        
        # Service-Name ermitteln
        $service = Get-WmiObject Win32_Service -Filter "ProcessId=$($conn.OwningProcess)" -ErrorAction SilentlyContinue | Select-Object -First 1
        $serviceName = if ($service) { $service.Name } else { "" }
        
        $displayName = if ($serviceName) { "$processName ($serviceName)" } else { $processName }
        
        $global:portList += @{
            Index       = $index
            Port        = $conn.LocalPort
            ProcessId   = $conn.OwningProcess
            ProcessName = $processName
            ServiceName = $serviceName
        }
        
        $portStr = $conn.LocalPort.ToString().PadRight(7)
        $nameStr = $displayName.PadRight(26)
        
        # Wichtige Ports hervorheben
        $color = "White"
        if ($conn.LocalPort -eq 80) { $color = "Red" }
        elseif ($conn.LocalPort -eq 443) { $color = "Red" }
        elseif ($conn.LocalPort -lt 1024) { $color = "Yellow" }
        
        Write-Host " [$index]".PadRight(6) -NoNewline -ForegroundColor Green
        Write-Host "$portStr $nameStr $($conn.OwningProcess)" -ForegroundColor $color
        
        $index++
    }

    Write-Host ""
    Write-Host " [0]  Beenden" -ForegroundColor Gray
    Write-Host ""
}

function Stop-SelectedProcess {
    param($selection)
    
    $item = $global:portList | Where-Object { $_.Index -eq $selection }
    
    if (-not $item) {
        Write-Host "Ungültige Auswahl!" -ForegroundColor Red
        return
    }
    
    Write-Host ""
    Write-Host "Ausgewählt: Port $($item.Port) - $($item.ProcessName) (PID: $($item.ProcessId))" -ForegroundColor Yellow
    Write-Host ""
    
    # Optionen anzeigen
    Write-Host "[1] Prozess beenden (kill)" -ForegroundColor Cyan
    if ($item.ServiceName) {
        Write-Host "[2] Service stoppen" -ForegroundColor Cyan
        Write-Host "[3] Service deaktivieren (+ stoppen)" -ForegroundColor Cyan
        Write-Host "[4] Service deinstallieren" -ForegroundColor Red
    }
    Write-Host "[0] Abbrechen" -ForegroundColor Gray
    Write-Host ""
    
    $action = Read-Host "Aktion wählen"
    
    switch ($action) {
        "1" {
            Write-Host "Beende Prozess..." -ForegroundColor Yellow
            Stop-Process -Id $item.ProcessId -Force -ErrorAction SilentlyContinue
            Write-Host "Prozess beendet!" -ForegroundColor Green
        }
        "2" {
            if ($item.ServiceName) {
                Write-Host "Stoppe Service..." -ForegroundColor Yellow
                Stop-Service -Name $item.ServiceName -Force -ErrorAction SilentlyContinue
                Write-Host "Service gestoppt!" -ForegroundColor Green
            }
        }
        "3" {
            if ($item.ServiceName) {
                Write-Host "Deaktiviere Service..." -ForegroundColor Yellow
                Stop-Service -Name $item.ServiceName -Force -ErrorAction SilentlyContinue
                Set-Service -Name $item.ServiceName -StartupType Disabled
                Write-Host "Service deaktiviert!" -ForegroundColor Green
            }
        }
        "4" {
            if ($item.ServiceName) {
                $confirm = Read-Host "Service '$($item.ServiceName)' wirklich deinstallieren? (j/n)"
                if ($confirm -eq "j") {
                    Write-Host "Deinstalliere Service..." -ForegroundColor Yellow
                    Stop-Service -Name $item.ServiceName -Force -ErrorAction SilentlyContinue
                    sc.exe delete $item.ServiceName | Out-Null
                    Write-Host "Service deinstalliert!" -ForegroundColor Green
                }
            }
        }
        default {
            Write-Host "Abgebrochen." -ForegroundColor Gray
        }
    }
    
    Start-Sleep -Seconds 2
}

# Hauptschleife
while ($true) {
    Show-Menu
    
    $input = Read-Host "Nummer eingeben"
    
    if ($input -eq "0" -or $input -eq "") {
        Write-Host "Beende..." -ForegroundColor Gray
        break
    }
    
    $num = 0
    if ([int]::TryParse($input, [ref]$num)) {
        Stop-SelectedProcess -selection $num
    }
    else {
        Write-Host "Ungültige Eingabe!" -ForegroundColor Red
        Start-Sleep -Seconds 1
    }
}
