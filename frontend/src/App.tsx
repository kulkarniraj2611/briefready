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

  return (
    <div className="app-shell">
      <a href="#main-workspace" className="skip-link">
        Skip to workspace
      </a>

      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            BR
          </span>
          <div>
            <h1>BriefReady</h1>
            <p className="tagline">
              Turn messy client messages into quote-verified briefs & questions — no login, no storage.
            </p>
          </div>
        </div>
        <div className="header-meta">
          <span className="pill pill-mode">Team Coder Army</span>
          <span className="pill pill-verified">Trust Gate Active</span>
        </div>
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
        <span>
          <strong>BriefReady</strong> (Round 2 MVP) · Built by Raj Kulkarni &amp; Yash Sharma
          (Team Coder Army) · CodeOfDuty Hackathon
        </span>
        <span>Zero message storage · Human review required before sending</span>
      </footer>
    </div>
  );
}

export default App;
