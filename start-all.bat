@echo off
rem -------------------------------------------------
rem  Start the AI-Evaluation stack (Full: Docker + Backend + Celery + Frontend)
rem -------------------------------------------------

rem 1. Bring up Docker services (MongoDB & Redis)
echo Starting Docker containers (MongoDB & Redis)...
docker-compose up -d mongodb redis

rem 2. Wait a moment for containers to be healthy
timeout /t 5 /nobreak

rem 3. Launch the FastAPI backend (uvicorn) in a new console window
echo Starting FastAPI backend...
start "Backend - FastAPI" cmd /k "cd /d %~dp0backend && call venv\Scripts\activate.bat && uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

rem 4. Launch Celery worker in a new console window
echo Starting Celery worker...
start "Celery Worker" cmd /k "cd /d %~dp0backend && call venv\Scripts\activate.bat && celery -A app.core.celery_app worker --loglevel=info --concurrency=4"

rem 5. Launch the Vite/React frontend in a new console window
echo Starting frontend (Vite)...
start "Frontend - Vite" cmd /k "cd /d %~dp0frontend && npm run dev"

rem -------------------------------------------------
echo All services launched!
echo   Backend:  http://127.0.0.1:8000
echo   Frontend: http://localhost:3002
echo   Celery:   Running as background worker
echo -------------------------------------------------
