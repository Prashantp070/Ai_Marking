# Production Deployment Guide

This guide covers step-by-step deployment instructions to publish the backend, frontend, database, and background workers to free or low-cost cloud platforms (like Railway, Render, Upstash, and MongoDB Atlas).

---

## 1. MongoDB Atlas Free Database Setup (512MB)

1. Sign up for a free account at [MongoDB Atlas](https://www.mongodb.com/products/platform/atlas-database).
2. Create a new cluster and select the **M0 Shared Tier** (Free, 512MB storage — sufficient for thousands of evaluation records).
3. Choose your cloud provider (e.g. AWS or Google Cloud) and region.
4. Under **Database Access**, create a user with read/write privileges. Note the password.
5. Under **Network Access**, add `0.0.0.0/0` (Allow Access from Anywhere) so cloud server instances can connect to it.
6. Click **Connect** → **Drivers** → Copy the Connection String. It looks like:
   `mongodb+srv://<username>:<password>@cluster0.xxx.mongodb.net/?retryWrites=true&w=majority`
7. Replace `<username>` and `<password>` and save this for the `MONGODB_URL` env variable.

---

## 2. Redis Setup (Celery Broker)

Celery requires a Redis broker to queue and process OCR, evaluation, and plagiarism tasks in the background.

### Option A: Upstash Redis (Recommended & Free)
1. Sign up at [Upstash](https://upstash.com/).
2. Create a new Redis database. Choose a region close to your servers.
3. Copy the **Redis URL** from the dashboard. It will look like:
   `redis://default:password@your-endpoint.upstash.io:6379`
4. Set this as your `REDIS_URL` env variable.

### Option B: Railway Redis Addon
- If deploying on Railway, simply add a Redis database plugin to your project board. Railway will automatically inject the `REDIS_URL` into your service environment.

---

## 3. Cloud Deployment: Railway or Render

> [!IMPORTANT]
> **Ollama Limitations**: Deployed environments on Railway/Render free tier **cannot** run Ollama/local LLM instances due to CPU/RAM limits. You **must** configure Gemini or Groq cloud API keys.

### Deploying the Backend API & Celery Worker
Deploying the backend involves running two services: the API web server and the background Celery task runner.

#### Deployment on Railway (Recommended)
1. Create a new project on Railway and link your GitHub repository.
2. **Add FastAPI Web Service**:
   - Set Build Command: `pip install -r requirements.txt`
   - Set Start Command: `uvicorn app.main:app --host 0.0.0.0 --port 8000`
3. **Add Celery Worker Service**:
   - Create a second service pointing to the same repository.
   - Change the Start Command to: `celery -A app.core.celery_app.celery worker --loglevel=info`
4. Set all Environment Variables (see Section 4).

#### Deployment on Render
1. Create a **Web Service** on Render for the FastAPI backend:
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port 8000`
2. Create a **Private Service** on Render for the Celery worker:
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `celery -A app.core.celery_app.celery worker --loglevel=info`

---

## 4. Environment Variables Configuration

Set these variables in the environment settings of both the Web Service and the Celery Worker:

| Environment Variable | Value/Description |
|----------------------|-------------------|
| `ENVIRONMENT` | `production` |
| `SECRET_KEY` | Set a secure 32-character random hex string. |
| `MONGODB_URL` | Your MongoDB Atlas connection URI. |
| `MONGODB_DB_NAME` | `ai_evaluation` |
| `REDIS_URL` | Your Redis connection URL (Upstash or Redis addon). |
| `GEMINI_API_KEY` | Your Google Gemini API Key. |
| `GROQ_API_KEY` | Your Groq Console API Key (fallback). |
| `ALLOWED_ORIGINS` | Comma-separated domains of your production frontend (e.g. `https://my-app.vercel.app`). |
| `SENTRY_DSN` | (Optional) DSN endpoint for exception monitoring. |

---

## 5. Frontend Deployment (Nginx / Vercel)

You can host the React Vite frontend on Nginx using our provided `Dockerfile` on Railway/Render, or deploy it instantly for free on platforms like **Vercel** or **Netlify**:

1. Link your repo to Vercel/Netlify.
2. Select the `frontend` directory as the root folder.
3. Configure the Build Settings:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Deploy. The platform will issue an SSL certificate and provide an `https` URL.
5. Add this `https` frontend URL to the backend `ALLOWED_ORIGINS` setting to permit CORS requests.

---

## 6. SSL & Custom Domain Setup
- Both Render and Railway automatically provision free, auto-renewing SSL certificates (HTTPS) for your web service endpoints.
- Under **Settings** → **Custom Domains**, bind your custom institutional domain (e.g. `evaluator.institution.edu`) by creating the specified CNAME record in your DNS zone file.
