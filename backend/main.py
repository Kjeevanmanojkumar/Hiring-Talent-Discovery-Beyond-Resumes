"""
FastAPI Backend — AI Hiring Intelligence Platform
──────────────────────────────────────────────────
Main application entry point with CORS, routes, and WebSocket support.
"""

import json
import sys
import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Add project root to path so ai-agents is importable
PROJECT_ROOT = str(Path(__file__).resolve().parent.parent)
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from routes.candidates import router as candidates_router
from routes.interview import router as interview_router
from routes.decision import router as decision_router

# ── Load config ─────────────────────────────────────────────────────────────
config_path = Path(__file__).resolve().parent.parent / "configs" / "app_config.json"
with open(config_path) as f:
    CONFIG = json.load(f)

# ── App ─────────────────────────────────────────────────────────────────────
app = FastAPI(
    title=CONFIG["app_name"],
    version=CONFIG["version"],
    description="Multi-agent AI hiring intelligence system with adaptive interviews and decision panels.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CONFIG["backend"]["cors_origins"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ──────────────────────────────────────────────────────────────────
app.include_router(candidates_router, prefix="/api/candidates", tags=["Candidates"])
app.include_router(interview_router, prefix="/api/interview", tags=["Interview"])
app.include_router(decision_router, prefix="/api/decision", tags=["Decision"])


@app.get("/")
async def root():
    return {
        "name": CONFIG["app_name"],
        "version": CONFIG["version"],
        "status": "operational",
        "endpoints": {
            "candidates": "/api/candidates",
            "interview": "/api/interview",
            "decision": "/api/decision",
            "docs": "/docs",
        },
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    # Run the server using uvicorn when the file is executed directly
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

