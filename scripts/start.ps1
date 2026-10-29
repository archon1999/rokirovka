param([switch]$Setup, [switch]$Stop)
$ErrorActionPreference = 'Stop'
$chessRoot = Split-Path -Parent $PSScriptRoot
$chessBackend = Join-Path $chessRoot 'backend'
$chessFrontend = Join-Path $chessRoot 'frontend'
$chessOutput = Join-Path $chessRoot 'output'
$chessPython = Join-Path $chessBackend '.venv\Scripts\python.exe'
New-Item -ItemType Directory -Force -Path $chessOutput | Out-Null

if ($Stop) {
    foreach ($chessPort in @(8026, 5186)) {
        $chessListener = Get-NetTCPConnection -State Listen -LocalPort $chessPort -ErrorAction SilentlyContinue
        foreach ($chessPid in @($chessListener.OwningProcess | Select-Object -Unique)) {
            $chessProcess = Get-CimInstance Win32_Process -Filter "ProcessId = $chessPid" -ErrorAction SilentlyContinue
            if ($chessProcess -and $chessProcess.CommandLine.Contains($chessRoot)) {
                Stop-Process -Id $chessPid
                Write-Output "Stopped Rokirovka listener on $chessPort."
            }
        }
    }
    exit
}

foreach ($chessPort in @(8026, 5186)) {
    $chessListeners = Get-NetTCPConnection -State Listen -LocalPort $chessPort -ErrorAction SilentlyContinue
    foreach ($chessPid in @($chessListeners.OwningProcess | Select-Object -Unique)) {
        $chessProcess = Get-CimInstance Win32_Process -Filter "ProcessId = $chessPid" -ErrorAction SilentlyContinue
        if (-not $chessProcess -or -not $chessProcess.CommandLine -or -not $chessProcess.CommandLine.Contains($chessRoot)) {
            throw "Port $chessPort belongs to another application. Free this port before starting Rokirovka."
        }
    }
}

if ($Setup) {
    if (-not (Test-Path -LiteralPath $chessPython)) {
        & python -m venv (Join-Path $chessBackend '.venv')
        if ($LASTEXITCODE -ne 0) { throw 'Virtual environment setup failed.' }
    }
    & $chessPython -m pip install -r (Join-Path $chessBackend 'requirements-dev.txt')
    if ($LASTEXITCODE -ne 0) { throw 'Python dependency installation failed.' }
    Push-Location $chessFrontend
    try { & npm.cmd ci; if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' } } finally { Pop-Location }
    Push-Location $chessBackend
    try {
        foreach ($chessCommand in @('migrate', 'seed_academy', 'seed_archive', 'seed_studies', 'collectstatic')) {
            $chessArguments = @('manage.py', $chessCommand)
            if ($chessCommand -in @('migrate', 'collectstatic')) { $chessArguments += '--noinput' }
            & $chessPython @chessArguments
            if ($LASTEXITCODE -ne 0) { throw "$chessCommand failed." }
        }
        if (-not (Get-ChildItem -LiteralPath 'engines' -Recurse -Filter '*.exe' -ErrorAction SilentlyContinue)) {
            & $chessPython manage.py install_engine --release sf_19
            if ($LASTEXITCODE -ne 0) { throw 'Stockfish setup failed.' }
        }
    } finally { Pop-Location }
}

if (-not (Test-Path -LiteralPath $chessPython) -or -not (Test-Path -LiteralPath (Join-Path $chessFrontend 'node_modules'))) {
    throw 'Run ./scripts/start.ps1 -Setup first.'
}

$chessBackendListener = Get-NetTCPConnection -State Listen -LocalPort 8026 -ErrorAction SilentlyContinue
if (-not $chessBackendListener) {
    $chessManage = Join-Path $chessBackend 'manage.py'
    Start-Process -FilePath $chessPython -ArgumentList @("`"$chessManage`"",'runserver','127.0.0.1:8026','--noreload') -WorkingDirectory $chessBackend -WindowStyle Hidden -RedirectStandardOutput (Join-Path $chessOutput 'backend.log') -RedirectStandardError (Join-Path $chessOutput 'backend-error.log') | Out-Null
}
$chessFrontendListener = Get-NetTCPConnection -State Listen -LocalPort 5186 -ErrorAction SilentlyContinue
if (-not $chessFrontendListener) {
    $chessNode = (Get-Command node).Source
    $chessVite = Join-Path $chessFrontend 'node_modules\vite\bin\vite.js'
    Start-Process -FilePath $chessNode -ArgumentList @("`"$chessVite`"",'--host','127.0.0.1','--port','5186','--strictPort') -WorkingDirectory $chessFrontend -WindowStyle Hidden -RedirectStandardOutput (Join-Path $chessOutput 'frontend.log') -RedirectStandardError (Join-Path $chessOutput 'frontend-error.log') | Out-Null
}
for ($chessTry = 0; $chessTry -lt 20; $chessTry++) {
    try {
        $chessHealth = Invoke-RestMethod -Uri 'http://127.0.0.1:8026/api/health/' -TimeoutSec 2
        $chessFrontPage = Invoke-WebRequest -Uri 'http://127.0.0.1:5186/' -TimeoutSec 2
        if ($chessHealth.application -eq 'rokirovka' -and $chessHealth.database -eq 'connected' -and $chessFrontPage.StatusCode -eq 200 -and $chessFrontPage.Content.Contains('Rokirovka')) {
            Write-Output 'Rokirovka: http://127.0.0.1:5186'
            Write-Output 'API: http://127.0.0.1:8026/api/health/'
            exit
        }
    } catch { }
    Start-Sleep -Milliseconds 300
}
throw 'Rokirovka did not become ready. Inspect output/backend-error.log and output/frontend-error.log.'
