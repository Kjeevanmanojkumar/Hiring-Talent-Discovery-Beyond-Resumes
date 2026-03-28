"""
Adaptive Interview Agent
------------------------
Maintains conversation memory.
Dynamically adjusts difficulty and question type.
Evaluates thinking process, clarity, and decision-making.
"""

import json
import random
import uuid
from datetime import datetime
from typing import Any


# ── Question Bank ───────────────────────────────────────────────────────────
QUESTION_BANK: dict[str, list[dict[str, Any]]] = {
    "technical": [
        # Difficulty 1-3 (easy → hard)
        {
            "id": "t1",
            "text": "Explain the difference between a list and a tuple in Python.",
            "difficulty": 1,
            "category": "fundamentals",
            "follow_ups": [
                "When would you choose one over the other in production code?",
                "How does immutability affect hashability?",
            ],
        },
        {
            "id": "t2",
            "text": "How would you design a rate limiter for an API?",
            "difficulty": 2,
            "category": "system_design",
            "follow_ups": [
                "How would you handle distributed rate limiting across multiple servers?",
                "What are the trade-offs between token bucket and sliding window algorithms?",
            ],
        },
        {
            "id": "t3",
            "text": "Design a distributed cache that handles cache invalidation across data centers.",
            "difficulty": 3,
            "category": "distributed_systems",
            "follow_ups": [
                "How do you handle network partitions?",
                "What consistency model would you choose and why?",
            ],
        },
        {
            "id": "t4",
            "text": "What is the time complexity of common operations in a hash map?",
            "difficulty": 1,
            "category": "data_structures",
            "follow_ups": [
                "What causes worst-case O(n) behavior?",
                "How do modern hash maps handle collisions?",
            ],
        },
        {
            "id": "t5",
            "text": "Design a real-time notification system that scales to millions of users.",
            "difficulty": 3,
            "category": "system_design",
            "follow_ups": [
                "How would you handle message ordering guarantees?",
                "What happens when a user is offline?",
            ],
        },
        {
            "id": "t6",
            "text": "Explain how garbage collection works in your preferred language.",
            "difficulty": 2,
            "category": "fundamentals",
            "follow_ups": [
                "How would you diagnose a memory leak in production?",
                "What are the trade-offs between different GC strategies?",
            ],
        },
    ],
    "behavioral": [
        {
            "id": "b1",
            "text": "Tell me about a time you had to make a technical decision with incomplete information.",
            "difficulty": 1,
            "category": "decision_making",
            "follow_ups": [
                "What framework did you use to evaluate the options?",
                "Would you make the same decision today?",
            ],
        },
        {
            "id": "b2",
            "text": "Describe a situation where you disagreed with your team's approach. How did you handle it?",
            "difficulty": 2,
            "category": "collaboration",
            "follow_ups": [
                "How did you present your alternative?",
                "What was the outcome?",
            ],
        },
        {
            "id": "b3",
            "text": "Walk me through how you prioritize when multiple critical tasks compete for your time.",
            "difficulty": 2,
            "category": "prioritization",
            "follow_ups": [
                "How do you communicate trade-offs to stakeholders?",
                "Give a specific example where this approach worked.",
            ],
        },
    ],
    "problem_solving": [
        {
            "id": "p1",
            "text": "Your API's p99 latency just spiked from 200ms to 2s. Walk me through your investigation.",
            "difficulty": 2,
            "category": "debugging",
            "follow_ups": [
                "What metrics would you look at first?",
                "How would you rule out database vs application layer issues?",
            ],
        },
        {
            "id": "p2",
            "text": "You discover that 30% of your test suite is flaky. How do you approach fixing this?",
            "difficulty": 2,
            "category": "engineering_practice",
            "follow_ups": [
                "How do you prevent flaky tests from being introduced?",
                "What's your philosophy on test coverage vs test quality?",
            ],
        },
        {
            "id": "p3",
            "text": "A critical production service is consuming 10x more memory than expected. Debug this.",
            "difficulty": 3,
            "category": "debugging",
            "follow_ups": [
                "What tools would you use?",
                "How would you implement a fix without downtime?",
            ],
        },
    ],
}


# ── Response Evaluation ─────────────────────────────────────────────────────
EVALUATION_CRITERIA = {
    "thinking_process": {
        "weight": 0.35,
        "indicators": {
            "structured": ["first", "then", "finally", "step", "approach", "framework"],
            "analytical": ["because", "trade-off", "consider", "depends", "factor", "evaluate"],
            "depth": ["underlying", "root cause", "fundamentally", "architecture", "scale"],
        },
    },
    "clarity": {
        "weight": 0.30,
        "indicators": {
            "concise": lambda text: len(text.split()) < 300,
            "organized": lambda text: any(m in text.lower() for m in ["1.", "2.", "first", "second"]),
            "specific": lambda text: not any(v in text.lower() for v in ["maybe", "i guess", "not sure"]),
        },
    },
    "decision_making": {
        "weight": 0.35,
        "indicators": {
            "decisive": ["would choose", "recommend", "best approach", "i'd go with", "prefer"],
            "justified": ["because", "since", "the reason", "this ensures", "advantage"],
            "aware_of_tradeoffs": ["however", "downside", "trade-off", "alternatively", "risk"],
        },
    },
}


