# BITE AI - Manual Start Backend
# Run this in backend directory

Write-Host "Starting Backend Server..." -ForegroundColor Cyan
Write-Host ""

# Activate virtual environment
if (Test-Path "venv\Scripts\Activate.ps1") {
    .\venv\Scripts\Activate.ps1
    Write-Host "✓ Virtual environment activated" -ForegroundColor Green
} else {
    Write-Host "✗ Virtual environment not found. Run quick_start.ps1 first." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host "   BITE AI Backend Server" -ForegroundColor Green
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "URL: http://localhost:8000" -ForegroundColor Yellow
Write-Host "API: http://localhost:8000/api" -ForegroundColor Yellow
Write-Host "Admin: http://localhost:8000/admin" -ForegroundColor Yellow
Write-Host ""
Write-Host "Press Ctrl+C to stop" -ForegroundColor Gray
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

python manage.py runserver
