"use client";

import Link from "next/link";

const STEPS = [
  { n: "01", title: "Upload Resume",     desc: "PDF parsed automatically. Name, role, skills, and experience extracted by AI." },
  { n: "02", title: "Review Analysis",   desc: "Talent score and full skill breakdown. Strengths and gaps identified." },
  { n: "03", title: "Run Interview",     desc: "Adaptive AI Q&A. Difficulty adjusts in real-time based on responses." },
  { n: "04", title: "Get Decision",      desc: "Three AI agents debate the candidate. Final verdict with confidence score." },
];

export default function HomePage() {
  return (
    <div style={{ minHeight: "100vh", background: "#f7f8fa" }}>
      <nav className="ts-nav">
        <div className="ts-nav-inner">
          <span className="ts-nav-brand">TalentScope</span>
          <span className="ts-nav-sep" />
          <span className="ts-nav-label">Internal Hiring Tool</span>
          <div style={{ marginLeft: "auto" }}>
            <Link href="/dashboard" className="ts-btn ts-btn-primary">
              Open Tool →
            </Link>
          </div>
        </div>
      </nav>

      <div style={{ maxWidth: 640, margin: "72px auto 0", padding: "0 24px" }}>
        <h1 style={{
          fontSize: 26, fontWeight: 700, color: "#0d111a",
          letterSpacing: "-0.025em", lineHeight: 1.28, marginBottom: 12,
        }}>
          Resume Review &amp; Hiring Intelligence
        </h1>
        <p style={{ fontSize: 15, color: "#3d4450", lineHeight: 1.7, marginBottom: 32 }}>
          Upload a candidate&apos;s resume. The system extracts their profile, runs an
          adaptive AI interview, and produces a structured hiring recommendation from
          a multi-agent panel — all in one workflow.
        </p>

        <div className="ts-hr" />

        <div style={{ margin: "28px 0 32px" }}>
          {STEPS.map((s, i) => (
            <div key={s.n} style={{ display: "flex", gap: 14, marginBottom: i < STEPS.length - 1 ? 20 : 0 }}>
              <div style={{
                width: 26, height: 26, borderRadius: "50%",
                background: "#2563eb", color: "#fff",
                fontSize: 10, fontWeight: 800, letterSpacing: "0.05em",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0, marginTop: 1,
              }}>
                {i + 1}
              </div>
              <div>
                <p style={{ fontSize: 14, fontWeight: 600, color: "#0d111a", marginBottom: 2 }}>
                  {s.title}
                </p>
                <p style={{ fontSize: 13, color: "#6b7280", lineHeight: 1.55 }}>{s.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="ts-hr" />

        <div style={{ marginTop: 28, display: "flex", alignItems: "center", gap: 12 }}>
          <Link href="/dashboard" className="ts-btn ts-btn-primary ts-btn-lg">
            Start Review
          </Link>
          <p className="ts-meta">
            Backend required at{" "}
            <code style={{ fontSize: 11, background: "#e3e6ea", padding: "1px 5px", borderRadius: 3 }}>
              localhost:8000
            </code>
          </p>
        </div>
      </div>
    </div>
  );
}
