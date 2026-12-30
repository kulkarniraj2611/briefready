import { useState } from "react";
import { BriefPane } from "./components/BriefPane";
import { PRESET_SAMPLES, SourcePane } from "./components/SourcePane";
import type { AnalyzeResponse } from "./types";

const API_BASE = (import.meta.env.VITE_API_URL || "https://briefready-5j4m.onrender.com").replace(/\/+$/, "");

export function App() {
  const [rawText, setRawText] = useState<string>(PRESET_SAMPLES[0].text);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(null);
  const [hoveredClaimId, setHoveredClaimId] = useState<string | null>(null);

  const activeClaimId = hoveredClaimId ?? selectedClaimId;

  const handleAnalyze = async () => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      setError("Please paste a client request before analyzing.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(`${API_BASE}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw_text: trimmed }),
      });
      if (!resp.ok) {
        const body = await resp.json().catch(() => ({}));
        throw new Error(body.detail || `Server responded with status ${resp.status}`);
      }
      const data: AnalyzeResponse = await resp.json();
      setResult(data);
      setSelectedClaimId(null);
      setHoveredClaimId(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} (Check that the BriefReady API is running at ${API_BASE})`
          : "Unable to analyze request."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setRawText("");
    setResult(null);
    setError(null);
    setSelectedClaimId(null);
    setHoveredClaimId(null);
  };

  const handleToggleClaim = (id: string) => {
    setSelectedClaimId((prev) => (prev === id ? null : id));
  };

  const engineModeLabel = !result
    ? "Deterministic Fallback Ready"
    : result.mode === "llm"
    ? `AI Mode · ${result.model ?? "Server LLM"}`
    : "Deterministic Fallback";

  const pipelineStage = loading ? 2 : result ? 3 : 1;

  return (
    <div className="app-shell">
      <a href="#main-workspace" className="skip-link">
        Skip to workspace
      </a>

      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <path d="m9 15 2 2 4-4" />
              </svg>
            </span>
            <div>
              <div className="brand-title-row">
                <h1>BriefReady</h1>
                <span className="edition-tag">Review Studio</span>
              </div>
              <p className="tagline">
                Editorial, quote-verified client brief review &amp; Three-Check Trust Gate — zero login, zero storage.
              </p>
            </div>
          </div>

          <div className="header-status-group" aria-label="System status">
            <span className="status-pill status-live">
              <span className="pulse-dot" aria-hidden="true" />
              Trust Gate Active
            </span>
            <span className={`status-pill ${result?.mode === "llm" ? "status-ai" : "status-mode"}`}>
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="4" width="16" height="16" rx="2" />
                <path d="M9 9h6M9 13h6M9 17h3" />
              </svg>
              {engineModeLabel}
            </span>
          </div>
        </div>

        <nav className="pipeline-strip" aria-label="BriefReady verification workflow">
          <div className="pipeline-inner">
            <div className={`pipe-step ${pipelineStage >= 1 ? "pipe-active" : ""}`}>
              <span className="pipe-num">01</span>
              <span className="pipe-text">
                <strong>Raw Client Message</strong>
                <span className="pipe-sub">WhatsApp, email, or rough note</span>
              </span>
            </div>
            <span className="pipe-arrow" aria-hidden="true">
              →
            </span>
            <div className={`pipe-step ${pipelineStage >= 2 ? "pipe-active" : ""} ${loading ? "pipe-running" : ""}`}>
              <span className="pipe-num">02</span>
              <span className="pipe-text">
                <strong>Three-Check Trust Gate</strong>
                <span className="pipe-sub">Quote match · Numbers/dates · Negation</span>
              </span>
            </div>
            <span className="pipe-arrow" aria-hidden="true">
              →
            </span>
            <div className={`pipe-step ${pipelineStage >= 3 ? "pipe-done" : ""}`}>
              <span className="pipe-num">03</span>
              <span className="pipe-text">
                <strong>Verified Brief &amp; Questions</strong>
                <span className="pipe-sub">Editable scope &amp; one-click copy drafts</span>
              </span>
            </div>
          </div>
        </nav>
      </header>

      <main id="main-workspace" className="workspace">
        <SourcePane
          rawText={rawText}
          onChangeText={setRawText}
          onAnalyze={handleAnalyze}
          onClear={handleClear}
          loading={loading}
          error={error}
          analyzedText={result?.source_text ?? null}
          claims={result?.claims ?? []}
          vagueTerms={result?.vague_terms ?? []}
          activeClaimId={activeClaimId}
          onToggleClaim={handleToggleClaim}
          onHoverClaim={setHoveredClaimId}
        />

        <BriefPane
          result={result}
          activeClaimId={activeClaimId}
          onToggleClaim={handleToggleClaim}
          onHoverClaim={setHoveredClaimId}
        />
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span>
            <strong>BriefReady</strong> · Round 2 MVP · Built by Raj Kulkarni &amp; Yash Sharma
            (Team Coder Army) · CodeOfDuty Hackathon
          </span>
          <span className="footer-badges">
            <span>Zero sign-in</span>
            <span aria-hidden="true">·</span>
            <span>In-memory only</span>
            <span aria-hidden="true">·</span>
            <span>Human review required</span>
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
