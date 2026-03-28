"""
Decision API Routes
───────────────────
Multi-agent decision panel execution and retrieval.
"""

import sys
import uuid
from pathlib import Path
from datetime import datetime
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))
from importlib import import_module

decision_system = import_module("ai-agents.decision")
interview_agent = import_module("ai-agents.interview_agent")

router = APIRouter()

# ── In-memory decision store ───────────────────────────────────────────────
_decisions: dict[str, dict[str, Any]] = {}


class DecisionRequest(BaseModel):
    candidate_id: str
    candidate_analysis: dict[str, Any]
    interview_session_id: str | None = None


# ── Endpoints ───────────────────────────────────────────────────────────────
@router.post("/run")
async def run_decision_panel(data: DecisionRequest):
    """Execute the multi-agent decision panel for a candidate."""
    interview_summary = None
    if data.interview_session_id:
        session = interview_agent.get_session(data.interview_session_id)
        if session:
            interview_summary = session.get_summary()

    result = decision_system.run_decision_panel(
        candidate_analysis=data.candidate_analysis,
        interview_summary=interview_summary,
    )

    decision_id = str(uuid.uuid4())
    result["decision_id"] = decision_id
    result["decided_at"] = datetime.utcnow().isoformat() + "Z"

    _decisions[decision_id] = result
    _decisions[f"candidate:{data.candidate_id}"] = result

    return result


@router.get("/{decision_id}")
async def get_decision(decision_id: str):
    """Retrieve a stored decision by ID."""
    if decision_id not in _decisions:
        raise HTTPException(status_code=404, detail="Decision not found")
    return _decisions[decision_id]


@router.get("/candidate/{candidate_id}")
async def get_decision_by_candidate(candidate_id: str):
    """Retrieve the latest decision for a candidate."""
    key = f"candidate:{candidate_id}"
    if key not in _decisions:
        raise HTTPException(status_code=404, detail="No decision found for this candidate")
    return _decisions[key]


@router.get("")
async def list_decisions():
    """List all decisions."""
    results = [
        v for k, v in _decisions.items()
        if not k.startswith("candidate:")
    ]
    return {"decisions": results, "total": len(results)}
