<#
Automasi setup & run lokal untuk project System-PT.
Langkah yang dilakukan:
- Periksa `go` terpasang
- Backup dan set `.env` ke `DB_TYPE=sqlite` + `DB_DSN=./spareparts.db`
- Deteksi Chrome/Edge dan set `CHROME_PATH` (session + user)
- Jalankan `go test -v ./...`
- Jalankan migrasi `go run ./cmd/migrate` (jika ada)
- Jalankan server `go run ./cmd/server` di proses terpisah
- Buka browser ke `http://localhost:<PORT>`

Jalankan: buka PowerShell (bukan PS ISE) sebagai user biasa, lalu:
    cd <path-ke-repo>
    .\scripts\run_local.ps1
#>

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function FailExit($msg) {
    Write-Host "ERROR: $msg" -ForegroundColor Red
    exit 1
}

function Get-EnvFile($path) {
    $envMap = @{}
    if (-not (Test-Path $path)) {
        return $envMap
    }
    foreach ($line in Get-Content $path) {
        $trimmed = $line.Trim()
        if (-not $trimmed -or $trimmed.StartsWith('#')) { continue }
        if ($trimmed -match '^(?<key>[^=]+)=(?<value>.*)$') {
            $envMap[$matches['key']] = $matches['value']
        }
    }
    return $envMap
}

function Remove-OldLogs($backendRoot) {
    $cleanupPatterns = @(
        'run_local_server.log',
        'run_local_server.stdout.log',
        'run_local_server.stderr.log',
        'backend_server_debug.txt'
    )
    foreach ($pattern in $cleanupPatterns) {
        Get-ChildItem -Path $backendRoot -Filter $pattern -File -ErrorAction SilentlyContinue | Where-Object {
            $_.LastWriteTime -lt (Get-Date).AddDays(-14)
        } | Remove-Item -Force -ErrorAction SilentlyContinue
    }
}

# 1. Check go
try {
    $goVersion = & go version 2>$null
}
catch {
    FailExit "Go tidak ditemukan. Install Go (versi >=1.24) dan pastikan ada di PATH."
}
Write-Host "Found: $goVersion"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$deployDir = Split-Path -Parent $scriptDir
$repoRoot = Split-Path -Parent $deployDir
$backendRoot = Join-Path $repoRoot 'backend'
Write-Host "Repo root: $repoRoot"
Write-Host "Backend root: $backendRoot"

if (-not (Test-Path $backendRoot)) {
    FailExit "Folder backend tidak ditemukan di $repoRoot. Jalankan skrip dari repo root yang berisi folder backend dan deploy."
}

# 2. Ensure .env set to sqlite in backend
$envPath = Join-Path $backendRoot '.env'
if (-not (Test-Path $envPath)) {
    Write-Host ".env tidak ditemukan di $backendRoot, membuat file default..."
    @"
DB_TYPE=sqlite
DB_DSN=./spareparts.db
PORT=8080
ENV=development
RUN_AUTOMIGRATE=true
"@ | Out-File -Encoding utf8NoBOM $envPath
}

# Backup
$backup = "$envPath.bak.$((Get-Date).ToString('yyyyMMddHHmmss'))"
Copy-Item $envPath $backup
Write-Host ".env dibackup ke $backup"

