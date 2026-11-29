$Host.UI.RawUI.WindowTitle = "GRAMI LAUNCHER"

Write-Host ""
Write-Host "========================================"
Write-Host "        GRAMI - RUNWAY DEMO"
Write-Host "========================================"
Write-Host ""

Write-Host "[1/2] Starting Grami Backend..."

Start-Process powershell -ArgumentList `
"-NoExit", `
"-Command", `
"cd 'D:\Germi\backend'; if (Test-Path '.\venv\Scripts\Activate.ps1') { .\venv\Scripts\Activate.ps1 }; python -m uvicorn app.main:app --reload"

Start-Sleep -Seconds 3

Write-Host "[2/2] Starting Grami Frontend..."

Start-Process powershell -ArgumentList `
"-NoExit", `
"-Command", `
"cd 'D:\Germi\frontend'; npm run dev"

Start-Sleep -Seconds 4

Write-Host ""
Write-Host "Opening Grami..."
Write-Host ""

Start-Process "http://localhost:5173/"

Write-Host "========================================"
Write-Host "GRAMI STARTED"
Write-Host ""
Write-Host "Home:       http://localhost:5173/"
Write-Host "Customer:   http://localhost:5173/customer"
Write-Host "Shopkeeper: http://localhost:5173/shop"
Write-Host "Rider:      http://localhost:5173/rider"
Write-Host "Admin:      http://localhost:5173/admin"
Write-Host "API Docs:   http://127.0.0.1:8000/docs"
Write-Host "========================================"
Write-Host ""
