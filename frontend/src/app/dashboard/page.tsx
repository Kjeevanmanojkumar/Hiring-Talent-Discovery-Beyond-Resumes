"use client";

/**
 * TalentScope — Hiring Review Workflow
 *
 * Modular vertical workflow:
 *   ProgressIndicator
 *   UploadPanel → CandidatePanel → InterviewPanel → DecisionPanel
 */

import { useCallback, useRef, useState } from "react";
import {
  candidatesApi,
  interviewApi,
  decisionApi,
  type Candidate,
  type CandidateAnalysis,
  type InterviewQuestion,
  type InterviewSummary,
  type DecisionResult,
} from "@/lib/api";

// ─── Tiny helpers ──────────────────────────────────────────────────────────────

function pct(v: number) {
  return Math.round(v * 100);
}

function scoreColor(v: number): string {
  const p = pct(v);
  if (p >= 70) return "#15803d";
  if (p >= 50) return "#2563eb";
  if (p >= 35) return "#92400e";
  return "#b91c1c";
}

function scoreLabel(v: number): string {
  const p = pct(v);
  if (p >= 70) return "Strong";
  if (p >= 50) return "Good";
  if (p >= 35) return "Moderate";
  return "Weak";
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  const p = pct(value);
  const c = scoreColor(value);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
      <span style={{ fontSize: 12, color: "#6b7280", width: 120, flexShrink: 0 }}>{label}</span>
      <div className="ts-bar-track">
        <div className="ts-bar-fill" style={{ width: `${p}%`, background: c }} />
      </div>
      <span style={{ fontSize: 12, fontWeight: 700, color: c, width: 26, textAlign: "right", flexShrink: 0 }}>
        {p}
      </span>
    </div>
  );
}

function VerdictBadge({ verdict }: { verdict: string }) {
  const cls =
    verdict === "HIRE" ? "ts-badge ts-badge-hire" :
    verdict === "HOLD" ? "ts-badge ts-badge-hold" :
    "ts-badge ts-badge-reject";
  return <span className={cls}>{verdict}</span>;
}

// ─── ProgressIndicator ─────────────────────────────────────────────────────────

type Phase = "upload" | "analysis" | "interview" | "decision";

const PHASES: { id: Phase; label: string }[] = [
  { id: "upload",   label: "Upload" },
  { id: "analysis", label: "Analysis" },
  { id: "interview",label: "Interview" },
  { id: "decision", label: "Decision" },
];

