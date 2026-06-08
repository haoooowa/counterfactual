"""
Counterfactual — 反事实推理引擎
FastAPI backend entry point.
"""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from database import engine, Base
from routers.scenarios import router as scenarios_router
from routers.nodes import router as nodes_router
from routers.reasoning import router as reasoning_router

STATIC_DIR = os.path.join(os.path.dirname(__file__), "static")
PRODUCTION = os.path.exists(STATIC_DIR) and os.path.isdir(STATIC_DIR)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Counterfactual",
    description="反事实推理引擎 — explore possible worlds and their cascading consequences",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS — allow all origins in production (behind reverse proxy), Vite dev in development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if PRODUCTION else ["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API routers
app.include_router(scenarios_router)
app.include_router(nodes_router)
app.include_router(reasoning_router)


@app.get("/api/health")
def health():
    return {"status": "ok"}


# ── Production: serve frontend static files ───────────────
if PRODUCTION:
    # Mount static assets (JS, CSS, images, etc.)
    assets_dir = os.path.join(STATIC_DIR, "assets")
    if os.path.isdir(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    # SPA fallback: serve index.html for all non-API routes
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str, request: Request):
        # Skip API routes already handled above
        file_path = os.path.join(STATIC_DIR, full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(STATIC_DIR, "index.html"))
