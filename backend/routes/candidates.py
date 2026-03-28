"""
Candidates API Routes
─────────────────────
CRUD operations + talent analysis for candidates.
Uses in-memory store (replace with PostgreSQL in production).
"""

import io
import re
import uuid
from datetime import datetime
from typing import Any

import pdfplumber
from fastapi import APIRouter, File, HTTPException, UploadFile
from pydantic import BaseModel, Field

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))

from importlib import import_module

# Dynamic import to handle hyphenated directory
talent_engine = import_module("ai-agents.talent_engine")

router = APIRouter()


# ── Models ──────────────────────────────────────────────────────────────────
class CandidateCreate(BaseModel):
    name: str
    email: str
    phone: str | None = None
    role_applied: str = "Software Engineer"
    resume_text: str
    github_data: dict | None = None
    tags: list[str] = []


class CandidateUpdate(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    role_applied: str | None = None
    resume_text: str | None = None
    github_data: dict | None = None
    tags: list[str] | None = None
    status: str | None = None


# ── In-Memory Store ────────────────────────────────────────────────────────
# Seeded with sample data so frontend has content immediately
_candidates: dict[str, dict[str, Any]] = {}
_timeline: list[dict[str, Any]] = []


def _seed_data():
    """Populate store with sample candidates."""
    samples = [
        {
            "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
            "name": "Sarah Chen",
            "email": "sarah.chen@email.com",
            "phone": "+1-555-0101",
            "role_applied": "Senior Software Engineer",
            "resume_text": """Senior Software Engineer with 7 years of experience building scalable distributed systems.
Experience:
- Staff Engineer at DataFlow Inc (2021-present): Led architecture of real-time data pipeline processing 2M events/sec. Optimized query latency from 800ms to 45ms through intelligent caching and sharding. Managed team of 6 engineers.
- Senior Engineer at CloudBase (2018-2021): Built microservices platform on Kubernetes. Implemented fault-tolerant consensus protocol. Reduced infrastructure costs by 40%.
- Software Engineer at StartupXYZ (2016-2018): Full-stack development with React, Node.js, PostgreSQL. Implemented CI/CD pipeline with GitHub Actions.
Skills: Python, TypeScript, Go, React, Next.js, PostgreSQL, Redis, Kubernetes, Docker, AWS, Terraform, Kafka, gRPC, system design, distributed systems, machine learning
Education: MS Computer Science, Stanford University""",
            "github_data": {
                "profile_url": "github.com/sarahchen",
                "repos": [
                    {"name": "distributed-cache", "stars": 342, "commits": 890, "lines_of_code": 15000, "contributors": 5, "recent_activity": True},
                    {"name": "stream-processor", "stars": 128, "commits": 450, "lines_of_code": 8000, "contributors": 3, "recent_activity": True},
                    {"name": "k8s-operator", "stars": 89, "commits": 230, "lines_of_code": 5500, "contributors": 2, "recent_activity": True},
                    {"name": "react-dashboard", "stars": 45, "commits": 180, "lines_of_code": 3200, "contributors": 1, "recent_activity": False},
                ],
            },
            "status": "screening",
            "tags": ["senior", "full-stack", "distributed-systems"],
            "applied_at": (datetime.utcnow()).isoformat() + "Z",
        },
        {
            "id": "b2c3d4e5-f6a7-8901-bcde-f12345678901",
            "name": "Marcus Johnson",
            "email": "marcus.j@email.com",
            "phone": "+1-555-0102",
            "role_applied": "Frontend Engineer",
            "resume_text": """Frontend Engineer passionate about building delightful user experiences.
Experience:
- Frontend Engineer at DesignCo (2022-present): Built component library used across 12 products. Implemented complex animation systems with Framer Motion. Led accessibility audit improving WCAG compliance to AA.
- Junior Developer at WebAgency (2020-2022): Client websites with React and Vue. Performance optimization reducing bundle size by 60%.
Skills: JavaScript, TypeScript, React, Next.js, Vue, CSS, Tailwind, Framer Motion, HTML, Figma, Storybook
Education: BS Computer Science, UC Berkeley""",
            "github_data": {
                "profile_url": "github.com/marcusj",
                "repos": [
                    {"name": "ui-component-lib", "stars": 67, "commits": 340, "lines_of_code": 6000, "contributors": 4, "recent_activity": True},
                    {"name": "animation-toolkit", "stars": 23, "commits": 120, "lines_of_code": 2500, "contributors": 1, "recent_activity": True},
                ],
            },
            "status": "pending",
            "tags": ["mid-level", "frontend", "design-system"],
            "applied_at": (datetime.utcnow()).isoformat() + "Z",
        },
        {
            "id": "c3d4e5f6-a7b8-9012-cdef-123456789012",
            "name": "Priya Patel",
            "email": "priya.p@email.com",
            "phone": "+1-555-0103",
            "role_applied": "Machine Learning Engineer",
            "resume_text": """Machine Learning Engineer specializing in NLP and production ML systems.
Experience:
- ML Engineer at AILabs (2020-present): Designed and deployed transformer-based NLP pipeline serving 50k requests/day. Built MLOps infrastructure with automated retraining and A/B testing. Reduced model inference latency by 70% through quantization and distillation.
- Data Scientist at AnalyticsCorp (2018-2020): Developed customer churn prediction model improving retention by 25%. Built data pipeline processing 10TB daily with Apache Spark.
Skills: Python, PyTorch, TensorFlow, scikit-learn, NLP, deep learning, computer vision, MLOps, Docker, Kubernetes, AWS, SQL, PostgreSQL, Redis, Kafka, data engineering
Education: PhD Machine Learning, MIT""",
            "github_data": {
                "profile_url": "github.com/priyapatel",
                "repos": [
                    {"name": "transformer-serving", "stars": 456, "commits": 670, "lines_of_code": 12000, "contributors": 8, "recent_activity": True},
                    {"name": "mlops-toolkit", "stars": 189, "commits": 340, "lines_of_code": 7500, "contributors": 4, "recent_activity": True},
                    {"name": "nlp-benchmarks", "stars": 78, "commits": 150, "lines_of_code": 4000, "contributors": 2, "recent_activity": True},
                ],
            },
            "status": "screening",
            "tags": ["senior", "ml-engineer", "nlp"],
            "applied_at": (datetime.utcnow()).isoformat() + "Z",
        },
        {
            "id": "d4e5f6a7-b8c9-0123-defa-234567890123",
            "name": "Alex Rivera",
            "email": "alex.r@email.com",
            "phone": "+1-555-0104",
            "role_applied": "Software Engineer",
            "resume_text": """Recent bootcamp graduate with strong self-taught fundamentals and passion for backend engineering.
Experience:
- Freelance Developer (2023-present): Built REST APIs for 3 small businesses using Flask and PostgreSQL. Implemented authentication systems with JWT.
- Intern at TechStartup (2023): Worked on Python microservices. Fixed 30+ bugs and shipped 2 features independently.
Skills: Python, JavaScript, Flask, FastAPI, React, PostgreSQL, Docker, Git, REST, HTML, CSS, SQL
Education: Full-stack bootcamp, App Academy""",
            "github_data": {
                "profile_url": "github.com/alexrivera",
                "repos": [
                    {"name": "url-shortener", "stars": 12, "commits": 89, "lines_of_code": 1500, "contributors": 1, "recent_activity": True},
                    {"name": "blog-nextjs", "stars": 3, "commits": 56, "lines_of_code": 2000, "contributors": 1, "recent_activity": True},
                ],
            },
            "status": "pending",
            "tags": ["junior", "backend", "self-taught"],
            "applied_at": (datetime.utcnow()).isoformat() + "Z",
        },
        {
            "id": "e5f6a7b8-c9d0-1234-efab-345678901234",
            "name": "James Okafor",
            "email": "james.o@email.com",
            "phone": "+1-555-0105",
            "role_applied": "Platform Engineer",
            "resume_text": """Platform Engineer with deep expertise in cloud infrastructure and developer experience.
Experience:
- Principal Platform Engineer at ScaleUp (2019-present): Architected multi-region Kubernetes platform serving 200+ microservices. Built internal developer platform reducing deployment time from 2 hours to 8 minutes. Implemented zero-downtime migration strategy for database clusters. Led incident response reducing MTTR from 4 hours to 20 minutes.
- Senior SRE at BigCorp (2016-2019): Managed infrastructure serving 100M+ daily users. Automated infrastructure provisioning with Terraform reducing setup time by 90%.
- Systems Administrator (2014-2016): Linux administration, networking, monitoring.
Skills: Kubernetes, Docker, Terraform, AWS, GCP, Python, Go, Bash, Jenkins, GitHub Actions, CI/CD, Ansible, Prometheus, Grafana, distributed systems, system design, Redis, Kafka, PostgreSQL, nginx
Education: BS Information Technology, Georgia Tech""",
            "github_data": {
                "profile_url": "github.com/jamesokafor",
                "repos": [
                    {"name": "k8s-platform-toolkit", "stars": 567, "commits": 1200, "lines_of_code": 20000, "contributors": 12, "recent_activity": True},
                    {"name": "terraform-modules", "stars": 234, "commits": 560, "lines_of_code": 8000, "contributors": 6, "recent_activity": True},
                    {"name": "incident-commander", "stars": 145, "commits": 320, "lines_of_code": 5000, "contributors": 3, "recent_activity": True},
                    {"name": "dev-portal", "stars": 89, "commits": 210, "lines_of_code": 6500, "contributors": 4, "recent_activity": True},
                    {"name": "monitoring-stack", "stars": 56, "commits": 180, "lines_of_code": 3000, "contributors": 2, "recent_activity": False},
                ],
            },
            "status": "interviewed",
            "tags": ["senior", "platform", "devops", "kubernetes"],
            "applied_at": (datetime.utcnow()).isoformat() + "Z",
        },
    ]

    for s in samples:
        cid = s["id"]
        # Run analysis
        analysis = talent_engine.analyze_candidate(
            candidate_id=cid,
            name=s["name"],
            resume_text=s["resume_text"],
            github_data=s.get("github_data"),
        )
        s["analysis"] = analysis
        s["overall_score"] = analysis["scores"]["overall"]
        s["updated_at"] = datetime.utcnow().isoformat() + "Z"
        _candidates[cid] = s

        # Add timeline event
        _timeline.append({
            "id": str(uuid.uuid4()),
            "candidate_id": cid,
            "event_type": "applied",
            "title": "Application Received",
            "description": f"{s['name']} applied for {s['role_applied']}",
            "metadata": {},
            "created_at": s["applied_at"],
        })
        _timeline.append({
            "id": str(uuid.uuid4()),
            "candidate_id": cid,
            "event_type": "screened",
            "title": "AI Screening Complete",
            "description": f"Overall score: {analysis['scores']['overall']}",
            "metadata": {"score": analysis["scores"]["overall"]},
            "created_at": datetime.utcnow().isoformat() + "Z",
        })


_seed_data()


# ── Endpoints ───────────────────────────────────────────────────────────────
@router.get("")
async def list_candidates(
    status: str | None = None,
    sort_by: str = "overall_score",
    order: str = "desc",
):
    """List all candidates with optional filtering and sorting."""
    results = list(_candidates.values())

    if status:
        results = [c for c in results if c["status"] == status]

    reverse = order == "desc"
    if sort_by == "overall_score":
        results.sort(key=lambda c: c.get("overall_score", 0) or 0, reverse=reverse)
    elif sort_by == "name":
        results.sort(key=lambda c: c["name"], reverse=reverse)
    elif sort_by == "applied_at":
        results.sort(key=lambda c: c["applied_at"], reverse=reverse)

    return {"candidates": results, "total": len(results)}


@router.get("/{candidate_id}")
async def get_candidate(candidate_id: str):
    """Get a single candidate with full analysis."""
    if candidate_id not in _candidates:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return _candidates[candidate_id]


@router.post("")
async def create_candidate(data: CandidateCreate):
    """Create and analyze a new candidate."""
    cid = str(uuid.uuid4())
    now = datetime.utcnow().isoformat() + "Z"

    analysis = talent_engine.analyze_candidate(
        candidate_id=cid,
        name=data.name,
        resume_text=data.resume_text,
        github_data=data.github_data,
    )

    candidate = {
        "id": cid,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "role_applied": data.role_applied,
        "resume_text": data.resume_text,
        "github_data": data.github_data,
        "analysis": analysis,
        "overall_score": analysis["scores"]["overall"],
        "status": "screening",
        "tags": data.tags,
        "applied_at": now,
        "updated_at": now,
    }

    _candidates[cid] = candidate

    _timeline.append({
        "id": str(uuid.uuid4()),
        "candidate_id": cid,
        "event_type": "applied",
        "title": "Application Received",
        "description": f"{data.name} applied for {data.role_applied}",
        "metadata": {},
        "created_at": now,
    })
    _timeline.append({
        "id": str(uuid.uuid4()),
        "candidate_id": cid,
        "event_type": "screened",
        "title": "AI Screening Complete",
        "description": f"Overall score: {analysis['scores']['overall']}",
        "metadata": {"score": analysis["scores"]["overall"]},
        "created_at": now,
    })

    return candidate


@router.patch("/{candidate_id}")
async def update_candidate(candidate_id: str, data: CandidateUpdate):
    """Update candidate fields."""
    if candidate_id not in _candidates:
        raise HTTPException(status_code=404, detail="Candidate not found")

    candidate = _candidates[candidate_id]
    update_data = data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        candidate[key] = value

    candidate["updated_at"] = datetime.utcnow().isoformat() + "Z"

    # Re-analyze if resume changed
    if "resume_text" in update_data or "github_data" in update_data:
        analysis = talent_engine.analyze_candidate(
            candidate_id=candidate_id,
            name=candidate["name"],
            resume_text=candidate["resume_text"],
            github_data=candidate.get("github_data"),
        )
        candidate["analysis"] = analysis
        candidate["overall_score"] = analysis["scores"]["overall"]

    return candidate


@router.delete("/{candidate_id}")
async def delete_candidate(candidate_id: str):
    """Remove a candidate."""
    if candidate_id not in _candidates:
        raise HTTPException(status_code=404, detail="Candidate not found")
    del _candidates[candidate_id]
    return {"deleted": True}


@router.post("/upload")
async def upload_resume(file: UploadFile = File(...)):
    """Upload a PDF resume, extract text, parse metadata, create and analyze candidate."""
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted.")

    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:  # 10 MB limit
        raise HTTPException(status_code=400, detail="File too large. Max 10 MB.")

    # Extract text from PDF
    resume_text = ""
    try:
        with pdfplumber.open(io.BytesIO(contents)) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if text:
                    resume_text += text + "\n"
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Could not parse PDF: {str(e)}")

    resume_text = resume_text.strip()
    if not resume_text:
        raise HTTPException(status_code=422, detail="Could not extract text from PDF. The file may be scanned or image-based.")

    # Parse candidate metadata from text
    lines = [l.strip() for l in resume_text.splitlines() if l.strip()]

    # Name: first non-empty line that looks like a person name (no @, no digits leading)
    name = "Unknown Candidate"
    for line in lines[:5]:
        if len(line) > 2 and len(line) < 60 and "@" not in line and not re.match(r'^\d', line):
            name = line
            break

    # Email
    email_match = re.search(r'[\w.+-]+@[\w-]+\.[\w.]+', resume_text)
    email = email_match.group(0) if email_match else f"{name.lower().replace(' ', '.')}@resume.upload"

    # Phone
    phone_match = re.search(r'(\+?\d[\d\s\-().]{7,15}\d)', resume_text)
    phone = phone_match.group(0).strip() if phone_match else None

    # Role: look for common job title keywords
    role = "Software Engineer"
    title_patterns = [
        r'(?:applying for|position|role|title)[:\s]+([\w\s]+)',
        r'((?:Senior|Junior|Lead|Staff|Principal)?\s*(?:Software|Frontend|Backend|Full[- ]?Stack|ML|Machine Learning|Data|DevOps|Platform|Cloud|Site Reliability|Mobile|iOS|Android)\s*(?:Engineer|Developer|Scientist|Analyst|Architect|Manager))',
    ]
    for pat in title_patterns:
        m = re.search(pat, resume_text, re.IGNORECASE)
        if m:
            role = m.group(1).strip()[:80]
            break

    # Create and analyze
    cid = str(uuid.uuid4())
    now = datetime.utcnow().isoformat() + "Z"

    analysis = talent_engine.analyze_candidate(
        candidate_id=cid,
        name=name,
        resume_text=resume_text,
    )

    candidate = {
        "id": cid,
        "name": name,
        "email": email,
        "phone": phone,
        "role_applied": role,
        "resume_text": resume_text,
        "github_data": None,
        "analysis": analysis,
        "overall_score": analysis["scores"]["overall"],
        "status": "screening",
        "tags": [],
        "applied_at": now,
        "updated_at": now,
    }

    _candidates[cid] = candidate

    _timeline.append({
        "id": str(uuid.uuid4()),
        "candidate_id": cid,
        "event_type": "applied",
        "title": "Resume Uploaded",
        "description": f"{name} — {role}",
        "metadata": {},
        "created_at": now,
    })
    _timeline.append({
        "id": str(uuid.uuid4()),
        "candidate_id": cid,
        "event_type": "screened",
        "title": "AI Analysis Complete",
        "description": f"Overall score: {analysis['scores']['overall']}",
        "metadata": {"score": analysis["scores"]["overall"]},
        "created_at": now,
    })

    return candidate


@router.get("/{candidate_id}/timeline")
async def get_candidate_timeline(candidate_id: str):
    """Get timeline events for a candidate."""
    if candidate_id not in _candidates:
        raise HTTPException(status_code=404, detail="Candidate not found")
    events = [e for e in _timeline if e["candidate_id"] == candidate_id]
    events.sort(key=lambda e: e["created_at"], reverse=True)
    return {"events": events}


@router.post("/{candidate_id}/analyze")
async def reanalyze_candidate(candidate_id: str):
    """Re-run talent analysis on a candidate."""
    if candidate_id not in _candidates:
        raise HTTPException(status_code=404, detail="Candidate not found")

    candidate = _candidates[candidate_id]
    analysis = talent_engine.analyze_candidate(
        candidate_id=candidate_id,
        name=candidate["name"],
        resume_text=candidate["resume_text"],
        github_data=candidate.get("github_data"),
    )
    candidate["analysis"] = analysis
    candidate["overall_score"] = analysis["scores"]["overall"]
    candidate["updated_at"] = datetime.utcnow().isoformat() + "Z"

    _timeline.append({
        "id": str(uuid.uuid4()),
        "candidate_id": candidate_id,
        "event_type": "screened",
        "title": "Re-analysis Complete",
        "description": f"Updated overall score: {analysis['scores']['overall']}",
        "metadata": {"score": analysis["scores"]["overall"]},
        "created_at": datetime.utcnow().isoformat() + "Z",
    })

    return candidate
