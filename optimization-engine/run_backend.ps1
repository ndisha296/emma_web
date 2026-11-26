# EMMA Google OR-Tools Backend Runner
$ErrorActionPreference = "Continue"

Write-Host "========================================================" -ForegroundColor Green
Write-Host " Starting EMMA Google OR-Tools Optimization Backend... " -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green

# 1. Locate Python
$PythonPaths = @(
    "$env:LOCALAPPDATA\Python\pythoncore-3.14-64\python.exe",
    "$env:LOCALAPPDATA\Python\bin\python.exe",
    "$env:LOCALAPPDATA\Programs\Python\Python311\python.exe",
    "python.exe"
)

$PythonExe = $null
foreach ($path in $PythonPaths) {
    if (Test-Path $path) {
        $PythonExe = $path
        break
    }
}

if (-not $PythonExe) {
    $cmd = Get-Command python -ErrorAction SilentlyContinue
    if ($cmd) { $PythonExe = $cmd.Source }
}

if (-not $PythonExe) {
    Write-Host "Python not found. Please install Python 3.10+ from python.org." -ForegroundColor Red
    exit 1
}

Write-Host "Using Python: $PythonExe" -ForegroundColor Cyan
& $PythonExe --version

# Add to current process Path
$PythonDir = Split-Path $PythonExe
$env:PATH = "$PythonDir;$PythonDir\Scripts;$env:PATH"

# Run test
Write-Host "`nVerifying Google OR-Tools..." -ForegroundColor Yellow
& $PythonExe test_ortools.py

# Launch FastAPI
Write-Host "`nLaunching FastAPI Uvicorn Server at http://localhost:8000 ..." -ForegroundColor Green
& $PythonExe -m uvicorn app.main:app --reload --port 8000 --host 0.0.0.0
