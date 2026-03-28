/**
 * API Client — connects frontend to FastAPI backend.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(error.detail || "API request failed");
  }
  return res.json();
}

// ── Candidates ─────────────────────────────────────────────────────────────
export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role_applied: string;
  resume_text: string;
  github_data?: any;
  analysis?: CandidateAnalysis;
  overall_score?: number;
  status: string;
  tags: string[];
  applied_at: string;
  updated_at?: string;
}

export interface CandidateAnalysis {
  candidate_id: string;
  name: string;
  skills: { name: string; category: string }[];
  experience_years: number;
  scores: {
    skill_breadth: number;
    skill_depth: number;
    consistency: number;
    problem_solving: number;
    overall: number;
  };
  reasoning: {
    strengths: string[];
    concerns: string[];
    recommendation: string;
  };
  analyzed_at: string;
}

export interface TimelineEvent {
  id: string;
  candidate_id: string;
  event_type: string;
  title: string;
  description?: string;
  metadata?: any;
  created_at: string;
}

export const candidatesApi = {
  list: (params?: { status?: string; sort_by?: string; order?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<{ candidates: Candidate[]; total: number }>(
      `/candidates${query ? `?${query}` : ""}`
    );
  },
  get: (id: string) => request<Candidate>(`/candidates/${id}`),
  create: (data: {
    name: string;
    email: string;
    phone?: string;
    role_applied?: string;
    resume_text: string;
    github_data?: any;
    tags?: string[];
  }) =>
    request<Candidate>("/candidates", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<Candidate>) =>
    request<Candidate>(`/candidates/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    request<{ deleted: boolean }>(`/candidates/${id}`, { method: "DELETE" }),
  timeline: (id: string) =>
    request<{ events: TimelineEvent[] }>(`/candidates/${id}/timeline`),
  reanalyze: (id: string) =>
    request<Candidate>(`/candidates/${id}/analyze`, { method: "POST" }),
  uploadResume: async (file: File): Promise<Candidate> => {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${API_BASE}/candidates/upload`, {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(error.detail || "Upload failed");
    }
    return res.json();
  },
};

// ── Interview ──────────────────────────────────────────────────────────────
export interface InterviewQuestion {
  session_id: string;
  question_number?: number;
  question?: string;
  question_id?: string;
  category?: string;
  difficulty?: number;
  current_difficulty_level?: number;
  status?: string;
  message?: string;
}

export interface InterviewEvaluation {
  scores: {
    thinking_process: number;
    clarity: number;
    decision_making: number;
  };
  overall: number;
  word_count: number;
  difficulty: number;
}

export interface InterviewSession {
  session_id: string;
  candidate_id: string;
  candidate_name: string;
  role: string;
  started_at: string;
  first_question?: InterviewQuestion;
}

export interface InterviewSummary {
  session_id: string;
  candidate_id: string;
  candidate_name: string;
  role: string;
  started_at: string;
  completed_at: string;
  questions_answered: number;
  max_difficulty_reached: number;
  aggregate_scores: {
    thinking_process: number;
    clarity: number;
    decision_making: number;
    overall: number;
  };
  performance_trend: number[];
  question_details: any[];
}

export const interviewApi = {
  createSession: (data: {
    candidate_id: string;
    candidate_name: string;
    role?: string;
  }) =>
    request<InterviewSession>("/interview/sessions", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getSession: (sessionId: string) =>
    request<any>(`/interview/sessions/${sessionId}`),
  submitAnswer: (sessionId: string, questionId: string, answer: string) =>
    request<{ evaluation: any; next_question: InterviewQuestion }>(
      `/interview/sessions/${sessionId}/answer`,
      {
        method: "POST",
        body: JSON.stringify({ question_id: questionId, answer }),
      }
    ),
  getNextQuestion: (sessionId: string) =>
    request<InterviewQuestion>(`/interview/sessions/${sessionId}/next`),
  getSummary: (sessionId: string) =>
    request<InterviewSummary>(`/interview/sessions/${sessionId}/summary`),
  listSessions: () => request<{ sessions: any[] }>("/interview/sessions"),
};

// ── Decision ───────────────────────────────────────────────────────────────
export interface AgentEvaluation {
  agent: string;
  perspective: string;
  scores?: Record<string, number>;
  risk_scores?: Record<string, number>;
  verdict: string;
  confidence: number;
  observations: string[];
  concerns: string[];
}

export interface DecisionResult {
  decision_id?: string;
  candidate_id: string;
  candidate_name: string;
  final_decision: string;
  confidence: number;
  consensus: {
    unanimous: boolean;
    majority_verdict: string;
    consensus_strength: number;
  };
  agent_evaluations: AgentEvaluation[];
  disagreements: { agent: string; verdict: string; dissent_reason: string }[];
  tradeoffs: string[];
  debate_summary: string;
  all_observations: string[];
  all_concerns: string[];
  decided_at?: string;
}

export const decisionApi = {
  run: (data: {
    candidate_id: string;
    candidate_analysis: CandidateAnalysis;
    interview_session_id?: string;
  }) =>
    request<DecisionResult>("/decision/run", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  get: (decisionId: string) =>
    request<DecisionResult>(`/decision/${decisionId}`),
  getByCandidate: (candidateId: string) =>
    request<DecisionResult>(`/decision/candidate/${candidateId}`),
  list: () =>
    request<{ decisions: DecisionResult[]; total: number }>("/decision"),
};