def _evaluate_response(answer: str, question: dict) -> dict[str, Any]:
    """Score a candidate response across evaluation dimensions."""
    lower = answer.lower()
    word_count = len(answer.split())
    scores: dict[str, float] = {}

    # Thinking process
    tp = EVALUATION_CRITERIA["thinking_process"]["indicators"]
    structured_hits = sum(1 for kw in tp["structured"] if kw in lower)
    analytical_hits = sum(1 for kw in tp["analytical"] if kw in lower)
    depth_hits = sum(1 for kw in tp["depth"] if kw in lower)
    scores["thinking_process"] = round(
        min((structured_hits + analytical_hits + depth_hits) / 8, 1.0), 3
    )

    # Clarity
    clarity_score = 0.0
    if 50 < word_count < 400:
        clarity_score += 0.4
    elif word_count >= 400:
        clarity_score += 0.2
    if any(m in lower for m in ["1.", "2.", "first", "second", "step"]):
        clarity_score += 0.3
    if not any(v in lower for v in ["maybe", "i guess", "not sure", "i don't know"]):
        clarity_score += 0.3
    scores["clarity"] = round(min(clarity_score, 1.0), 3)

    # Decision-making
    dm = EVALUATION_CRITERIA["decision_making"]["indicators"]
    decisive_hits = sum(1 for kw in dm["decisive"] if kw in lower)
    justified_hits = sum(1 for kw in dm["justified"] if kw in lower)
    tradeoff_hits = sum(1 for kw in dm["aware_of_tradeoffs"] if kw in lower)
    scores["decision_making"] = round(
        min((decisive_hits + justified_hits + tradeoff_hits) / 6, 1.0), 3
    )

    # Weighted overall
    overall = round(
        scores["thinking_process"] * 0.35
        + scores["clarity"] * 0.30
        + scores["decision_making"] * 0.35,
        3,
    )

    return {
        "scores": scores,
        "overall": overall,
        "word_count": word_count,
        "difficulty": question["difficulty"],
    }


