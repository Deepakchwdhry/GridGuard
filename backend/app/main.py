from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from app.config import get_settings
from app.database import engine, Base
from app.routers import auth, devices, readings, analytics, alerts, appliances, buildings, forecast, anomaly, recommendations
from app.routers import notifications, live

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Create tables on startup."""
    logger.info("🚀 GridGuard API starting up...")
    Base.metadata.create_all(bind=engine)
    from app.utils.migrate import add_missing_columns
    add_missing_columns(engine, Base)
    logger.info("✅ Database tables created/verified")
    if settings.auto_seed:
        from app.models.user import User
        from app.database import SessionLocal
        _db = SessionLocal()
        try:
            empty = _db.query(User).first() is None
        finally:
            _db.close()
        if empty:
            logger.info("🌱 Empty database – seeding demo data")
            from app.utils.seed import seed
            seed()
    yield
    logger.info("🛑 GridGuard API shutting down")


app = FastAPI(
    title="GridGuard API",
    description="AI-Powered Electricity Wastage Detection & Energy Intelligence Platform",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(devices.router)
app.include_router(readings.router)
app.include_router(analytics.router)
app.include_router(alerts.router)
app.include_router(appliances.router)
app.include_router(buildings.router)
app.include_router(forecast.router)
app.include_router(anomaly.router)
app.include_router(recommendations.router)
app.include_router(notifications.router)
app.include_router(live.router)


@app.get("/")
def root():
    return {
        "app": "GridGuard",
        "version": "1.0.0",
        "tagline": "Monitor. Analyse. Save.",
        "docs": "/docs",
        "status": "online",
    }


@app.get("/health")
def health():
    return {"status": "healthy", "service": "GridGuard API"}
