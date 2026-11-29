from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.admin import router as admin_router
from app.api.catalog import router as catalog_router
from app.api.customer_tracking import router as customer_tracking_router
from app.api.demo import router as demo_router
from app.api.feedback import router as feedback_router
from app.api.health import router as health_router
from app.api.orders import router as orders_router
from app.api.registration import router as registration_router
from app.api.riders import router as riders_router
from app.api.shop_requests import router as shop_requests_router
from app.api.shops import router as shops_router
from app.api.tracking import router as tracking_router

from app.core.config import settings
from app.database.database import Base, engine

import app.models


# Create database tables
Base.metadata.create_all(bind=engine)


# FastAPI application
app = FastAPI(
    title=f"{settings.APP_NAME} API",
    version=settings.APP_VERSION,
    description="Production-oriented backend for Grami"
)


# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# API Routers
app.include_router(
    health_router,
    prefix="/api/v1"
)

app.include_router(
    registration_router,
    prefix="/api/v1"
)

app.include_router(
    shops_router,
    prefix="/api/v1"
)

app.include_router(
    admin_router,
    prefix="/api/v1"
)

app.include_router(
    catalog_router,
    prefix="/api/v1"
)

app.include_router(
    orders_router,
    prefix="/api/v1"
)

app.include_router(
    shop_requests_router,
    prefix="/api/v1"
)

app.include_router(
    riders_router,
    prefix="/api/v1"
)

app.include_router(
    tracking_router,
    prefix="/api/v1"
)

app.include_router(
    customer_tracking_router,
    prefix="/api/v1"
)

app.include_router(
    demo_router,
    prefix="/api/v1"
)

# CUSTOMER FEEDBACK
app.include_router(
    feedback_router,
    prefix="/api/v1"
)


@app.get("/")
def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running"
    }