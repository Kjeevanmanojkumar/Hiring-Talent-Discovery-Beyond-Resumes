-- ============================================
-- AI Multi-Agent Hiring Intelligence Platform
-- PostgreSQL Schema
-- ============================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Candidates ─────────────────────────────────────────────────────────────
CREATE TABLE candidates (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(255) NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    phone           VARCHAR(50),
    role_applied    VARCHAR(255) NOT NULL DEFAULT 'Software Engineer',
    resume_text     TEXT NOT NULL,
    github_data     JSONB,  -- { repos: [...], profile_url: ..., etc. }
    analysis        JSONB,  -- Output from talent_engine.analyze_candidate()
    status          VARCHAR(50) NOT NULL DEFAULT 'pending',
        -- pending | screening | interviewed | decided | hired | rejected
    overall_score   FLOAT,
    tags            TEXT[] DEFAULT '{}',
    applied_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_candidates_status ON candidates(status);
CREATE INDEX idx_candidates_score ON candidates(overall_score DESC NULLS LAST);
CREATE INDEX idx_candidates_applied ON candidates(applied_at DESC);

-- ── Interviews ─────────────────────────────────────────────────────────────
CREATE TABLE interviews (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id    UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    session_id      VARCHAR(255) NOT NULL UNIQUE,
    role            VARCHAR(255) NOT NULL DEFAULT 'Software Engineer',
    status          VARCHAR(50) NOT NULL DEFAULT 'in_progress',
        -- in_progress | completed | cancelled
    questions_asked INTEGER NOT NULL DEFAULT 0,
    max_difficulty  INTEGER NOT NULL DEFAULT 1,
    aggregate_scores JSONB,  -- { thinking_process, clarity, decision_making, overall }
    performance_trend FLOAT[] DEFAULT '{}',
    question_details JSONB DEFAULT '[]',
    started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at    TIMESTAMPTZ
);

CREATE INDEX idx_interviews_candidate ON interviews(candidate_id);
CREATE INDEX idx_interviews_status ON interviews(status);

-- ── Decisions ──────────────────────────────────────────────────────────────
CREATE TABLE decisions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id    UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    interview_id    UUID REFERENCES interviews(id) ON DELETE SET NULL,
    final_decision  VARCHAR(20) NOT NULL,  -- HIRE | REJECT | HOLD
    confidence      FLOAT NOT NULL,
    consensus       JSONB NOT NULL,      -- { unanimous, majority_verdict, strength }
    agent_evaluations JSONB NOT NULL,    -- Full agent outputs
    disagreements   JSONB DEFAULT '[]',
    tradeoffs       JSONB DEFAULT '[]',
    debate_summary  TEXT,
    all_observations JSONB DEFAULT '[]',
    all_concerns    JSONB DEFAULT '[]',
    decided_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_decisions_candidate ON decisions(candidate_id);
CREATE INDEX idx_decisions_verdict ON decisions(final_decision);

-- ── Timeline Events (bonus: candidate evolution tracking) ──────────────────
CREATE TABLE timeline_events (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id    UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    event_type      VARCHAR(100) NOT NULL,
        -- applied | screened | interview_started | interview_completed
        -- decision_made | hired | rejected | note_added
    title           VARCHAR(255) NOT NULL,
    description     TEXT,
    metadata        JSONB DEFAULT '{}',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_timeline_candidate ON timeline_events(candidate_id);
CREATE INDEX idx_timeline_created ON timeline_events(created_at DESC);
