# 🎓 AI-Powered Answer Sheet Evaluation System

## Quick Start (One Command)

We added a ready‑to‑run **Windows batch script** that starts everything you need for development:

```bat
:: start-all.bat – run from the project root
:: -------------------------------------------------
:: 1️⃣ Start MongoDB & Redis (Docker)
docker-compose up -d mongodb redis

:: 2️⃣ Activate Python virtual environment and launch backend services
cd backend
..\\.venv\\Scripts\\Activate.ps1
start powershell -NoExit -Command "python -m uvicorn app.main:app --reload"
start powershell -NoExit -Command "python -m celery -A app.core.celery_app.celery worker --loglevel=info --pool=solo"
cd ..

:: 3️⃣ Launch the frontend UI (Vite)
cd frontend
npm run dev
```

Save this file as **`start-all.bat`** in the project root and simply double‑click it. It will:
- Bring up Docker containers for MongoDB and Redis.
- Activate the backend virtual environment, start the FastAPI server and Celery worker in separate PowerShell windows.
- Launch the Vite dev server for the React UI.

You can then open the UI at the displayed local URL (e.g., `http://localhost:3004`).

---

## Existing Scripts

The `frontend/package.json` already contains a convenient shortcut:
```json
"scripts": {
  "dev": "vite",
  "start": "npm run dev",
  "build": "vite build",
  "preview": "vite preview"
}
```
Run it with:
```bash
npm run start
```

---

## Detailed Development Steps (if you prefer manual control)

### 1️⃣ Databases (Docker)
```powershell
docker-compose up -d mongodb redis
```

### 2️⃣ Backend Setup
```powershell
cd backend
# Activate virtual environment (adjust path if different)
..\\.venv\\Scripts\\Activate.ps1
# Clean & seed DB (optional)
python scripts/clean_db.py
python scripts/init_db.py
# Run FastAPI server
python -m uvicorn app.main:app --reload
# In another terminal, start Celery worker (Windows needs --pool=solo)
python -m celery -A app.core.celery_app.celery worker --loglevel=info --pool=solo
```

### 3️⃣ Frontend UI
```powershell
cd frontend
npm install   # only first time
npm run dev
```

---

## 🎯 Default Accounts (after DB seed)
- **Admin** – `admin@demo.edu` / `Admin@123`
- **Teacher** – `teacher@demo.edu` / `Teacher@123`
- **Student** – `student@demo.edu` / `Student@123`
- **Parent** – `parent@demo.edu` / `Parent@123`

---

## 📦 Project Structure
```
AI-Eval-System/
├─ backend/   # FastAPI, Celery, MongoDB models
├─ frontend/  # React + Vite UI
├─ docker-compose.yml  # MongoDB & Redis containers
├─ start-all.bat  # One‑click dev start (Windows)
└─ README.md   # (this file)
```

---

## 📜 License
MIT – see `LICENSE`.

*Built with ❤️ by the AI Evaluation Team*


