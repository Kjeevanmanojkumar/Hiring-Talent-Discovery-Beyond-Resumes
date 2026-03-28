"use client";

import { useState, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { interviewApi, type InterviewQuestion } from "@/lib/api";

function ScoreValue({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color =
    pct >= 70 ? "#16a34a" : pct >= 50 ? "#2563eb" : pct >= 35 ? "#b45309" : "#dc2626";
  return <span style={{ fontWeight: 600, color }}>{pct}</span>;
}

function DifficultyPips({ level }: { level: number }) {
  return (
    <span style={{ display: "inline-flex", gap: 3, alignItems: "center" }}>
      {[1, 2, 3].map((l) => (
        <span
          key={l}
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: l <= level ? "#2563eb" : "#e5e7eb",
            display: "inline-block",
          }}
        />
      ))}
      <span style={{ fontSize: 11, color: "#9ca3af", marginLeft: 2 }}>L{level}</span>
    </span>
  );
}

function InterviewContent() {
  const searchParams = useSearchParams();
  const candidateId = searchParams.get("candidateId") || "";
  const candidateName = searchParams.get("candidateName") || "Candidate";

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<InterviewQuestion | null>(null);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [complete, setComplete] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  async function startInterview() {
    setStarting(true);
    setError(null);
    try {
      const session = await interviewApi.createSession({
        candidate_id: candidateId,
        candidate_name: candidateName,
      });
      setSessionId(session.session_id);
      if (session.first_question) setCurrentQuestion(session.first_question);
    } catch (err: any) {
      setError(err.message);
    }
    setStarting(false);
  }

  async function submitAnswer() {
    if (!sessionId || !currentQuestion?.question_id || !answer.trim()) return;
    setSubmitting(true);
    try {
      const result = await interviewApi.submitAnswer(
        sessionId,
        currentQuestion.question_id,
        answer
      );
      setHistory((prev) => [
        ...prev,
        {
          question: currentQuestion.question,
          answer,
          evaluation: result.evaluation,
          category: currentQuestion.category,
          difficulty: currentQuestion.difficulty,
          questionNumber: currentQuestion.question_number,
        },
      ]);
      setAnswer("");
      if (result.next_question?.status === "complete") {
        setComplete(true);
        const s = await interviewApi.getSummary(sessionId);
        setSummary(s);
      } else {
        setCurrentQuestion(result.next_question);
      }
    } catch (err: any) {
      setError(err.message);
    }
    setSubmitting(false);
  }

  async function endInterview() {
    if (!sessionId) return;
    setComplete(true);
    try {
      const s = await interviewApi.getSummary(sessionId);
      setSummary(s);
    } catch {}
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
          <span style={{ color: "#374151", fontSize: 13, fontWeight: 500 }}>Interview</span>
          {candidateName && (
            <>
              <span style={{ width: 1, height: 16, background: "#e5e7eb", display: "inline-block" }} />
              <span style={{ color: "#6b7280", fontSize: 13 }}>{candidateName}</span>
            </>
          )}
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
            {sessionId && !complete && (
              <button onClick={endInterview} className="btn btn-secondary" style={{ fontSize: 12 }}>
                End Interview
              </button>
            )}
            <Link href="/dashboard" className="btn btn-ghost" style={{ fontSize: 13 }}>
              ← Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 800, margin: "0 auto", padding: "32px 24px" }}>
        {/* Start screen */}
        {!sessionId && !complete && (
          <div className="card" style={{ textAlign: "center", padding: "48px 32px" }}>
            <h1 style={{ fontSize: 20, fontWeight: 600, color: "#111827", marginBottom: 8 }}>
              Structured Interview
            </h1>
            <p style={{ fontSize: 14, color: "#6b7280", marginBottom: 4, lineHeight: 1.6 }}>
              Candidate: <strong style={{ color: "#374151" }}>{candidateName}</strong>
            </p>
            <p style={{ fontSize: 13, color: "#9ca3af", marginBottom: 28, lineHeight: 1.6 }}>
              The AI interviewer asks questions and adapts difficulty based on responses.
              Questions cover technical depth, clarity of thought, and decision-making.
            </p>

            {error && (
              <div className="alert alert-error" style={{ marginBottom: 16, textAlign: "left" }}>
                {error}
              </div>
            )}

            {!candidateId ? (
              <div className="alert alert-info" style={{ marginBottom: 16 }}>
                No candidate selected.{" "}
                <Link href="/dashboard" style={{ color: "#1d4ed8" }}>
                  Go to Dashboard
                </Link>{" "}
                and click Interview next to a candidate.
              </div>
            ) : (
              <button
                onClick={startInterview}
                disabled={starting}
                className="btn btn-primary"
                style={{ fontSize: 14, padding: "10px 24px" }}
              >
                {starting ? (
                  <><span className="spinner" /> Starting…</>
                ) : (
                  "Begin Interview"
                )}
              </button>
            )}
          </div>
        )}

        {/* Active interview */}
        {sessionId && !complete && (
          <div>
            {/* Progress indicator */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 20,
              }}
            >
              <p style={{ fontSize: 13, color: "#6b7280" }}>
                Questions answered: <strong style={{ color: "#374151" }}>{history.length}</strong>
              </p>
              {currentQuestion && (
                <DifficultyPips level={currentQuestion.current_difficulty_level || 1} />
              )}
            </div>

            {/* Past Q&As */}
            {history.map((h, i) => {
              const scores =
                h.evaluation?.evaluation?.scores || h.evaluation?.scores || {};
              return (
                <div
                  key={i}
                  className="card"
                  style={{ marginBottom: 12, opacity: 0.85 }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ fontSize: 11, color: "#9ca3af" }}>
                      Q{h.questionNumber}
                    </span>
                    {h.category && (
                      <span className="tag">{h.category}</span>
                    )}
                    <DifficultyPips level={h.difficulty || 1} />
                  </div>
                  <p style={{ fontSize: 14, fontWeight: 500, color: "#111827", marginBottom: 8 }}>
                    {h.question}
                  </p>
                  <div
                    style={{
                      background: "#f9fafb",
                      border: "1px solid #e5e7eb",
                      borderRadius: 6,
                      padding: "10px 14px",
                      fontSize: 13,
                      color: "#374151",
                      lineHeight: 1.6,
                      marginBottom: 10,
                    }}
                  >
                    {h.answer}
                  </div>
                  {Object.keys(scores).length > 0 && (
                    <div style={{ display: "flex", gap: 16, fontSize: 12 }}>
                      {Object.entries(scores).map(([key, val]) => (
                        <span key={key} style={{ color: "#6b7280" }}>
                          {key.replace(/_/g, " ")}:{" "}
                          <ScoreValue value={val as number} />
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Current question */}
            {currentQuestion?.question && (
              <div className="card">
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <span style={{ fontSize: 11, color: "#9ca3af" }}>
                    Q{currentQuestion.question_number}
                  </span>
                  {currentQuestion.category && (
                    <span className="tag">{currentQuestion.category}</span>
                  )}
                  <DifficultyPips level={currentQuestion.difficulty || 1} />
                </div>

                <p
                  style={{
                    fontSize: 15,
                    fontWeight: 500,
                    color: "#111827",
                    marginBottom: 16,
                    lineHeight: 1.6,
                  }}
                >
                  {currentQuestion.question}
                </p>

                {error && (
                  <div className="alert alert-error" style={{ marginBottom: 12 }}>
                    {error}
                  </div>
                )}

                <textarea
                  ref={textareaRef}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type your answer here…"
                  rows={5}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submitAnswer();
                  }}
                />

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginTop: 10,
                  }}
                >
                  <span style={{ fontSize: 12, color: "#9ca3af" }}>
                    {answer.split(/\s+/).filter(Boolean).length} words · Ctrl+Enter to submit
                  </span>
                  <button
                    onClick={submitAnswer}
                    disabled={submitting || !answer.trim()}
                    className="btn btn-primary"
                    style={{ fontSize: 13 }}
                  >
                    {submitting ? (
                      <><span className="spinner" /> Evaluating…</>
                    ) : (
                      "Submit Answer"
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Summary / complete */}
        {complete && summary && (
          <div>
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 600, color: "#111827" }}>
                    Interview Complete
                  </h2>
                  <p style={{ fontSize: 13, color: "#6b7280", marginTop: 2 }}>
                    {summary.questions_answered} questions answered · Max difficulty: Level{" "}
                    {summary.max_difficulty_reached}
                  </p>
                </div>
                <span className="badge badge-interviewed">Completed</span>
              </div>

              <hr className="divider" style={{ margin: "16px 0" }} />

              <p className="section-label">Aggregate Scores</p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                {Object.entries(summary.aggregate_scores || {}).map(([key, val]) => (
                  <div
                    key={key}
                    style={{
                      background: "#f9fafb",
                      border: "1px solid #e5e7eb",
                      borderRadius: 6,
                      padding: "12px 14px",
                    }}
                  >
                    <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 4, textTransform: "capitalize" }}>
                      {key.replace(/_/g, " ")}
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 700 }}>
                      <ScoreValue value={val as number} />
                    </div>
                    <div className="score-bar-track" style={{ marginTop: 8 }}>
                      <div
                        className="score-bar-fill"
                        style={{ width: `${(val as number) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <Link
                  href={`/decision?candidateId=${candidateId}&sessionId=${sessionId}`}
                  className="btn btn-primary"
                  style={{ fontSize: 13 }}
                >
                  Proceed to Decision Panel →
                </Link>
                <Link href="/dashboard" className="btn btn-secondary" style={{ fontSize: 13 }}>
                  Back to Dashboard
                </Link>
              </div>
            </div>
          </div>
        )}

        {complete && !summary && (
          <div className="card" style={{ textAlign: "center", padding: 40 }}>
            <div className="spinner" style={{ width: 24, height: 24, margin: "0 auto 12px" }} />
            <p style={{ fontSize: 14, color: "#6b7280" }}>Generating summary…</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default function InterviewPage() {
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
      <InterviewContent />
    </Suspense>
  );
}
