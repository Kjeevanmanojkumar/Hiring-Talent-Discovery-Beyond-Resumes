"""
Interview API Routes
────────────────────
Adaptive interview session management with real-time evaluation.
"""

import sys
from pathlib import Path
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))
from importlib import import_module

interview_agent = import_module("ai-agents.interview_agent")

router = APIRouter()


# ── Models ──────────────────────────────────────────────────────────────────
class SessionCreate(BaseModel):
    candidate_id: str
    candidate_name: str
    role: str = "Software Engineer"


class AnswerSubmit(BaseModel):
    question_id: str
    answer: str


# ── Endpoints ───────────────────────────────────────────────────────────────
@router.post("/sessions")
async def create_session(data: SessionCreate):
    """Start a new adaptive interview session."""
    session = interview_agent.create_session(
        candidate_id=data.candidate_id,
        candidate_name=data.candidate_name,
        role=data.role,
    )
    first_question = session.get_next_question()
    return {
        "session_id": session.session_id,
        "candidate_id": data.candidate_id,
        "candidate_name": data.candidate_name,
        "role": data.role,
        "started_at": session.started_at,
        "first_question": first_question,
    }


@router.get("/sessions")
async def list_sessions():
    """List all interview sessions."""
    return {"sessions": interview_agent.list_sessions()}


@router.get("/sessions/{session_id}")
async def get_session(session_id: str):
    """Get session details and current state."""
    session = interview_agent.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return {
        "session_id": session.session_id,
        "candidate_id": session.candidate_id,
        "candidate_name": session.candidate_name,
        "role": session.role,
        "started_at": session.started_at,
        "current_difficulty": session.current_difficulty,
        "questions_answered": len(session.question_history),
        "conversation_memory": session.conversation_memory,
    }


@router.post("/sessions/{session_id}/answer")
async def submit_answer(session_id: str, data: AnswerSubmit):
    """Submit an answer and get evaluation + next question."""
    session = interview_agent.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    evaluation = session.submit_answer(data.question_id, data.answer)
    next_question = session.get_next_question()

    return {
        "evaluation": evaluation,
        "next_question": next_question,
    }


@router.get("/sessions/{session_id}/next")
async def get_next_question(session_id: str):
    """Get the next interview question."""
    session = interview_agent.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session.get_next_question()


@router.get("/sessions/{session_id}/summary")
async def get_session_summary(session_id: str):
    """Get full interview summary with aggregated scores."""
    session = interview_agent.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session.get_summary()