function ProgressIndicator({ phase }: { phase: Phase }) {
  const order: Phase[] = ["upload", "analysis", "interview", "decision"];
  const current = order.indexOf(phase);

  return (
    <div className="ts-progress">
      {PHASES.map((s, i) => {
        const isDone   = i < current;
        const isActive = i === current;

        return (
          <div key={s.id} style={{ display: "flex", alignItems: "center", flex: i < PHASES.length - 1 ? "1 1 auto" : "0 0 auto" }}>
            <div className="ts-progress-step">
              <div className={`ts-progress-dot ${isDone ? "ts-progress-dot-done" : isActive ? "ts-progress-dot-active" : "ts-progress-dot-idle"}`}>
                {isDone ? "✓" : i + 1}
              </div>
              <span className={`${isDone ? "ts-progress-label-done" : isActive ? "ts-progress-label-active" : "ts-progress-label-idle"}`}>
                {s.label}
              </span>
            </div>
            {i < PHASES.length - 1 && (
              <div className={`ts-progress-line${isDone ? " ts-progress-line-done" : ""}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── UploadPanel ────────────────────────────────────────────────────────────────

function UploadPanel({ onUploaded }: { onUploaded: (c: Candidate) => void }) {
  const [drag, setDrag] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are accepted.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("File is too large. Maximum 10 MB.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const c = await candidatesApi.uploadResume(file);
      onUploaded(c);
    } catch (e: any) {
      setError(e.message ?? "Upload failed. Is the backend running at localhost:8000?");
    } finally {
      setLoading(false);
    }
  }, [onUploaded]);

  return (
    <div>
      <input
        ref={ref}
        type="file"
        accept=".pdf"
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />
      <div
        className="ts-drop"
        data-drag={drag ? "true" : undefined}
        role="button"
        tabIndex={0}
        onClick={() => !loading && ref.current?.click()}
        onKeyDown={(e) => e.key === "Enter" && !loading && ref.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files[0];
          if (f && !loading) handleFile(f);
        }}
        aria-label="Upload PDF resume"
      >
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <span className="ts-spin ts-spin-lg" />
            <div>
              <p style={{ fontSize: 14, fontWeight: 600, color: "#0d111a", marginBottom: 3 }}>
                Parsing resume &amp; running AI analysis…
              </p>
              <p className="ts-meta">Extracting skills, experience, and building candidate profile.</p>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 4 }}>
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="12" y1="18" x2="12" y2="12" />
              <polyline points="9 15 12 12 15 15" />
            </svg>
            <p style={{ fontSize: 14, fontWeight: 600, color: "#374151" }}>
              Drop PDF resume here
            </p>
            <p className="ts-meta">or click to select a file · PDF only · max 10 MB</p>
          </div>
        )}
      </div>
      {error && (
        <div className="ts-alert ts-alert-err" style={{ marginTop: 10 }}>{error}</div>
      )}
    </div>
  );
}

// ─── CandidatePanel ─────────────────────────────────────────────────────────────

function CandidatePanel({
  candidate,
  onStartInterview,
  onSkipToDecision,
  startingInterview,
  skippingDecision,
  error,
}: {
  candidate: Candidate;
  onStartInterview: () => void;
  onSkipToDecision: () => void;
  startingInterview: boolean;
  skippingDecision: boolean;
  error: string | null;
}) {
  const an = candidate.analysis;
  const scores = an?.scores;
  const overall = scores ? pct(scores.overall) : null;
  const overallColor = overall != null ? scoreColor(scores!.overall) : "#6b7280";

  return (
    <div>
      {/* ── Candidate snapshot ── */}
      <div className="ts-card" style={{ marginBottom: 10 }}>
        {/* Header row */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 16 }}>
          <div>
            <p style={{ fontSize: 20, fontWeight: 800, color: "#0d111a", letterSpacing: "-0.02em", marginBottom: 3 }}>
              {candidate.name}
            </p>
            <p style={{ fontSize: 13, color: "#374151", fontWeight: 500, marginBottom: 3 }}>
              {candidate.role_applied}
            </p>
            <p className="ts-meta">
              {candidate.email}
              {candidate.phone ? ` · ${candidate.phone}` : ""}
              {an?.experience_years != null ? ` · ~${an.experience_years} yrs experience` : ""}
            </p>
          </div>

          {overall != null && (
            <div style={{ textAlign: "center", flexShrink: 0 }}>
              <div style={{ fontSize: 36, fontWeight: 900, color: overallColor, lineHeight: 1, letterSpacing: "-0.03em" }}>
                {overall}
              </div>
              <div className="ts-meta" style={{ marginTop: 3 }}>Talent Score</div>
              <div style={{ fontSize: 11, fontWeight: 600, color: overallColor, marginTop: 2 }}>
                {scoreLabel(scores!.overall)}
              </div>
            </div>
          )}
        </div>

        {/* Skills */}
        {an && an.skills.length > 0 && (
          <>
            <div className="ts-hr" style={{ margin: "0 0 14px" }} />
            <p className="ts-label">Skills Detected</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
              {an.skills.map((s) => (
                <span key={s.name} className="ts-chip">{s.name}</span>
              ))}
            </div>
          </>
        )}
      </div>

      {/* ── AI Insights ── */}
      {an?.reasoning && (
        <div className="ts-card" style={{ marginBottom: 10 }}>
          <p className="ts-label">AI Insights</p>

          {/* Insights as rows */}
          {an.reasoning.strengths?.length > 0 && (
            <div className="ts-insight">
              <span className="ts-insight-label" style={{ color: "#15803d" }}>Strengths</span>
              <div className="ts-insight-value">
                {an.reasoning.strengths.slice(0, 3).map((s, i) => (
                  <div key={i} style={{ display: "flex", gap: 7, marginBottom: i < 2 ? 3 : 0 }}>
                    <span style={{ color: "#15803d", flexShrink: 0 }}>✓</span>
                    <span>{s}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {an.reasoning.concerns?.length > 0 && (
            <div className="ts-insight">
              <span className="ts-insight-label" style={{ color: "#92400e" }}>Gaps</span>
              <div className="ts-insight-value">
                {an.reasoning.concerns.slice(0, 3).map((c, i) => (
                  <div key={i} style={{ display: "flex", gap: 7, marginBottom: i < 2 ? 3 : 0 }}>
                    <span style={{ color: "#92400e", flexShrink: 0 }}>·</span>
                    <span>{c}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {scores && (
            <div className="ts-insight">
              <span className="ts-insight-label">Role Relevance</span>
              <div className="ts-insight-value" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="ts-bar-track" style={{ maxWidth: 140 }}>
                  <div className="ts-bar-fill" style={{ width: `${pct(scores.skill_depth)}%`, background: scoreColor(scores.skill_depth) }} />
                </div>
                <span style={{ fontSize: 12, fontWeight: 600, color: scoreColor(scores.skill_depth) }}>
                  {pct(scores.skill_depth)} · {scoreLabel(scores.skill_depth)}
                </span>
              </div>
            </div>
          )}

          {scores && (
            <div className="ts-insight">
              <span className="ts-insight-label">Consistency</span>
              <div className="ts-insight-value" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="ts-bar-track" style={{ maxWidth: 140 }}>
                  <div className="ts-bar-fill" style={{ width: `${pct(scores.consistency)}%`, background: scoreColor(scores.consistency) }} />
                </div>
                <span style={{ fontSize: 12, fontWeight: 600, color: scoreColor(scores.consistency) }}>
                  {pct(scores.consistency)} · {scoreLabel(scores.consistency)}
                </span>
              </div>
            </div>
          )}

          {an.reasoning.recommendation && (
            <div className="ts-insight" style={{ alignItems: "flex-start" }}>
              <span className="ts-insight-label">Recommendation</span>
              <p className="ts-insight-value ts-body">{an.reasoning.recommendation}</p>
            </div>
          )}
        </div>
      )}

      {/* ── Score breakdown ── */}
      {scores && (
        <div className="ts-card" style={{ marginBottom: 10 }}>
          <p className="ts-label">Score Breakdown</p>
          <ScoreBar label="Skill Depth"     value={scores.skill_depth} />
          <ScoreBar label="Skill Breadth"   value={scores.skill_breadth} />
          <ScoreBar label="Consistency"     value={scores.consistency} />
          <ScoreBar label="Problem Solving" value={scores.problem_solving} />
        </div>
      )}

      {/* ── Actions ── */}
      {error && <div className="ts-alert ts-alert-err" style={{ marginBottom: 10 }}>{error}</div>}
      <div style={{ display: "flex", gap: 10 }}>
        <button
          className="ts-btn ts-btn-primary ts-btn-lg"
          onClick={onStartInterview}
          disabled={startingInterview || skippingDecision}
        >
          {startingInterview
            ? <><span className="ts-spin" style={{ marginRight: 4 }} /> Starting Interview…</>
            : "Start AI Interview →"}
        </button>
        <button
          className="ts-btn ts-btn-outline ts-btn-lg"
          onClick={onSkipToDecision}
          disabled={startingInterview || skippingDecision || !an}
          title="Run decision panel without an interview"
        >
          {skippingDecision
            ? <><span className="ts-spin" style={{ marginRight: 4 }} /> Running…</>
            : "Skip to Decision"}
        </button>
      </div>
    </div>
  );
}

// ─── InterviewPanel ────────────────────────────────────────────────────────────

interface QA {
  questionId: string;
  questionText: string;
  qNumber: number;
  category: string;
  answer: string;
  evalScores: Record<string, number>;
}

function InterviewPanel({
  currentQ,
  history,
  done,
  summary,
  submitting,
  error,
  onAnswer,
  onEnd,
  onDecision,
  runningDecision,
  decisionError,
}: {
  currentQ: InterviewQuestion | null;
  history: QA[];
  done: boolean;
  summary: InterviewSummary | null;
  submitting: boolean;
  error: string | null;
  onAnswer: (a: string) => void;
  onEnd: () => void;
  onDecision: () => void;
  runningDecision: boolean;
  decisionError: string | null;
}) {
  const [draft, setDraft] = useState("");
  const words = draft.trim().split(/\s+/).filter(Boolean).length;

  function submit() {
    if (!draft.trim() || submitting) return;
    onAnswer(draft.trim());
    setDraft("");
  }

  return (
    <div>
      {/* Past Q&A */}
      {history.map((qa, idx) => (
        <div key={qa.questionId} className="ts-card" style={{ marginBottom: 10, opacity: idx < history.length - 1 ? 0.72 : 0.9 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <span style={{
              fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase",
              color: "#9ca3af"
            }}>
              Q{qa.qNumber}
            </span>
            {qa.category && (
              <span className="ts-chip" style={{ fontSize: 10 }}>{qa.category}</span>
            )}
          </div>

          <p style={{ fontSize: 13, fontWeight: 500, color: "#374151", lineHeight: 1.6, marginBottom: 10 }}>
            {qa.questionText}
          </p>

          <div className="ts-q-ans-box" style={{ marginBottom: 12 }}>
            {qa.answer}
          </div>

          {/* Per-dimension evaluation scores */}
          {Object.keys(qa.evalScores).length > 0 && (
            <div>
              <p className="ts-label" style={{ marginBottom: 8 }}>Evaluation</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {Object.entries(qa.evalScores).map(([k, v]) => (
                  <div key={k} className="ts-eval-box">
                    <div className="ts-eval-score" style={{ color: scoreColor(v) }}>
                      {pct(v)}
                    </div>
                    <div className="ts-eval-label" style={{ textTransform: "capitalize" }}>
                      {k.replace(/_/g, " ")}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Active question */}
      {!done && currentQ?.question && (
        <div className="ts-card">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#9ca3af" }}>
                Question {currentQ.question_number ?? history.length + 1}
              </span>
              {currentQ.category && <span className="ts-chip" style={{ fontSize: 10 }}>{currentQ.category}</span>}
            </div>
            <span className="ts-meta">
              Difficulty level {currentQ.difficulty ?? currentQ.current_difficulty_level ?? 1} / 3
            </span>
          </div>

          <p className="ts-q-text">{currentQ.question}</p>

          {error && <div className="ts-alert ts-alert-err" style={{ marginBottom: 12 }}>{error}</div>}

          <textarea
            className="ts-area"
            rows={5}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a clear, structured answer. Focus on your reasoning and approach."
            disabled={submitting}
            onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") submit(); }}
          />

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 10, flexWrap: "wrap", gap: 8 }}>
            <span className="ts-meta">{words} word{words !== 1 ? "s" : ""} · Ctrl+Enter to submit</span>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="ts-btn ts-btn-ghost ts-btn-sm" onClick={onEnd}>
                End interview
              </button>
              <button
                className="ts-btn ts-btn-primary"
                onClick={submit}
                disabled={submitting || !draft.trim()}
              >
                {submitting
                  ? <><span className="ts-spin" style={{ marginRight: 4 }} /> Evaluating…</>
                  : "Submit Answer →"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interview summary */}
      {done && summary && (
        <div className="ts-card" style={{ marginTop: history.length > 0 ? 10 : 0 }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 0 }}>
            <div>
              <p className="ts-label">Interview Complete</p>
              <p className="ts-head">
                {summary.questions_answered} question{summary.questions_answered !== 1 ? "s" : ""} answered
                &nbsp;·&nbsp; Max difficulty reached: {summary.max_difficulty_reached}/3
              </p>
            </div>
            {summary.aggregate_scores?.overall != null && (
              <div style={{ textAlign: "right" }}>
                <p className="ts-label" style={{ textAlign: "right" }}>Interview Score</p>
                <p style={{ fontSize: 30, fontWeight: 900, color: scoreColor(summary.aggregate_scores.overall), lineHeight: 1 }}>
                  {pct(summary.aggregate_scores.overall)}
                </p>
                <p style={{ fontSize: 11, color: scoreColor(summary.aggregate_scores.overall), fontWeight: 600, marginTop: 2 }}>
                  {scoreLabel(summary.aggregate_scores.overall)}
                </p>
              </div>
            )}
          </div>

          {summary.aggregate_scores && (
            <>
              <div className="ts-hr" />
              <p className="ts-label">Aggregate Evaluation</p>
              <div className="ts-grid3">
                {[
                  { label: "Thinking Process", key: "thinking_process" },
                  { label: "Clarity",          key: "clarity" },
                  { label: "Decision Making",  key: "decision_making" },
                ].map(({ label, key }) => {
                  const val = (summary.aggregate_scores as any)[key] ?? 0;
                  return (
                    <div key={key} className="ts-eval-box">
                      <div className="ts-eval-score" style={{ color: scoreColor(val) }}>
                        {pct(val)}
                      </div>
                      <div className="ts-eval-label">{label}</div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* CTA */}
      {done && (
        <div style={{ marginTop: 14 }}>
          {decisionError && (
            <div className="ts-alert ts-alert-err" style={{ marginBottom: 10 }}>
              {decisionError}
            </div>
          )}
          <button
            className="ts-btn ts-btn-primary ts-btn-lg"
            onClick={onDecision}
            disabled={runningDecision}
          >
            {runningDecision
              ? <><span className="ts-spin" style={{ marginRight: 4 }} /> Running decision panel…</>
              : "Run Decision Panel →"}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── DecisionPanel ─────────────────────────────────────────────────────────────

function DecisionPanel({
  decision,
  talentScores,
  interviewSummary,
  onRerun,
  rerunning,
}: {
  decision: DecisionResult;
  talentScores: CandidateAnalysis["scores"] | undefined;
  interviewSummary: InterviewSummary | null;
  onRerun: () => void;
  rerunning: boolean;
}) {
  const [showDebate, setShowDebate] = useState(false);

  const bannerColor =
    decision.final_decision === "HIRE" ? "#15803d" :
    decision.final_decision === "HOLD" ? "#92400e" : "#b91c1c";

  // AI one-line summary: first sentence of debate_summary
  const aiSummary = decision.debate_summary
    ? decision.debate_summary.split(/[.!?]/)[0]?.trim() + "."
    : null;

  return (
    <div>
      {/* AI summary line */}
      {aiSummary && (
        <div className="ts-summary-bar" style={{ marginBottom: 10 }}>
          <span className="ts-summary-bar-icon">✦</span>
          <span>{aiSummary}</span>
        </div>
      )}

      {/* Verdict banner */}
      <div
        className="ts-card"
        style={{ borderLeft: `4px solid ${bannerColor}`, marginBottom: 10 }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div>
            <p className="ts-meta" style={{ marginBottom: 6 }}>Final Decision — {decision.candidate_name}</p>
            <p className={`ts-verdict ts-verdict-${decision.final_decision}`}>
              {decision.final_decision}
            </p>
          </div>
          <div style={{ display: "flex", gap: 20 }}>
            <div>
              <p className="ts-label">Confidence</p>
              <p style={{ fontSize: 18, fontWeight: 800, color: "#0d111a", lineHeight: 1 }}>
                {pct(decision.confidence)}%
              </p>
            </div>
            <div>
              <p className="ts-label">Consensus</p>
              <p style={{ fontSize: 18, fontWeight: 800, color: "#0d111a", lineHeight: 1 }}>
                {decision.consensus.unanimous
                  ? "Unanimous"
                  : `${pct(decision.consensus.consensus_strength)}%`}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Score summary: Talent + Interview side-by-side */}
      {(talentScores || interviewSummary?.aggregate_scores) && (
        <div className="ts-grid2" style={{ marginBottom: 10 }}>
          {talentScores && (
            <div className="ts-score-tile">
              <p className="ts-label">Talent Score</p>
              <p className="ts-score-tile-val" style={{ color: scoreColor(talentScores.overall) }}>
                {pct(talentScores.overall)}
              </p>
              <p className="ts-score-tile-label">
                {scoreLabel(talentScores.overall)}
              </p>
            </div>
          )}
          {interviewSummary?.aggregate_scores?.overall != null && (
            <div className="ts-score-tile">
              <p className="ts-label">Interview Score</p>
              <p className="ts-score-tile-val" style={{ color: scoreColor(interviewSummary.aggregate_scores.overall) }}>
                {pct(interviewSummary.aggregate_scores.overall)}
              </p>
              <p className="ts-score-tile-label">
                {scoreLabel(interviewSummary.aggregate_scores.overall)}
              </p>
            </div>
          )}
          {!interviewSummary && talentScores && (
            <div className="ts-score-tile" style={{ opacity: 0.45 }}>
              <p className="ts-label">Interview Score</p>
              <p className="ts-score-tile-val" style={{ color: "#9ca3af" }}>—</p>
              <p className="ts-score-tile-label">Not conducted</p>
            </div>
          )}
        </div>
      )}

      {/* Agent verdicts */}
      <div className="ts-card" style={{ marginBottom: 10 }}>
        <p className="ts-label">Agent Panel</p>
        {decision.agent_evaluations.map((a) => (
          <div key={a.agent} className="ts-agent-row">
            <div style={{ flex: 1 }}>
              <p className="ts-head" style={{ fontSize: 13 }}>{a.agent}</p>
              <p className="ts-meta" style={{ textTransform: "capitalize" }}>
                {a.perspective.replace(/_/g, " ")} perspective
              </p>
            </div>
            <div className="ts-bar-track" style={{ maxWidth: 90, flexShrink: 0 }}>
              <div
                className="ts-bar-fill"
                style={{
                  width: `${pct(a.confidence)}%`,
                  background:
                    a.verdict === "HIRE" ? "#15803d" :
                    a.verdict === "HOLD" ? "#92400e" : "#b91c1c",
                }}
              />
            </div>
            <span className="ts-meta" style={{ width: 32, textAlign: "right", flexShrink: 0 }}>
              {pct(a.confidence)}%
            </span>
            <VerdictBadge verdict={a.verdict} />
          </div>
        ))}
      </div>

      {/* Strengths + Concerns */}
      <div className="ts-grid2" style={{ marginBottom: 10 }}>
        {decision.all_observations.length > 0 && (
          <div className="ts-card">
            <p className="ts-label" style={{ color: "#15803d" }}>Strengths</p>
            <ul className="ts-list">
              {decision.all_observations.slice(0, 4).map((o, i) => <li key={i}>{o}</li>)}
            </ul>
          </div>
        )}
        {decision.all_concerns.length > 0 && (
          <div className="ts-card">
            <p className="ts-label" style={{ color: "#92400e" }}>Concerns</p>
            <ul className="ts-list">
              {decision.all_concerns.slice(0, 4).map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          </div>
        )}
      </div>

      {/* Disagreements */}
      {decision.disagreements.length > 0 && (
        <div className="ts-card" style={{ marginBottom: 10 }}>
          <p className="ts-label" style={{ color: "#92400e" }}>Dissenting Views</p>
          {decision.disagreements.map((d, i) => (
            <div key={i} style={{ paddingBottom: i < decision.disagreements.length - 1 ? 10 : 0, marginBottom: i < decision.disagreements.length - 1 ? 10 : 0, borderBottom: i < decision.disagreements.length - 1 ? "1px solid #e3e6ea" : "none" }}>
              <p className="ts-head" style={{ fontSize: 13, marginBottom: 2 }}>
                {d.agent}
                <span style={{ fontWeight: 400, color: "#b91c1c" }}> — voted {d.verdict}</span>
              </p>
              <p className="ts-body">{d.dissent_reason}</p>
            </div>
          ))}
        </div>
      )}

      {/* Debate transcript (collapsible) */}
      {decision.debate_summary && (
        <div className="ts-card" style={{ marginBottom: 14 }}>
          <button
            className="ts-btn ts-btn-ghost ts-btn-sm"
            style={{ padding: 0, fontWeight: 600, color: "#374151" }}
            onClick={() => setShowDebate(!showDebate)}
          >
            {showDebate ? "▼" : "►"}&nbsp; Full Debate Transcript
          </button>
          {showDebate && (
            <p className="ts-body" style={{ marginTop: 14, whiteSpace: "pre-line", lineHeight: 1.75 }}>
              {decision.debate_summary}
            </p>
          )}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: "flex", gap: 8 }}>
        <button className="ts-btn ts-btn-outline" onClick={onRerun} disabled={rerunning}>
          {rerunning ? <><span className="ts-spin" style={{ marginRight: 4 }} /> Re-running…</> : "Re-run Panel"}
        </button>
      </div>
    </div>
  );
}

// ─── WorkflowPage ───────────────────────────────────────────────────────────────

export default function WorkflowPage() {
  const [phase, setPhase]           = useState<Phase>("upload");
  const [candidate, setCandidate]   = useState<Candidate | null>(null);

  // Interview state
  const [sessionId, setSessionId]       = useState<string | null>(null);
  const [currentQ, setCurrentQ]         = useState<InterviewQuestion | null>(null);
  const [history, setHistory]           = useState<QA[]>([]);
  const [done, setDone]                 = useState(false);
  const [summary, setSummary]           = useState<InterviewSummary | null>(null);
  const [submitting, setSubmitting]     = useState(false);
  const [interviewErr, setInterviewErr] = useState<string | null>(null);
  const [starting, setStarting]         = useState(false);

  // Decision state
  const [decision, setDecision]         = useState<DecisionResult | null>(null);
  const [runningDec, setRunningDec]     = useState(false);
  const [decisionErr, setDecisionErr]   = useState<string | null>(null);

  // ── Handlers ──────────────────────────────────────────────────

  function handleUploaded(c: Candidate) {
    setCandidate(c);
    setPhase("analysis");
  }

  function resetAll() {
    setPhase("upload");
    setCandidate(null);
    setSessionId(null);
    setCurrentQ(null);
    setHistory([]);
    setDone(false);
    setSummary(null);
    setSubmitting(false);
    setInterviewErr(null);
    setStarting(false);
    setDecision(null);
    setRunningDec(false);
    setDecisionErr(null);
  }

  async function startInterview() {
    if (!candidate) return;
    setStarting(true);
    setInterviewErr(null);
    try {
      const session = await interviewApi.createSession({
        candidate_id: candidate.id,
        candidate_name: candidate.name,
        role: candidate.role_applied,
      });
      setSessionId(session.session_id);
      setCurrentQ(session.first_question ?? null);
      setPhase("interview");
    } catch (e: any) {
      setInterviewErr(e.message ?? "Could not start interview.");
    } finally {
      setStarting(false);
    }
  }

  async function handleAnswer(answer: string) {
    if (!sessionId || !currentQ?.question_id) return;
    setSubmitting(true);
    setInterviewErr(null);
    try {
      const res = await interviewApi.submitAnswer(sessionId, currentQ.question_id, answer);
      const evalScores =
        res.evaluation?.evaluation?.scores ??
        res.evaluation?.scores ?? {};
      setHistory((h) => [
        ...h,
        {
          questionId: currentQ.question_id!,
          questionText: currentQ.question!,
          qNumber: currentQ.question_number ?? h.length + 1,
          category: currentQ.category ?? "",
          answer,
          evalScores,
        },
      ]);
      if (res.next_question?.status === "complete") {
        await endInterview();
      } else {
        setCurrentQ(res.next_question);
      }
    } catch (e: any) {
      setInterviewErr(e.message ?? "Failed to submit answer.");
    } finally {
      setSubmitting(false);
    }
  }

  async function endInterview() {
    setDone(true);
    if (!sessionId) return;
    try {
      const s = await interviewApi.getSummary(sessionId);
      setSummary(s);
    } catch {}
  }

  async function runDecision() {
    if (!candidate?.analysis) return;
    setRunningDec(true);
    setDecisionErr(null);
    try {
      const result = await decisionApi.run({
        candidate_id: candidate.id,
        candidate_analysis: candidate.analysis as CandidateAnalysis,
        interview_session_id: sessionId ?? undefined,
      });
      setDecision(result);
      setPhase("decision");
    } catch (e: any) {
      setDecisionErr(e.message ?? "Decision panel failed.");
    } finally {
      setRunningDec(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────

  return (
    <div style={{ minHeight: "100vh", background: "#f7f8fa" }}>
      {/* Nav */}
      <nav className="ts-nav">
        <div className="ts-nav-inner">
          <span className="ts-nav-brand">TalentScope</span>
          <span className="ts-nav-sep" />
          <span className="ts-nav-label">Hiring Review</span>
          {candidate && (
            <>
              <span className="ts-nav-sep" />
              <span className="ts-nav-label" style={{ color: "#374151", fontWeight: 500 }}>
                {candidate.name}
              </span>
            </>
          )}
          <div style={{ marginLeft: "auto" }}>
            {candidate && (
              <button onClick={resetAll} className="ts-btn ts-btn-ghost ts-btn-sm">
                ← New Review
              </button>
            )}
          </div>
        </div>
      </nav>

      <div className="ts-main">
        {/* Progress indicator */}
        <ProgressIndicator phase={phase} />

        {/* ── 01 Upload ── */}
        <div>
          <div className="ts-step-head">
            <span className="ts-step-num">01</span>
            <span className="ts-step-name">Upload Resume</span>
            {candidate && <span className="ts-step-done">✓ Done</span>}
          </div>

          {!candidate ? (
            <UploadPanel onUploaded={handleUploaded} />
          ) : (
            <div className="ts-card" style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px" }}>
              <div style={{ flex: 1 }}>
                <p className="ts-head">{candidate.name}</p>
                <p className="ts-meta">{candidate.email}{candidate.phone ? ` · ${candidate.phone}` : ""}</p>
              </div>
              <span className="ts-badge ts-badge-neutral">PDF Uploaded</span>
            </div>
          )}
        </div>

        {/* ── 02 Analysis ── */}
        {phase !== "upload" && candidate && (
          <>
            <div className="ts-step-connector" />
            <div>
              <div className="ts-step-head">
                <span className="ts-step-num">02</span>
                <span className="ts-step-name">Candidate Analysis</span>
              </div>
              <CandidatePanel
                candidate={candidate}
                onStartInterview={startInterview}
                onSkipToDecision={runDecision}
                startingInterview={starting}
                skippingDecision={runningDec && phase === "analysis"}
                error={interviewErr}
              />
            </div>
          </>
        )}

        {/* ── 03 Interview ── */}
        {(phase === "interview" || phase === "decision") && (
          <>
            <div className="ts-step-connector" />
            <div>
              <div className="ts-step-head">
                <span className="ts-step-num">03</span>
                <span className="ts-step-name">AI Interview</span>
                {done && (
                  <span className="ts-step-done">
                    ✓ {history.length} question{history.length !== 1 ? "s" : ""} completed
                  </span>
                )}
              </div>
              <InterviewPanel
                currentQ={currentQ}
                history={history}
                done={done}
                summary={summary}
                submitting={submitting}
                error={interviewErr}
                onAnswer={handleAnswer}
                onEnd={endInterview}
                onDecision={runDecision}
                runningDecision={runningDec}
                decisionError={decisionErr}
              />
            </div>
          </>
        )}

        {/* ── 04 Decision ── */}
        {phase === "decision" && (
          <>
            <div className="ts-step-connector" />
            <div>
              <div className="ts-step-head">
                <span className="ts-step-num">04</span>
                <span className="ts-step-name">Hiring Decision</span>
              </div>

              {runningDec && !decision ? (
                <div className="ts-card" style={{ textAlign: "center", padding: "48px 24px" }}>
                  <span className="ts-spin ts-spin-lg" style={{ display: "block", margin: "0 auto 14px" }} />
                  <p className="ts-head">Three agents deliberating…</p>
                  <p className="ts-meta" style={{ marginTop: 4 }}>
                    Each agent evaluates independently, then the panel reaches consensus.
                  </p>
                </div>
              ) : decision ? (
                <DecisionPanel
                  decision={decision}
                  talentScores={candidate?.analysis?.scores}
                  interviewSummary={summary}
                  onRerun={runDecision}
                  rerunning={runningDec}
                />
              ) : (
                <div className="ts-card">
                  {decisionErr && (
                    <div className="ts-alert ts-alert-err" style={{ marginBottom: 12 }}>{decisionErr}</div>
                  )}
                  <button
                    className="ts-btn ts-btn-primary ts-btn-lg"
                    onClick={runDecision}
                    disabled={runningDec}
                  >
                    Run Decision Panel
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
