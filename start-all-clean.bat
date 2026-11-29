@echo off
rem -------------------------------------------------
rem  Start the AI-Evaluation stack via Docker Compose
rem  (MongoDB + Redis + Backend + Celery + Frontend)
rem -------------------------------------------------

rem Change to the directory where this script resides
cd /d "%~dp0"

echo Stopping any existing containers (if any)...
docker-compose down

echo Building and starting all containers...
docker-compose up -d --build

echo.
echo All services started!
echo   Frontend: http://localhost:3000
echo   Backend:  http://localhost:8000
echo   API Docs: http://localhost:8000/docs
echo -------------------------------------------------
echo To view logs:
echo   docker-compose logs -f backend
echo   docker-compose logs -f celery_worker
echo -------------------------------------------------
