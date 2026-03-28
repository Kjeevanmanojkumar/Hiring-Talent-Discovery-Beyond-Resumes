"""
Hiring Manager Agent
--------------------
Evaluates candidates from a team-lead / engineering-manager perspective:
- Technical depth
- Problem-solving ability
- Growth potential
- Team impact
"""

from typing import Any


AGENT_NAME = "Hiring Manager"
AGENT_PERSPECTIVE = "engineering_leadership"


def evaluate(
    candidate_analysis: dict[str, Any],
    interview_summary: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Produce an independent hiring manager assessment.
    """
    scores = candidate_analysis.get("scores", {})
    skills = candidate_analysis.get("skills", [])
    experience = candidate_analysis.get("experience_years", 0)

    # ── Technical Depth ────────────────────────────────────────────────
    technical_depth = round(
        scores.get("skill_depth", 0) * 0.5
        + scores.get("problem_solving", 0) * 0.5,
        3,
    )

    # ── Problem Solving (heavily weighted by interview) ────────────────
    problem_solving = scores.get("problem_solving", 0.3)
    if interview_summary and interview_summary.get("aggregate_scores"):
        interview_ps = interview_summary["aggregate_scores"].get("thinking_process", 0.3)
        interview_dm = interview_summary["aggregate_scores"].get("decision_making", 0.3)
        problem_solving = round(
            problem_solving * 0.3 + interview_ps * 0.4 + interview_dm * 0.3,
            3,
        )

    # ── Growth Potential ───────────────────────────────────────────────
    # Younger candidates with high scores indicate high ceiling
    growth = 0.5
    if experience < 5 and scores.get("overall", 0) >= 0.5:
        growth = round(0.6 + scores.get("overall", 0) * 0.3, 3)
    elif experience >= 5 and scores.get("overall", 0) >= 0.6:
        growth = round(0.5 + scores.get("overall", 0) * 0.2, 3)
    elif experience < 3 and scores.get("overall", 0) < 0.4:
        growth = 0.3

    # ── Team Impact ────────────────────────────────────────────────────
    # Based on consistency (reliability) + breadth (versatility)
    team_impact = round(
        scores.get("consistency", 0.3) * 0.5
        + scores.get("skill_breadth", 0.3) * 0.3
        + (0.2 if experience >= 3 else 0.1),
        3,
    )

    # ── Overall ────────────────────────────────────────────────────────
    overall = round(
        technical_depth * 0.30
        + problem_solving * 0.30
        + growth * 0.20
        + team_impact * 0.20,
        3,
    )

    # ── Reasoning ──────────────────────────────────────────────────────
    observations: list[str] = []
    concerns: list[str] = []

    if technical_depth >= 0.6:
        observations.append("Demonstrates the technical depth needed to tackle our core challenges")
    elif technical_depth < 0.35:
        concerns.append("Technical depth is below bar for the complexity of our systems")

    if problem_solving >= 0.6:
        observations.append("Strong systematic thinker — can own complex features independently")
    elif problem_solving < 0.35:
        concerns.append("Problem-solving approach lacks rigor for senior-level work")

    if growth >= 0.6:
        observations.append("High growth ceiling — likely to level up within 6-12 months")
    elif growth < 0.35:
        concerns.append("Growth trajectory is unclear — may plateau at current level")

    if team_impact >= 0.5:
        observations.append("Likely to elevate overall team output through reliability and breadth")
    else:
        concerns.append("May need significant mentorship — net negative on team velocity initially")

    # Check interview performance trend if available
    if interview_summary:
        trend = interview_summary.get("performance_trend", [])
        if len(trend) >= 3 and trend[-1] > trend[0]:
            observations.append("Showed improvement through the interview — adaptable learner")
        elif len(trend) >= 3 and trend[-1] < trend[0] * 0.7:
            concerns.append("Performance declined under pressure — stamina concern")

        max_diff = interview_summary.get("max_difficulty_reached", 1)
        if max_diff >= 3:
            observations.append("Handled highest difficulty questions — exceptional signal")

    # ── Verdict ─────────────────────────────────────────────────────────
    if overall >= 0.6:
        verdict = "HIRE"
        confidence = round(min(overall * 1.15, 1.0), 2)
    elif overall >= 0.4:
        verdict = "HOLD"
        confidence = round(overall, 2)
    else:
        verdict = "REJECT"
        confidence = round(1 - overall, 2)

    return {
        "agent": AGENT_NAME,
        "perspective": AGENT_PERSPECTIVE,
        "scores": {
            "technical_depth": technical_depth,
            "problem_solving": problem_solving,
            "growth_potential": growth,
            "team_impact": team_impact,
            "overall": overall,
        },
        "verdict": verdict,
        "confidence": confidence,
        "observations": observations,
        "concerns": concerns,
    }
