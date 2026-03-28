"""
Recruiter Agent
---------------
Evaluates candidates from a talent acquisition perspective:
- Cultural fit signals
- Communication quality
- Role alignment
- Market competitiveness
"""

from typing import Any


AGENT_NAME = "Recruiter"
AGENT_PERSPECTIVE = "talent_acquisition"


def evaluate(
    candidate_analysis: dict[str, Any],
    interview_summary: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Produce an independent recruiter assessment.
    """
    scores = candidate_analysis.get("scores", {})
    skills = candidate_analysis.get("skills", [])
    reasoning = candidate_analysis.get("reasoning", {})

    # ── Role Alignment ─────────────────────────────────────────────────
    skill_categories = {s["category"] for s in skills}
    role_alignment = round(min(len(skill_categories) / 4, 1.0), 3)

    # ── Communication (from interview if available) ────────────────────
    communication = 0.5  # default neutral
    if interview_summary and interview_summary.get("aggregate_scores"):
        communication = interview_summary["aggregate_scores"].get("clarity", 0.5)

    # ── Cultural Fit (heuristic from consistency + behavioral signals) ─
    cultural_fit = round(
        scores.get("consistency", 0.3) * 0.6
        + (communication * 0.4),
        3,
    )

    # ── Market Competitiveness ─────────────────────────────────────────
    experience = candidate_analysis.get("experience_years", 0)
    market_score = round(
        min(experience / 8, 0.4)
        + scores.get("skill_depth", 0) * 0.3
        + scores.get("overall", 0) * 0.3,
        3,
    )

    # ── Overall recruiter score ────────────────────────────────────────
    overall = round(
        role_alignment * 0.25
        + communication * 0.25
        + cultural_fit * 0.25
        + market_score * 0.25,
        3,
    )

    # ── Reasoning ──────────────────────────────────────────────────────
    observations: list[str] = []
    concerns: list[str] = []

    if role_alignment >= 0.75:
        observations.append("Skill set aligns well with the target role requirements")
    else:
        concerns.append("Skill gaps exist relative to core role requirements")

    if communication >= 0.6:
        observations.append("Strong communicator — can represent the team well to stakeholders")
    elif communication < 0.4:
        concerns.append("Communication clarity needs improvement for client-facing work")

    if cultural_fit >= 0.6:
        observations.append("Behavioral signals suggest good cultural alignment")
    else:
        concerns.append("Cultural fit indicators are ambiguous — recommend deeper behavioral screen")

    if market_score >= 0.6:
        observations.append("Competitive candidate in current market — act fast to avoid losing them")
    elif market_score < 0.35:
        concerns.append("Below-market profile for the seniority level expected")

    # ── Verdict ─────────────────────────────────────────────────────────
    if overall >= 0.65:
        verdict = "HIRE"
        confidence = round(min(overall * 1.2, 1.0), 2)
    elif overall >= 0.45:
        verdict = "HOLD"
        confidence = round(overall, 2)
    else:
        verdict = "REJECT"
        confidence = round(1 - overall, 2)

    return {
        "agent": AGENT_NAME,
        "perspective": AGENT_PERSPECTIVE,
        "scores": {
            "role_alignment": role_alignment,
            "communication": communication,
            "cultural_fit": cultural_fit,
            "market_competitiveness": market_score,
            "overall": overall,
        },
        "verdict": verdict,
        "confidence": confidence,
        "observations": observations,
        "concerns": concerns,
    }
