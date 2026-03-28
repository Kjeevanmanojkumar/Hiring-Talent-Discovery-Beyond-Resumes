"""
Talent Discovery Engine
-----------------------
Accepts resume text and GitHub/project data.
Extracts skills, consistency, problem-solving depth.
Outputs ranked candidates with structured reasoning JSON.
"""

import json
import re
from datetime import datetime
from typing import Any


# ── Skill taxonomy ──────────────────────────────────────────────────────────
SKILL_CATEGORIES = {
    "languages": [
        "python", "javascript", "typescript", "java", "c++", "c#", "go",
        "rust", "ruby", "php", "swift", "kotlin", "scala", "r", "sql",
        "html", "css", "bash", "shell", "perl", "lua", "dart", "elixir",
    ],
    "frameworks": [
        "react", "next.js", "nextjs", "angular", "vue", "svelte", "django",
        "flask", "fastapi", "express", "nestjs", "spring", "rails",
        "laravel", "flutter", "react native", "electron", "tailwind",
        "bootstrap", "pytorch", "tensorflow", "keras", "scikit-learn",
    ],
    "infrastructure": [
        "docker", "kubernetes", "aws", "gcp", "azure", "terraform",
        "ansible", "jenkins", "github actions", "ci/cd", "nginx",
        "redis", "kafka", "rabbitmq", "graphql", "rest", "grpc",
    ],
    "databases": [
        "postgresql", "mysql", "mongodb", "redis", "elasticsearch",
        "dynamodb", "cassandra", "sqlite", "firebase", "supabase",
    ],
    "concepts": [
        "machine learning", "deep learning", "nlp", "computer vision",
        "distributed systems", "microservices", "system design",
        "data structures", "algorithms", "design patterns", "tdd",
        "agile", "devops", "mlops", "data engineering", "blockchain",
    ],
}


def _flatten_skills() -> dict[str, str]:
    """Return {skill_name: category} lookup."""
    out: dict[str, str] = {}
    for cat, skills in SKILL_CATEGORIES.items():
        for s in skills:
            out[s] = cat
    return out


_SKILL_LOOKUP = _flatten_skills()


# ── Resume parsing helpers ──────────────────────────────────────────────────
def _extract_skills_from_text(text: str) -> list[dict[str, str]]:
    """Scan free-text for known skills."""
    lower = text.lower()
    found: list[dict[str, str]] = []
    seen: set[str] = set()
    for skill, category in _SKILL_LOOKUP.items():
        # word-boundary match to avoid partial hits
        pattern = r"\b" + re.escape(skill) + r"\b"
        if re.search(pattern, lower) and skill not in seen:
            found.append({"name": skill, "category": category})
            seen.add(skill)
    return found


def _estimate_experience_years(text: str) -> float:
    """Heuristic: look for year ranges like 2018-2023."""
    ranges = re.findall(r"(20\d{2})\s*[-–]\s*(20\d{2}|present|current)", text, re.I)
    total = 0.0
    for start, end in ranges:
        s = int(start)
        e = datetime.now().year if end.lower() in ("present", "current") else int(end)
        total += max(e - s, 0)
    return min(total, 30)  # cap at 30


def _score_consistency(github_data: dict | None) -> float:
    """Score 0-1 based on GitHub activity signals."""
    if not github_data:
        return 0.3  # neutral if no data
    repos = github_data.get("repos", [])
    if not repos:
        return 0.2

    total_commits = sum(r.get("commits", 0) for r in repos)
    total_stars = sum(r.get("stars", 0) for r in repos)
    recent_activity = sum(1 for r in repos if r.get("recent_activity", False))

    score = 0.0
    score += min(total_commits / 500, 0.35)
    score += min(total_stars / 100, 0.25)
    score += min(recent_activity / max(len(repos), 1), 0.25)
    score += min(len(repos) / 20, 0.15)

    return round(min(score, 1.0), 3)