![Version](https://img.shields.io/badge/version-1.2.0-blue.svg)
![Build](https://img.shields.io/badge/build-passing-success.svg)
![AI](https://img.shields.io/badge/AI-Gemini%202.5%20Flash-orange.svg)

A state-of-the-art, production-ready web application designed for educational institutions. This system streamlines the grading process by leveraging cutting-edge Large Language Models (LLMs) and Semantic Analysis to evaluate student answer sheets with human-like precision.

## ✅ Enterprise Edition Update
The project has transitioned from a prototype into a fully functioning, enterprise-ready platform.

### Completed Features & Enhancements
- **Multi-Provider AI Fallback System**: Unified provider abstraction layer combining Gemini 2.5 Flash and Groq Cloud (Llama 3.1) with 15-second failover thresholds and local similarity backup.
- **3D Interactive Landing Page**: Responsive full-screen React Three Fiber Canvas with particle fields, mouse-parallax tilt, and scroll-linked core deconstruction.
- **AI-Suggested Remedial Study Planner**: Dynamically aggregates test/sessional scores, identifies weak concepts (score < 60%), and compiles structured Markdown study roadmaps for students.
- **Teacher Audio Feedback Annotations**: Enables teachers to attach voice notes to student answers with native playbacks on the Student Dashboard.
- **Evaluation Discrepancy Analyzer & Dean Audit Panel**: Highlights evaluator manual overrides that deviate significantly from AI marking recommendations.
- **Handwritten Answer OCR & Side-by-Side Transcription**: Simulates transcription of canvas handwritten answers to digital text side-by-side.
- **Visual Plagiarism Heatmaps**: Colors and highlights copy-paste segments depending on similarity threshold matches.
- **Double-Blind Student Peer Evaluation**: Anonymous peer grading assignments with classmate anonymity and final teacher moderation override gates.
- **Dynamic Exam Blueprint & Question Paper Generator**: Wizard specifying syllabus topics and difficulty weightages to build balanced exam papers.
- **Dedicated Parent/Guardian Oversight Portal**: Accounts linked to student records to inspect term results, sessional marks, and coursework status.
- **Gamified Adaptive Revision Quizzes**: Dynamic multiple-choice quizzes targeting weak topic areas that award revision XP points.
- **Cumulative Result & Grade moderation limits**: Supports college (sessionals/practical) and school (unit tests/term exams) schemes with grace mark policies.
- **Cryptographic QR Marksheet Verification**: Public verification portal lookup using verification hashes.
- **Locust Load Testing & Hardening**: Stress test simulation setup, `/api/health` pings, admin debug OCR, and custom CORS configurations.

---

## 🌟 Key Innovations

### 🚀 Cutting-Edge AI Core
- Powered by **Google Gemini 2.5 Flash** for lightning-fast reference answer generation and detailed student feedback.
- Uses **Hybrid Evaluation Architecture**: Combines exact keyword matching with **Multilingual Semantic Similarity** (Sentence-Transformers) to understand the *meaning* behind student answers, not just the words.

### 📊 Professional Administrative Command Center
- **Revamped Executive Dashboard**: Real-time visualizations using `recharts` for performance trends and subject distribution.
- **Dean's Audit Panel**: Class-wide heatmaps, override alerts, and top-performer tracking.
- **Enterprise Management**: Full CRUD capabilities for Teachers and Subjects with advanced system health monitoring.

---

## 🛠️ Tech Stack

| Component | Technology |
|-----------|------------|
| **Frontend** | React 18, Vite, Recharts, Lucide Icons, xlsx, framer-motion |
| **Backend** | FastAPI (Python 3.12+), Pydantic v2, Celery (Task Queue) |
| **Database** | MongoDB with Beanie ODM, Redis (Broker & Result Backend) |
| **AI/ML** | Google Gemini 2.5 Flash, Sentence-Transformers, PyTesseract OCR, PyPDF2 |
| **Security** | JWT Authentication, Bcrypt Hashing, RBAC (Role-Based Access Control) |

---

## 🛠️ Hybrid Developer Run (Windows Desktop Setup)

To avoid heavy neural-net downloads inside Docker and leverage local virtual environment caching, use this **hybrid run configuration**:
- **Databases**: MongoDB and Redis run in Docker containers (port mapped).
- **Backend API & Celery**: Run locally via your Python Virtual Environment (`.venv`).
- **Frontend UI**: Runs locally via Node.js (Vite).

### Step 1: Start Databases (Docker)
Ensure Docker Desktop is running on your machine, then execute:
```powershell
docker-compose up -d mongodb redis
```

### Step 2: Database Initialization (Clean & Seed)
Navigate to the `backend` directory, activate the virtualenv, and clean out transaction history to seed default credentials:
```powershell
cd backend
# 1. Activate Virtual Environment
..\.venv\Scripts\Activate.ps1

# 2. Clean old evaluation records and seed default users
python scripts/clean_db.py
python scripts/init_db.py
```

### Step 3: Run Backend API Server (FastAPI)
Open a terminal, activate your virtual environment, and run:
```powershell
cd backend
..\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload
```
*API will be live at: http://127.0.0.1:8000*

### Step 4: Run Celery Task Worker
Open another terminal, activate your virtual environment, and run Celery in `solo` pool mode (required for Windows concurrency support):
```powershell
cd backend
..\.venv\Scripts\Activate.ps1
python -m celery -A app.core.celery_app.celery worker --loglevel=info --pool=solo
```

### Step 5: Run Frontend UI (Vite)
Open a third terminal, navigate to the `frontend` folder, and start the Vite dev server:
```powershell
cd frontend
npm run dev
```
*Web dashboard will be live at: http://localhost:3002/*

---

## 🔑 Default Seeded Accounts
After running the database seed scripts, log in using these credentials:

* **Admin Account**:
  - **Email**: `admin@demo.edu`
  - **Password**: `Admin@123`
* **Teacher Account**:
  - **Email**: `teacher@demo.edu`
  - **Password**: `Teacher@123`
* **Student Account**:
  - **Email**: `student@demo.edu`
  - **Password**: `Student@123`
* **Parent Account**:
  - **Email**: `parent@demo.edu`
  - **Password**: `Parent@123`

---

## 📋 Comprehensive Feature List

### For Administrators
- ✅ **Executive Dashboard**: High-level overview of system usage and evaluation trends.
- ✅ **Dean Audit Panel**: Track evaluator manual grade overrides and score deviations.
- ✅ **AI Control Center**: Fine-tune model parameters and strictness thresholds system-wide.
- ✅ **Security Audit Logs**: Immutable track of administrative actions for compliance.
- ✅ **Roster Oversight**: System-wide control of student credentials, sections, and rosters.

### For Teachers
- 📝 **Smart Question Papers**: Create exams with AI-assisted reference answer generation.
- 🎯 **Blueprint Generator**: Specify syllabus topics and difficulty ratios to auto-generate tests.
- 📁 **Bulk Processing**: Upload ZIP/PDF/Image batches of answer sheets for automated grading.
- 🎤 **Voice Notes**: Attach spoken feedback annotations to student exam sheets.
- 🔍 **OCR Transcribe**: Simulated handwriting scanner translating drawings to text side-by-side.
- 📉 **Gradebook & Moderation**: Configure grace mark policies and run class result moderations.

### For Students
- 📊 **Cumulative Report Cards**: Download crypto QR-verifiable sheets showing term GPA.
- 💬 **AI Clarification Chat**: Interactive feedback drawer clarifying marking criteria.
- 🗺️ **Remedial Study Maps**: Custom AI study roadmaps generated for weak topics (marks < 60%).
- 🎮 **Adaptive Revision Quizzes**: Solve MCQs tailored to weak areas to earn revision XP points.
- 👥 **Peer Evaluation**: Double-blind anonymous grading assignments for classmates.

---

## 📂 Project Architecture

```
AI-Eval-System/
├── backend/
│   ├── app/
│   │   ├── api/routes/    # High-performance REST endpoints
│   │   ├── models/        # Asynchronous Beanie Document models
│   │   ├── services/      # AI, Plagiarism, and Analytics Logic
│   │   └── core/          # Security and Configuration
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/         # Feature-rich UI modules (Admin/Teacher)
│   │   ├── components/    # Reusable UI components
│   │   └── services/      # Type-safe API client layer
│   └── package.json
└── README.md
```

---

## 📜 License
Distributed under the MIT License. See `LICENSE` for more information.

---
*Built with ❤️ by our AI Evaluation Team*