# Read and replace
$content = Get-Content $envPath -Raw
if ($content -match 'DB_TYPE=') {
    $content = $content -replace 'DB_TYPE=.*', 'DB_TYPE=sqlite'
}
else {
    $content += "`nDB_TYPE=sqlite"
}
if ($content -notmatch 'DB_DSN=') {
    $content += "`nDB_DSN=./spareparts.db"
}
else {
    $content = $content -replace 'DB_DSN=.*', 'DB_DSN=./spareparts.db'
}
if ($content -match 'PORT=') {
    $content = $content -replace 'PORT=.*', 'PORT=8080'
}
else {
    $content += "`nPORT=8080"
}
if ($content -match 'ENV=') {
    $content = $content -replace 'ENV=.*', 'ENV=development'
}
else {
    $content += "`nENV=development"
}
if ($content -match 'RUN_AUTOMIGRATE=') {
    $content = $content -replace 'RUN_AUTOMIGRATE=.*', 'RUN_AUTOMIGRATE=true'
}
else {
    $content += "`nRUN_AUTOMIGRATE=true"
}
if ($content -notmatch 'MASTER_ENCRYPTION_KEY=') {
    $masterKey = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
    $content += "`nMASTER_ENCRYPTION_KEY=$masterKey"
}
if ($content -notmatch 'JWT_SECRET=') {
    $jwtSecret = [Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
    $content += "`nJWT_SECRET=$jwtSecret"
}
if ($content -notmatch 'CSRF_SECRET=') {
    $csrfSecret = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
    $content += "`nCSRF_SECRET=$csrfSecret"
}
Set-Content -Path $envPath -Value $content -Encoding utf8
Write-Host ".env diperbarui untuk menggunakan SQLite dan mengisi secret default jika belum ada"

# 3. Detect Chrome/Edge
$chromeCandidates = @(
    $env:CHROME_PATH,
    $env:EDGE_PATH,
    'C:\Program Files\Google\Chrome\Application\chrome.exe',
    'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
    'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
    'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
) | Where-Object { $_ -and $_ -ne '' }
$foundBrowser = $null
foreach ($c in $chromeCandidates) {
    if (Test-Path $c) { $foundBrowser = $c; break }
}
if ($foundBrowser) {
    Write-Host "Found browser executable: $foundBrowser"
    # set for current session
    $env:CHROME_PATH = $foundBrowser
    # set env user-level so subsequent processes see it (requires new session normally)
    setx CHROME_PATH "$foundBrowser" | Out-Null
    Write-Host "CHROME_PATH environment variable set (user-level)"
}
else {
    Write-Host "Browser executable (Chrome/Edge) tidak ditemukan otomatis. Jika PDF rendering diperlukan, install Chrome/Edge atau set CHROME_PATH." -ForegroundColor Yellow
}

# 4. Run tests
Write-Host "Menjalankan: go test -v ./..."
$test = Start-Process -FilePath go -ArgumentList 'test', '-v', './...' -WorkingDirectory $backendRoot -NoNewWindow -Wait -PassThru
if ($test.ExitCode -ne 0) {
    FailExit "go test gagal. Periksa output di atas."
}
Write-Host "go test sukses"

# 5. Run migration if available
$migrateMain = Join-Path $backendRoot 'cmd\migrate\main.go'
if (Test-Path $migrateMain) {
    Write-Host "Menjalankan migrasi: go run ./cmd/migrate"
    $m = Start-Process -FilePath go -ArgumentList 'run', './cmd/migrate' -WorkingDirectory $backendRoot -NoNewWindow -Wait -PassThru
    if ($m.ExitCode -ne 0) {
        Write-Host "Migrasi gagal (non-fatal). Lanjut mencoba menjalankan server." -ForegroundColor Yellow
    }
    else {
        Write-Host "Migrasi selesai"
    }
}
else {
    Write-Host "Tidak ada migrasi (cmd/migrate not found), lanjut..."
}

# 6. Start server in background process
$port = 8080
# try to read PORT from .env
try {
    $envLines = Get-Content $envPath
    foreach ($L in $envLines) {
        if ($L -match '^PORT=(\d+)') { $port = [int]$matches[1]; break }
    }
}
catch {}

# Load env into current process so child process inherits it
$envMap = Get-EnvFile $envPath
foreach ($key in $envMap.Keys) {
    Set-Item -Path "Env:$key" -Value $envMap[$key]
}

Remove-OldLogs $backendRoot
$serverLogPath = Join-Path $backendRoot 'run_local_server.log'
if (Test-Path $serverLogPath) { Remove-Item $serverLogPath -Force }

$hostUrl = "http://localhost:$port/"
Write-Host "Membuka browser ke $hostUrl"
Start-Process $hostUrl | Out-Null

Write-Host "Menjalankan server: go run ./cmd/server (port $port)"
Set-Location $backendRoot
& go run ./cmd/server 2>&1 | Tee-Object -FilePath $serverLogPath

Write-Host "Server telah berhenti. Log output tersedia di: $serverLogPath"

