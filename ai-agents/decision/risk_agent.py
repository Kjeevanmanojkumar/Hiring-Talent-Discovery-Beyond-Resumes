"""
Risk Assessment Agent
---------------------
Evaluates candidates from a risk/compliance perspective:
- Attrition risk
- Performance risk
- Skill obsolescence risk
- Investment vs return analysis
"""

from typing import Any


AGENT_NAME = "Risk Analyst"
AGENT_PERSPECTIVE = "risk_assessment"


def evaluate(
    candidate_analysis: dict[str, Any],
    interview_summary: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Produce an independent risk assessment.
    """
    scores = candidate_analysis.get("scores", {})
    skills = candidate_analysis.get("skills", [])
    experience = candidate_analysis.get("experience_years", 0)

    # ── Attrition Risk ─────────────────────────────────────────────────
    # High-skill, low-consistency → flight risk
    consistency = scores.get("consistency", 0.3)
    overall_skill = scores.get("overall", 0.3)

    attrition_risk = 0.5  # moderate default
    if overall_skill > 0.7 and consistency < 0.4:
        attrition_risk = 0.8  # high performer but inconsistent = flight risk
    elif overall_skill > 0.6 and consistency >= 0.6:
        attrition_risk = 0.2  # strong and steady
    elif overall_skill < 0.4:
        attrition_risk = 0.3  # unlikely to have many options

    # ── Performance Risk ───────────────────────────────────────────────
    # Gap between resume claims and interview performance
    performance_risk = 0.5
    if interview_summary and interview_summary.get("aggregate_scores"):
        interview_overall = interview_summary["aggregate_scores"].get("overall", 0.5)
        resume_overall = scores.get("overall", 0.5)

        # Large gap = resume inflation
        gap = resume_overall - interview_overall
        if gap > 0.2:
            performance_risk = 0.7 + (gap * 0.5)
        elif gap < -0.1:
            performance_risk = 0.2  # interview exceeded resume = low risk
        else:
            performance_risk = 0.3

        # Check for declining performance in interview
        trend = interview_summary.get("performance_trend", [])
        if len(trend) >= 3 and trend[-1] < trend[0] * 0.6:
            performance_risk = min(performance_risk + 0.2, 1.0)

    performance_risk = round(min(performance_risk, 1.0), 3)

    # ── Skill Obsolescence Risk ────────────────────────────────────────
    # Candidates with only legacy skills are higher risk
    modern_skills = {
        "typescript", "rust", "go", "kubernetes", "docker", "react",
        "next.js", "graphql", "terraform", "pytorch", "mlops",
        "fastapi", "svelte", "flutter",
    }
    candidate_skills = {s["name"] for s in skills}
    modern_count = len(candidate_skills & modern_skills)
    total_skills = max(len(candidate_skills), 1)

    obsolescence_risk = round(1.0 - min(modern_count / 5, 1.0), 3)

    # ── Investment Risk ────────────────────────────────────────────────
    # Junior with low scores = high training investment
    investment_risk = 0.5
    if experience < 3 and overall_skill < 0.5:
        investment_risk = 0.8
    elif experience < 3 and overall_skill >= 0.6:
        investment_risk = 0.3  # junior but promising
    elif experience >= 5 and overall_skill >= 0.5:
        investment_risk = 0.2  # experienced and capable
    elif experience >= 5 and overall_skill < 0.4:
        investment_risk = 0.7  # experienced but underperforming

    # ── Composite Risk Score (lower = less risky) ──────────────────────
    composite_risk = round(
        attrition_risk * 0.25
        + performance_risk * 0.30
        + obsolescence_risk * 0.20
        + investment_risk * 0.25,
        3,
    )

    # ── Reasoning ──────────────────────────────────────────────────────
    observations: list[str] = []
    concerns: list[str] = []

    # Attrition
    if attrition_risk >= 0.7:
        concerns.append(
            f"HIGH ATTRITION RISK: Strong candidate with inconsistent engagement history. "
            f"Likely to receive competing offers. Needs retention strategy."
        )
    elif attrition_risk <= 0.3:
        observations.append("Low attrition risk — consistent engagement patterns suggest retention")

    # Performance
    if performance_risk >= 0.6:
        concerns.append(
            "PERFORMANCE CONCERN: Gap between resume signals and interview performance. "
            "Consider extended evaluation period or take-home project."
        )
    elif performance_risk <= 0.3:
        observations.append("Performance risk is low — interview validates resume claims")

    # Obsolescence
    if obsolescence_risk >= 0.6:
        concerns.append(
            "SKILL CURRENCY: Technology stack leans legacy. "
            "May require significant upskilling investment."
        )
    elif obsolescence_risk <= 0.3:
        observations.append("Modern tech stack — minimal obsolescence risk")

    # Investment
    if investment_risk >= 0.6:
        concerns.append(
            "HIGH INVESTMENT: Expected ramp-up cost outweighs near-term productivity. "
            "Consider whether team capacity exists for mentorship."
        )
    elif investment_risk <= 0.3:
        observations.append("Low investment risk — should be productive quickly")

    # ── Verdict (inverted — high risk = REJECT) ────────────────────────
    if composite_risk <= 0.35:
        verdict = "HIRE"
        confidence = round(1 - composite_risk, 2)
    elif composite_risk <= 0.55:
        verdict = "HOLD"
        confidence = round(0.5, 2)
    else:
        verdict = "REJECT"
        confidence = round(composite_risk, 2)

    return {
        "agent": AGENT_NAME,
        "perspective": AGENT_PERSPECTIVE,
        "risk_scores": {
            "attrition_risk": round(attrition_risk, 3),
            "performance_risk": performance_risk,
            "skill_obsolescence_risk": obsolescence_risk,
            "investment_risk": round(investment_risk, 3),
            "composite_risk": composite_risk,
        },
        "verdict": verdict,
        "confidence": confidence,
        "observations": observations,
        "concerns": concerns,
    }
