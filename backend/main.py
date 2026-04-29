"""
main.py — FastAPI application entrypoint for The Tailor backend.
"""
from __future__ import annotations
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers import ingest, scrape, synthesize, validate
from . import db


@asynccontextmanager
async def lifespan(app: FastAPI):  # type: ignore[type-arg]
    # Initialize SQLite tables on startup
    await db.init_db()
    yield


app = FastAPI(
    title="The Tailor API",
    description="AI Resume Invention Engine — Local-first, Gemini-powered",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS: allow Next.js dev server (port 3000) and production build
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers
app.include_router(ingest.router)
app.include_router(scrape.router)
app.include_router(synthesize.router)
app.include_router(validate.router)


@app.get("/")
async def root() -> dict:
    return {
        "service": "The Tailor API",
        "version": "0.1.0",
        "endpoints": ["/ingest", "/scrape", "/synthesize", "/validate", "/docs"],
    }


@app.get("/health")
async def health() -> dict:
    return {"status": "ok", "gemini_key_set": bool(os.getenv("GEMINI_API_KEY"))}


@app.get("/sessions")
async def list_sessions() -> list[dict]:
    """List all past tailoring sessions."""
    return await db.list_sessions()


@app.get("/sessions/{session_id}")
async def get_session(session_id: int) -> dict | None:
    """Retrieve a specific tailoring session's output."""
    return await db.get_session(session_id)
