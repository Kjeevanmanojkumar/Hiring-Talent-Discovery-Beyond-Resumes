"""
Multi-Agent Decision System
----------------------------
Aggregates opinions from Recruiter, Hiring Manager, and Risk Analyst.
Shows disagreements. Outputs Hire / Reject / Hold with tradeoffs and debate summary.
"""

from typing import Any

from . import recruiter_agent, hiring_manager_agent, risk_agent


def run_decision_panel(
    candidate_analysis: dict[str, Any],
    interview_summary: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Execute all three agents and produce aggregated decision.
    """
    recruiter_eval = recruiter_agent.evaluate(candidate_analysis, interview_summary)
    manager_eval = hiring_manager_agent.evaluate(candidate_analysis, interview_summary)
    risk_eval = risk_agent.evaluate(candidate_analysis, interview_summary)

    agents = [recruiter_eval, manager_eval, risk_eval]
    verdicts = [a["verdict"] for a in agents]

    # ── Consensus Detection ────────────────────────────────────────────
    verdict_counts = {}
    for v in verdicts:
        verdict_counts[v] = verdict_counts.get(v, 0) + 1

    unanimous = len(set(verdicts)) == 1
    majority_verdict = max(verdict_counts, key=verdict_counts.get)
    consensus_strength = verdict_counts[majority_verdict] / len(verdicts)

    # ── Disagreement Analysis ──────────────────────────────────────────
    disagreements: list[dict[str, str]] = []
    if not unanimous:
        for a in agents:
            if a["verdict"] != majority_verdict:
                disagreements.append({
                    "agent": a["agent"],
                    "verdict": a["verdict"],
                    "dissent_reason": (
                        a.get("concerns", ["No specific concern noted"])[0]
                        if a.get("concerns")
                        else "Differing evaluation criteria weights"
                    ),
                })

    # ── Final Decision Logic ───────────────────────────────────────────
    # Weight: Hiring Manager > Recruiter > Risk (but risk can veto)
    weighted_score = (
        _verdict_to_score(recruiter_eval["verdict"]) * 0.30
        + _verdict_to_score(manager_eval["verdict"]) * 0.40
        + _verdict_to_score(risk_eval["verdict"]) * 0.30
    )

    # Risk veto: if risk says REJECT with high confidence, downgrade
    if risk_eval["verdict"] == "REJECT" and risk_eval["confidence"] >= 0.7:
        weighted_score = min(weighted_score, 0.4)

    if weighted_score >= 0.65:
        final_decision = "HIRE"
    elif weighted_score >= 0.4:
        final_decision = "HOLD"
    else:
        final_decision = "REJECT"

    # ── Confidence ─────────────────────────────────────────────────────
    avg_confidence = sum(a["confidence"] for a in agents) / len(agents)
    final_confidence = round(avg_confidence * consensus_strength, 2)

    # ── Tradeoffs ──────────────────────────────────────────────────────
    tradeoffs: list[str] = []
    if risk_eval["verdict"] != manager_eval["verdict"]:
        tradeoffs.append(
            f"Risk vs Capability: {risk_eval['agent']} sees {risk_eval['verdict'].lower()} "
            f"risk while {manager_eval['agent']} sees {manager_eval['verdict'].lower()} potential"
        )
    if recruiter_eval["verdict"] != manager_eval["verdict"]:
        tradeoffs.append(
            f"Fit vs Depth: {recruiter_eval['agent']} rates cultural/role fit as "
            f"{recruiter_eval['verdict'].lower()} while {manager_eval['agent']} rates "
            f"technical depth as {manager_eval['verdict'].lower()}"
        )

    all_observations = []
    all_concerns = []
    for a in agents:
        all_observations.extend(a.get("observations", []))
        all_concerns.extend(a.get("concerns", []))

    # ── Debate Summary ─────────────────────────────────────────────────
    debate_summary = _generate_debate_summary(agents, final_decision, disagreements)

    return {
        "candidate_id": candidate_analysis.get("candidate_id"),
        "candidate_name": candidate_analysis.get("name"),
        "final_decision": final_decision,
        "confidence": final_confidence,
        "consensus": {
            "unanimous": unanimous,
            "majority_verdict": majority_verdict,
            "consensus_strength": consensus_strength,
        },
        "agent_evaluations": agents,
        "disagreements": disagreements,
        "tradeoffs": tradeoffs,
        "debate_summary": debate_summary,
        "all_observations": list(set(all_observations)),
        "all_concerns": list(set(all_concerns)),
    }


def _verdict_to_score(verdict: str) -> float:
    return {"HIRE": 1.0, "HOLD": 0.5, "REJECT": 0.0}.get(verdict, 0.5)


def _generate_debate_summary(
    agents: list[dict],
    final_decision: str,
    disagreements: list[dict],
) -> str:
    """Generate a natural-language debate summary."""
    lines: list[str] = []

    for a in agents:
        agent_name = a["agent"]
        verdict = a["verdict"]
        confidence = a["confidence"]
        key_point = (
            a.get("observations", [""])[0] if a.get("observations")
            else a.get("concerns", ["No specific point"])[0]
        )
        lines.append(
            f"**{agent_name}** votes **{verdict}** (confidence: {confidence:.0%}): "
            f'"{key_point}"'
        )

    if disagreements:
        lines.append("")
        lines.append("**Points of Contention:**")
        for d in disagreements:
            lines.append(f"- {d['agent']} dissents: {d['dissent_reason']}")

    lines.append("")
    lines.append(
        f"**Final Panel Decision: {final_decision}** — "
        f"{'Unanimous agreement' if not disagreements else 'Majority ruling with noted dissent'}."
    )

    return "\n".join(lines)
