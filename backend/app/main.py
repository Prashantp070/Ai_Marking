"""FastAPI application entry point. (Restarted Class Name update)"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .api.routes import (
    admin,
    analytics,
    auth,
    enterprise,
    evaluations,
    teacher,
    users,
    plagiarism,
    notifications,
    debug,
    student,
    leads,
    parent,
    blockchain,
    sync,
    audio
)
from .config import get_settings
from .database import init_db

logger = logging.getLogger(__name__)
settings = get_settings()
# Ensure the base upload directory exists at startup
from pathlib import Path
Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)

# Initialize Sentry SDK
if settings.SENTRY_DSN:
    try:
        import sentry_sdk
        sentry_sdk.init(
            dsn=settings.SENTRY_DSN,
            environment=settings.ENVIRONMENT,
            traces_sample_rate=1.0,
        )
        logger.info("Sentry SDK successfully initialized.")
    except Exception as e:
        logger.error(f"Sentry SDK initialization failed: {e}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. Initialize DB Connection
    await init_db()

    # 2. Production Security Audit
    if settings.ENVIRONMENT == "production":
        # Enforce strict secret key validation
        if settings.SECRET_KEY == "your-super-secret-key-change-in-production":
            raise RuntimeError(
                "PRODUCTION SECRETS VIOLATION: In production mode, you must set a secure, custom SECRET_KEY in the environment variables."
            )

    # 3. AI Keys Setup Verification
    gemini_key = getattr(settings, "GEMINI_API_KEY", "")
    groq_key = getattr(settings, "GROQ_API_KEY", "")
    if not gemini_key and not groq_key:
        logger.warning(
            "WARNING: Neither GEMINI_API_KEY nor GROQ_API_KEY is configured. AI-based feedback features will be unavailable. Local similarity analysis scoring will still function."
        )

    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="AI-based answer sheet evaluation system",
    version="1.0.0",
    lifespan=lifespan,
)

# Parse allowed origins list from comma-separated env string
allowed_origins_list = [orig.strip() for orig in settings.ALLOWED_ORIGINS.split(",") if orig.strip()]
# Include standard localhost references for developer convenience
allowed_origins_list += ["http://localhost:3000", "http://localhost:5173", "http://localhost:3002", "http://127.0.0.1:3000", "http://127.0.0.1:5173", "http://127.0.0.1:3002"]

from fastapi import Request
import time

# Simple in-memory rate limiting dictionary
ip_request_counts = {}

@app.middleware("http")
async def rate_limiting_middleware(request: Request, call_next):
    client_ip = request.client.host if request.client else "unknown"
    current_time = time.time()
    
    # Clean records older than 60 seconds
    keys_to_delete = [k for k, v in ip_request_counts.items() if current_time - v["timestamp"] > 60]
    for k in keys_to_delete:
        del ip_request_counts[k]
        
    if client_ip not in ip_request_counts:
        ip_request_counts[client_ip] = {"count": 1, "timestamp": current_time}
    else:
        record = ip_request_counts[client_ip]
        if current_time - record["timestamp"] < 60:
            if record["count"] > 120:  # Allow 120 requests per minute max
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many requests. API Rate Limit exceeded (Max: 120/min)."}
                )
            record["count"] += 1
        else:
            ip_request_counts[client_ip] = {"count": 1, "timestamp": current_time}
            
    return await call_next(request)


# ==========================================
# FEATURE 1: Security Headers Middleware
# Sets HSTS, CSP, X-Frame-Options and other
# security headers on every HTTP response.
# ==========================================

@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    """Attach essential security headers to every outgoing response."""
    response = await call_next(request)
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"
    )
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


# ==========================================
# FEATURE 2: XSS Input Sanitization Middleware
# Rejects POST/PUT requests whose body contains
# well-known XSS attack patterns.
# ==========================================

_XSS_PATTERNS = ["<script", "javascript:", "onerror="]

@app.middleware("http")
async def xss_sanitization_middleware(request: Request, call_next):
    """Inspect POST/PUT request bodies for XSS patterns and reject them with HTTP 400."""
    if request.method in ("POST", "PUT"):
        try:
            body_bytes = await request.body()
            body_text = body_bytes.decode("utf-8", errors="ignore").lower()
            for pattern in _XSS_PATTERNS:
                if pattern in body_text:
                    return JSONResponse(
                        status_code=400,
                        content={"detail": f"Request blocked: potentially malicious input detected ('{pattern}')."},
                    )
        except Exception:
            # If body cannot be read (e.g. streaming), pass through safely
            pass
    return await call_next(request)


# ==========================================
# FEATURE 3: Anti-CSRF Token Middleware
# Requires X-CSRF-Token header on state-
# mutating requests. Auth routes are exempt.
# ==========================================

@app.middleware("http")
async def csrf_protection_middleware(request: Request, call_next):
    """Enforce CSRF token presence on POST/PUT/DELETE (production mode only)."""
    # CSRF enforcement is active only in production to avoid breaking dev/test flows
    if settings.ENVIRONMENT == "production":
        if request.method in ("POST", "PUT", "DELETE"):
            path = request.url.path
            # Exempt auth routes and the CSRF token endpoint itself
            if not path.startswith("/api/auth/") and not path.endswith("/csrf-token"):
                csrf_token = request.headers.get("X-CSRF-Token")
                if not csrf_token:
                    return JSONResponse(
                        status_code=403,
                        content={"detail": "CSRF token missing. Include X-CSRF-Token header."},
                    )
    return await call_next(request)


app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(teacher.router, prefix="/api")
app.include_router(enterprise.router, prefix="/api")
app.include_router(evaluations.router, prefix="/api")
app.include_router(plagiarism.router, prefix="/api")
app.include_router(notifications.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(debug.router, prefix="/api")
app.include_router(student.router, prefix="/api")
app.include_router(leads.router, prefix="/api")
app.include_router(parent.router, prefix="/api")
app.include_router(blockchain.router, prefix="/api")
app.include_router(sync.router, prefix="/api")
app.include_router(audio.router, prefix="/api")


# ==========================================
# FEATURE 3 (cont.): CSRF Token Issuance
# Clients call this GET endpoint to obtain a
# token that must be echoed in X-CSRF-Token.
# ==========================================

@app.get("/api/csrf-token")
async def get_csrf_token():
    """Return a simulated CSRF token for use in subsequent state-mutating requests."""
    import secrets
    return {
        "csrf_token": secrets.token_hex(32),
        "header_name": "X-CSRF-Token",
    }


from fastapi import WebSocket, WebSocketDisconnect
from typing import List, Dict

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, user_id: str, websocket: WebSocket):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)

    def disconnect(self, user_id: str, websocket: WebSocket):
        if user_id in self.active_connections:
            if websocket in self.active_connections[user_id]:
                self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except Exception:
                    pass

    async def broadcast(self, message: dict):
        for user_id, connections in self.active_connections.items():
            for connection in connections:
                try:
                    await connection.send_json(message)
                except Exception:
                    pass

manager = ConnectionManager()

@app.websocket("/ws/alerts/{user_id}")
async def websocket_alerts_endpoint(websocket: WebSocket, user_id: str):
    await manager.connect(user_id, websocket)
    try:
        while True:
            data = await websocket.receive_text()
            await websocket.send_json({"type": "pong", "data": data})
    except WebSocketDisconnect:
        manager.disconnect(user_id, websocket)


@app.get("/")
def root():
    return {"message": "AI Answer Sheet Evaluation API", "docs": "/docs"}


@app.get("/health")
@app.get("/api/health")
async def health():
    """
    Comprehensive system health check.
    Pings MongoDB and Redis to verify active connectivity.
    """
    import redis.asyncio as aioredis
    from .database import client

    mongo_ok = False
    redis_ok = False

    # 1. Ping MongoDB
    try:
        if client:
            await client.admin.command('ping')
            mongo_ok = True
        else:
            logger.error("Health check: MongoDB client is None")
    except Exception as e:
        logger.error(f"Health check: MongoDB connection failed: {e}")

    # 2. Ping Redis
    try:
        r = aioredis.from_url(settings.REDIS_URL, socket_timeout=3.0)
        await r.ping()
        await r.close()
        redis_ok = True
    except Exception as e:
        logger.error(f"Health check: Redis connection failed: {e}")

    status_code = 200
    if not mongo_ok or not redis_ok:
        status_code = 503

    return JSONResponse(
        status_code=status_code,
        content={
            "status": "healthy" if (mongo_ok and redis_ok) else "degraded",
            "environment": settings.ENVIRONMENT,
            "services": {
                "mongodb": "online" if mongo_ok else "offline",
                "redis": "online" if redis_ok else "offline"
            }
        }
    )