def _score_problem_solving(text: str, github_data: dict | None) -> float:
    """Heuristic depth scoring based on keywords + project complexity."""
    depth_keywords = [
        "architecture", "scalab", "optimiz", "algorithm", "distributed",
        "concurren", "pipeline", "real-time", "latency", "throughput",
        "cache", "sharding", "replication", "fault toleran", "consensus",
        "trade-off", "complexity", "benchmark", "profil",
    ]
    lower = text.lower()
    keyword_hits = sum(1 for kw in depth_keywords if kw in lower)
    keyword_score = min(keyword_hits / 8, 0.5)

    project_score = 0.0
    if github_data:
        repos = github_data.get("repos", [])
        complex_repos = [
            r for r in repos
            if r.get("lines_of_code", 0) > 5000 or r.get("contributors", 0) > 3
        ]
        project_score = min(len(complex_repos) / 5, 0.5)

    return round(keyword_score + project_score, 3)


# ── Main analysis function ─────────────────────────────────────────────────
def analyze_candidate(
    candidate_id: str,
    name: str,
    resume_text: str,
    github_data: dict | None = None,
) -> dict[str, Any]:
    """
    Full candidate analysis pipeline.

    Returns structured reasoning JSON:
    {
        "candidate_id": str,
        "name": str,
        "skills": [...],
        "experience_years": float,
        "scores": {
            "skill_breadth": float,
            "skill_depth": float,
            "consistency": float,
            "problem_solving": float,
            "overall": float,
        },
        "reasoning": {
            "strengths": [...],
            "concerns": [...],
            "recommendation": str,
        },
        "analyzed_at": str,
    }
    """
    skills = _extract_skills_from_text(resume_text)
    experience = _estimate_experience_years(resume_text)
    consistency = _score_consistency(github_data)
    problem_solving = _score_problem_solving(resume_text, github_data)

    # ── Skill scoring ───────────────────────────────────────────────────
    categories_covered = len({s["category"] for s in skills})
    skill_breadth = round(min(categories_covered / 5, 1.0), 3)
    skill_depth = round(min(len(skills) / 15, 1.0), 3)

    # ── Weighted overall ────────────────────────────────────────────────
    overall = round(
        skill_breadth * 0.15
        + skill_depth * 0.20
        + consistency * 0.25
        + problem_solving * 0.25
        + min(experience / 10, 1.0) * 0.15,
        3,
    )

    # ── Reasoning generation ────────────────────────────────────────────
    strengths: list[str] = []
    concerns: list[str] = []

    if skill_breadth >= 0.8:
        strengths.append("Broad technical versatility across multiple domains")
    if skill_depth >= 0.7:
        strengths.append("Deep expertise indicated by diverse skill set")
    if consistency >= 0.6:
        strengths.append("Strong track record of consistent contributions")
    if problem_solving >= 0.5:
        strengths.append("Evidence of tackling complex engineering problems")
    if experience >= 5:
        strengths.append(f"Substantial industry experience (~{experience:.0f} years)")

    if skill_breadth < 0.4:
        concerns.append("Limited technical breadth — may struggle with cross-functional work")
    if consistency < 0.3:
        concerns.append("Low contribution consistency — potential engagement risk")
    if problem_solving < 0.3:
        concerns.append("Limited evidence of deep problem-solving ability")
    if experience < 2:
        concerns.append("Relatively junior — may need significant ramp-up time")

    if overall >= 0.7:
        recommendation = "Strong Hire"
    elif overall >= 0.5:
        recommendation = "Lean Hire"
    elif overall >= 0.35:
        recommendation = "Hold — Needs Further Evaluation"
    else:
        recommendation = "Pass"

    return {
        "candidate_id": candidate_id,
        "name": name,
        "skills": skills,
        "experience_years": experience,
        "scores": {
            "skill_breadth": skill_breadth,
            "skill_depth": skill_depth,
            "consistency": consistency,
            "problem_solving": problem_solving,
            "overall": overall,
        },
        "reasoning": {
            "strengths": strengths,
            "concerns": concerns,
            "recommendation": recommendation,
        },
        "analyzed_at": datetime.utcnow().isoformat() + "Z",
    }


def rank_candidates(
    candidates: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """
    Accepts a list of candidate dicts already processed by analyze_candidate().
    Returns them sorted by overall score descending, with rank field added.
    """
    sorted_candidates = sorted(
        candidates,
        key=lambda c: c["scores"]["overall"],
        reverse=True,
    )
    for i, c in enumerate(sorted_candidates, 1):
        c["rank"] = i
    return sorted_candidates
