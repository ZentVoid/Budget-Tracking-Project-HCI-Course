@echo off
cd /d "%~dp0"
echo Starting BudgetWise REST API (port 3000)...
start "BudgetWise API" cmd /k "cd /d "%~dp0server" && npx json-server --watch db.json --port 3000"
timeout /t 2 /nobreak >nul
echo Starting Angular App (port 4200)...
call ng serve --open
