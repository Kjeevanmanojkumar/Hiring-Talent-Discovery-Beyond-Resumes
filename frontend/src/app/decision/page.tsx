"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  decisionApi,
  candidatesApi,
  type DecisionResult,
  type AgentEvaluation,
} from "@/lib/api";

function VerdictBadge({ verdict }: { verdict: string }) {
  const cls =
    verdict === "HIRE"
      ? "verdict-hire"
      : verdict === "HOLD"
      ? "verdict-hold"
      : "verdict-reject";
  return (
    <span className={`badge ${cls}`} style={{ fontSize: 12, padding: "3px 10px", fontWeight: 600 }}>
      {verdict}
    </span>
  );
}

function AgentRow({
  agent,
  expanded,
  onToggle,
}: {
  agent: AgentEvaluation;
  expanded: boolean;
  onToggle: () => void;
}) {
  const scores = agent.scores || agent.risk_scores || {};

  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 6,
        overflow: "hidden",
        background: "#fff",
        marginBottom: 8,
      }}
    >
      {/* Header row */}
      <button
        onClick={onToggle}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "14px 16px",
          background: "transparent",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1 }}>
          <div>
            <p style={{ fontWeight: 600, fontSize: 14, color: "#111827" }}>
              {agent.agent}
            </p>
            <p style={{ fontSize: 12, color: "#9ca3af", textTransform: "capitalize" }}>
              {agent.perspective.replace(/_/g, " ")}
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {/* Confidence */}
          <div style={{ textAlign: "right" }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>
              {Math.round(agent.confidence * 100)}%
            </p>
            <p style={{ fontSize: 11, color: "#9ca3af" }}>confidence</p>
          </div>
          <VerdictBadge verdict={agent.verdict} />
          <span style={{ fontSize: 12, color: "#9ca3af" }}>{expanded ? "▲" : "▼"}</span>
        </div>
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div
          style={{
            borderTop: "1px solid #f3f4f6",
            padding: "16px",
            background: "#fafafa",
          }}
        >
          {/* Scores grid */}
          {Object.keys(scores).length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <p className="section-label">Scores</p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                  gap: 8,
                }}
              >
                {Object.entries(scores).map(([key, val]) => (
                  <div
                    key={key}
                    style={{
                      background: "#fff",
                      border: "1px solid #e5e7eb",
                      borderRadius: 4,
                      padding: "8px 10px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 11,
                        color: "#9ca3af",
                        textTransform: "capitalize",
                        marginBottom: 2,
                      }}
                    >
                      {key.replace(/_/g, " ")}
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 600, color: "#111827" }}>
                      {Math.round((val as number) * 100)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Observations */}
          {agent.observations.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <p className="section-label" style={{ color: "#16a34a" }}>
                Observations
              </p>
              {agent.observations.map((o, i) => (
                <p key={i} style={{ fontSize: 13, color: "#374151", marginBottom: 4, lineHeight: 1.5 }}>
                  ✓ {o}
                </p>
              ))}
            </div>
          )}

          {/* Concerns */}
          {agent.concerns.length > 0 && (
            <div>
              <p className="section-label" style={{ color: "#dc2626" }}>
                Concerns
              </p>
              {agent.concerns.map((c, i) => (
                <p key={i} style={{ fontSize: 13, color: "#374151", marginBottom: 4, lineHeight: 1.5 }}>
                  ⚠ {c}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DecisionContent() {
  const searchParams = useSearchParams();
  const candidateId = searchParams.get("candidateId") || "";
  const sessionId = searchParams.get("sessionId") || undefined;

  const [decision, setDecision] = useState<DecisionResult | null>(null);
  const [candidateName, setCandidateName] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedAgent, setExpandedAgent] = useState<string | null>(null);
  const [showDebate, setShowDebate] = useState(false);

  async function runPanel() {
    if (!candidateId) return;
    setLoading(true);
    setError(null);
    try {
      const c = await candidatesApi.get(candidateId);
      setCandidateName(c.name);
      if (!c.analysis) {
        setError(
          "This candidate has no analysis data. Upload a resume and ensure it was analyzed first."
        );
        setLoading(false);
        return;
      }
      const result = await decisionApi.run({
        candidate_id: candidateId,
        candidate_analysis: c.analysis,
        interview_session_id: sessionId,
      });
      setDecision(result);
    } catch (err: any) {
      setError(err.message);
    }
    setLoading(false);
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f9fafb" }}>
      {/* Top bar */}
      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/" style={{ fontWeight: 600, fontSize: 15, color: "#111827", textDecoration: "none" }}>
            TalentScope
          </Link>
          <span style={{ width: 1, height: 16, background: "#e5e7eb", display: "inline-block" }} />
          <span style={{ color: "#374151", fontSize: 13, fontWeight: 500 }}>Decision Panel</span>
          {(candidateName || decision?.candidate_name) && (
            <>
              <span style={{ width: 1, height: 16, background: "#e5e7eb", display: "inline-block" }} />
              <span style={{ color: "#6b7280", fontSize: 13 }}>
                {candidateName || decision?.candidate_name}
              </span>
            </>
          )}
          <div style={{ marginLeft: "auto" }}>
            <Link href="/dashboard" className="btn btn-ghost" style={{ fontSize: 13 }}>
              ← Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 900, margin: "0 auto", padding: "32px 24px" }}>
        {/* Pre-run state */}
        {!decision && !loading && (
          <div className="card" style={{ textAlign: "center", padding: "48px 32px" }}>
            <h1 style={{ fontSize: 20, fontWeight: 600, color: "#111827", marginBottom: 8 }}>
              Multi-Agent Decision Panel
            </h1>
            <p style={{ fontSize: 14, color: "#6b7280", marginBottom: 28, lineHeight: 1.6, maxWidth: 500, margin: "0 auto 28px" }}>
              Three AI agents — Recruiter, Hiring Manager, and Risk Analyst — independently
              evaluate the candidate and produce a final hiring recommendation.
            </p>

            {error && (
              <div className="alert alert-error" style={{ marginBottom: 16, textAlign: "left" }}>
                {error}
              </div>
            )}

            {!candidateId ? (
              <div className="alert alert-info" style={{ textAlign: "left" }}>
                No candidate selected.{" "}
                <Link href="/dashboard" style={{ color: "#1d4ed8" }}>
                  Go to the Dashboard
                </Link>{" "}
                and click Decision next to a candidate.
              </div>
            ) : (
              <button
                onClick={runPanel}
                className="btn btn-primary"
                style={{ fontSize: 14, padding: "10px 24px" }}
              >
                Run Decision Panel
              </button>
            )}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="card" style={{ textAlign: "center", padding: "48px 32px" }}>
            <div className="spinner" style={{ width: 24, height: 24, margin: "0 auto 16px" }} />
            <p style={{ fontSize: 14, fontWeight: 500, color: "#374151" }}>
              Panel deliberating…
            </p>
            <p style={{ fontSize: 13, color: "#9ca3af", marginTop: 4 }}>
              Three agents are analyzing independently. This may take a moment.
            </p>
          </div>
        )}

        {/* Results */}
        {decision && (
          <div>
            {/* Final verdict banner */}
            <div
              className="card"
              style={{
                marginBottom: 20,
                borderLeft: `4px solid ${
                  decision.final_decision === "HIRE"
                    ? "#16a34a"
                    : decision.final_decision === "HOLD"
                    ? "#b45309"
                    : "#dc2626"
                }`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <p style={{ fontSize: 12, color: "#9ca3af", marginBottom: 4 }}>
                    Final decision for {decision.candidate_name}
                  </p>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                      style={{
                        fontSize: 22,
                        fontWeight: 700,
                        color:
                          decision.final_decision === "HIRE"
                            ? "#16a34a"
                            : decision.final_decision === "HOLD"
                            ? "#b45309"
                            : "#dc2626",
                      }}
                    >
                      {decision.final_decision}
                    </span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 24, fontSize: 13 }}>
                  <div>
                    <p style={{ color: "#9ca3af", fontSize: 11, marginBottom: 2 }}>Confidence</p>
                    <p style={{ fontWeight: 600, color: "#111827" }}>
                      {Math.round(decision.confidence * 100)}%
                    </p>
                  </div>
                  <div>
                    <p style={{ color: "#9ca3af", fontSize: 11, marginBottom: 2 }}>Consensus</p>
                    <p style={{ fontWeight: 600, color: "#111827" }}>
                      {decision.consensus.unanimous
                        ? "Unanimous"
                        : `${Math.round(decision.consensus.consensus_strength * 100)}% majority`}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Agent evaluations */}
            <div style={{ marginBottom: 20 }}>
              <p className="section-label">Agent Evaluations</p>
              {decision.agent_evaluations.map((agent) => (
                <AgentRow
                  key={agent.agent}
                  agent={agent}
                  expanded={expandedAgent === agent.agent}
                  onToggle={() =>
                    setExpandedAgent(expandedAgent === agent.agent ? null : agent.agent)
                  }
                />
              ))}
            </div>

            {/* Disagreements */}
            {decision.disagreements.length > 0 && (
              <div className="card" style={{ marginBottom: 16 }}>
                <p className="section-label" style={{ color: "#b45309" }}>
                  Dissenting Views
                </p>
                {decision.disagreements.map((d, i) => (
                  <div
                    key={i}
                    style={{
                      paddingBottom: i < decision.disagreements.length - 1 ? 12 : 0,
                      marginBottom: i < decision.disagreements.length - 1 ? 12 : 0,
                      borderBottom:
                        i < decision.disagreements.length - 1
                          ? "1px solid #f3f4f6"
                          : "none",
                    }}
                  >
                    <p style={{ fontSize: 13, fontWeight: 500, color: "#111827", marginBottom: 2 }}>
                      {d.agent} — <span style={{ color: "#dc2626" }}>{d.verdict}</span>
                    </p>
                    <p style={{ fontSize: 13, color: "#6b7280", lineHeight: 1.5 }}>
                      {d.dissent_reason}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Tradeoffs */}
            {decision.tradeoffs.length > 0 && (
              <div className="card" style={{ marginBottom: 16 }}>
                <p className="section-label">Tradeoffs</p>
                {decision.tradeoffs.map((t, i) => (
                  <p
                    key={i}
                    style={{ fontSize: 13, color: "#374151", marginBottom: 6, lineHeight: 1.5 }}
                  >
                    ↔ {t}
                  </p>
                ))}
              </div>
            )}

            {/* Observations & Concerns */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
                marginBottom: 16,
              }}
            >
              <div className="card">
                <p className="section-label" style={{ color: "#16a34a" }}>
                  Strengths
                </p>
                {decision.all_observations.length > 0 ? (
                  decision.all_observations.map((o, i) => (
                    <p key={i} style={{ fontSize: 13, color: "#374151", marginBottom: 4, lineHeight: 1.5 }}>
                      ✓ {o}
                    </p>
                  ))
                ) : (
                  <p style={{ fontSize: 13, color: "#9ca3af" }}>None noted</p>
                )}
              </div>
              <div className="card">
                <p className="section-label" style={{ color: "#dc2626" }}>
                  Concerns
                </p>
                {decision.all_concerns.length > 0 ? (
                  decision.all_concerns.map((c, i) => (
                    <p key={i} style={{ fontSize: 13, color: "#374151", marginBottom: 4, lineHeight: 1.5 }}>
                      ⚠ {c}
                    </p>
                  ))
                ) : (
                  <p style={{ fontSize: 13, color: "#9ca3af" }}>No major concerns</p>
                )}
              </div>
            </div>

            {/* Debate transcript (collapsed) */}
            {decision.debate_summary && (
              <div className="card" style={{ marginBottom: 20 }}>
                <button
                  onClick={() => setShowDebate(!showDebate)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: 13,
                    fontWeight: 500,
                    color: "#374151",
                    padding: 0,
                    marginBottom: showDebate ? 12 : 0,
                  }}
                >
                  <span>{showDebate ? "▼" : "►"}</span> Full Debate Transcript
                </button>
                {showDebate && (
                  <div
                    style={{
                      fontSize: 13,
                      color: "#374151",
                      lineHeight: 1.7,
                      whiteSpace: "pre-line",
                      borderTop: "1px solid #f3f4f6",
                      paddingTop: 12,
                    }}
                  >
                    {decision.debate_summary}
                  </div>
                )}
              </div>
            )}

            {/* Actions */}
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={runPanel} className="btn btn-secondary" style={{ fontSize: 13 }}>
                Re-run Panel
              </button>
              <Link href="/dashboard" className="btn btn-primary" style={{ fontSize: 13 }}>
                Back to Dashboard
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function DecisionPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#f9fafb",
            gap: 10,
            color: "#6b7280",
            fontSize: 13,
          }}
        >
          <div className="spinner" /> Loading…
        </div>
      }
    >
      <DecisionContent />
    </Suspense>
  );
}