# ── Interview Session ───────────────────────────────────────────────────────
class InterviewSession:
    """
    Manages a single interview session with adaptive questioning.
    """

    def __init__(self, candidate_id: str, candidate_name: str, role: str = "Software Engineer"):
        self.session_id = str(uuid.uuid4())
        self.candidate_id = candidate_id
        self.candidate_name = candidate_name
        self.role = role
        self.started_at = datetime.utcnow().isoformat() + "Z"
        self.current_difficulty = 1
        self.question_history: list[dict] = []
        self.used_question_ids: set[str] = set()
        self.conversation_memory: list[dict[str, str]] = []
        self.running_scores: list[float] = []

    def _select_next_question(self) -> dict | None:
        """Adaptively select the next question based on performance."""
        # Determine question type rotation
        type_rotation = ["technical", "problem_solving", "behavioral"]
        q_index = len(self.question_history) % len(type_rotation)
        preferred_type = type_rotation[q_index]

        # Get candidates at current difficulty
        pool = [
            q for q in QUESTION_BANK.get(preferred_type, [])
            if q["id"] not in self.used_question_ids
            and q["difficulty"] == self.current_difficulty
        ]

        # Fallback: any difficulty in preferred type
        if not pool:
            pool = [
                q for q in QUESTION_BANK.get(preferred_type, [])
                if q["id"] not in self.used_question_ids
            ]

        # Fallback: any type
        if not pool:
            for qtype in type_rotation:
                pool = [
                    q for q in QUESTION_BANK.get(qtype, [])
                    if q["id"] not in self.used_question_ids
                ]
                if pool:
                    break

        if not pool:
            return None

        # Prefer questions closest to current difficulty
        pool.sort(key=lambda q: abs(q["difficulty"] - self.current_difficulty))
        return pool[0]

    def _adjust_difficulty(self, score: float):
        """Adapt difficulty based on candidate performance."""
        if len(self.running_scores) >= 2:
            recent_avg = sum(self.running_scores[-2:]) / 2
            if recent_avg >= 0.7 and self.current_difficulty < 3:
                self.current_difficulty += 1
            elif recent_avg < 0.35 and self.current_difficulty > 1:
                self.current_difficulty -= 1

    def get_next_question(self) -> dict[str, Any]:
        """Return the next interview question with metadata."""
        question = self._select_next_question()
        if question is None:
            return {
                "session_id": self.session_id,
                "status": "complete",
                "message": "All available questions have been asked.",
                "summary": self.get_summary(),
            }

        self.used_question_ids.add(question["id"])
        self.conversation_memory.append({
            "role": "interviewer",
            "content": question["text"],
        })

        return {
            "session_id": self.session_id,
            "question_number": len(self.question_history) + 1,
            "question": question["text"],
            "question_id": question["id"],
            "category": question["category"],
            "difficulty": question["difficulty"],
            "current_difficulty_level": self.current_difficulty,
        }

    def submit_answer(self, question_id: str, answer: str) -> dict[str, Any]:
        """Process candidate answer, evaluate, and adapt."""
        # Find the question
        question = None
        for qtype in QUESTION_BANK.values():
            for q in qtype:
                if q["id"] == question_id:
                    question = q
                    break

        if not question:
            return {"error": f"Question {question_id} not found"}

        self.conversation_memory.append({
            "role": "candidate",
            "content": answer,
        })

        evaluation = _evaluate_response(answer, question)
        self.running_scores.append(evaluation["overall"])
        self._adjust_difficulty(evaluation["overall"])

        # Determine follow-up
        follow_up = None
        if evaluation["overall"] < 0.4 and question.get("follow_ups"):
            follow_up = question["follow_ups"][0]  # guiding follow-up
        elif evaluation["overall"] > 0.6 and len(question.get("follow_ups", [])) > 1:
            follow_up = question["follow_ups"][-1]  # deeper follow-up

        record = {
            "question_id": question["id"],
            "question": question["text"],
            "answer": answer,
            "evaluation": evaluation,
            "follow_up": follow_up,
            "timestamp": datetime.utcnow().isoformat() + "Z",
        }
        self.question_history.append(record)

        response: dict[str, Any] = {
            "session_id": self.session_id,
            "question_number": len(self.question_history),
            "evaluation": evaluation,
            "next_difficulty_level": self.current_difficulty,
            "questions_remaining": self._count_remaining(),
        }

        if follow_up:
            response["follow_up_question"] = follow_up
            self.conversation_memory.append({
                "role": "interviewer",
                "content": f"[Follow-up] {follow_up}",
            })

        return response

    def _count_remaining(self) -> int:
        total = sum(len(qs) for qs in QUESTION_BANK.values())
        return total - len(self.used_question_ids)

    def get_summary(self) -> dict[str, Any]:
        """Full interview summary with aggregated scores."""
        if not self.question_history:
            return {"status": "no_questions_answered"}

        avg_thinking = sum(
            r["evaluation"]["scores"]["thinking_process"] for r in self.question_history
        ) / len(self.question_history)
        avg_clarity = sum(
            r["evaluation"]["scores"]["clarity"] for r in self.question_history
        ) / len(self.question_history)
        avg_decision = sum(
            r["evaluation"]["scores"]["decision_making"] for r in self.question_history
        ) / len(self.question_history)
        avg_overall = sum(
            r["evaluation"]["overall"] for r in self.question_history
        ) / len(self.question_history)

        max_difficulty_reached = max(
            r["evaluation"]["difficulty"] for r in self.question_history
        )

        return {
            "session_id": self.session_id,
            "candidate_id": self.candidate_id,
            "candidate_name": self.candidate_name,
            "role": self.role,
            "started_at": self.started_at,
            "completed_at": datetime.utcnow().isoformat() + "Z",
            "questions_answered": len(self.question_history),
            "max_difficulty_reached": max_difficulty_reached,
            "aggregate_scores": {
                "thinking_process": round(avg_thinking, 3),
                "clarity": round(avg_clarity, 3),
                "decision_making": round(avg_decision, 3),
                "overall": round(avg_overall, 3),
            },
            "performance_trend": [
                round(r["evaluation"]["overall"], 3) for r in self.question_history
            ],
            "question_details": self.question_history,
        }


# ── Session store (in-memory for MVP, replace with DB) ─────────────────────
_sessions: dict[str, InterviewSession] = {}


def create_session(candidate_id: str, candidate_name: str, role: str = "Software Engineer") -> InterviewSession:
    session = InterviewSession(candidate_id, candidate_name, role)
    _sessions[session.session_id] = session
    return session


def get_session(session_id: str) -> InterviewSession | None:
    return _sessions.get(session_id)


def list_sessions() -> list[dict[str, str]]:
    return [
        {
            "session_id": s.session_id,
            "candidate_id": s.candidate_id,
            "candidate_name": s.candidate_name,
            "questions_answered": len(s.question_history),
            "started_at": s.started_at,
        }
        for s in _sessions.values()
    ]
