import React, { useMemo } from "react";
import type { Claim, PresetSample, VagueTerm } from "../types";

export const PRESET_SAMPLES: PresetSample[] = [
  {
    id: "bakery",
    label: "Bakery website (vague + missing)",
    text: "Hey! We need a modern, simple 4-page website for our local bakery (Home, Menu, Gallery, Contact) with a WhatsApp order button ASAP. No online payment gateway for now. Budget is around ₹20,000 maybe. Need it quickly before our anniversary launch!",
  },
  {
    id: "coaching",
    label: "Coaching redesign (scope + negation)",
    text: "Hi, looking to redesign our coaching institute landing page to feel clean and professional. Must include batch schedule, inquiry form, and 3 student testimonials. Do not build a student login portal or mobile app. Target launch by 15 Feb 2027. Call +91 98765 43210 or email director@apexdemo.example.",
  },
  {
    id: "minimal",
    label: "Ultra-short WhatsApp note",
    text: "Need a simple logo and sleek Instagram templates for my fitness brand quickly. Keep it affordable etc.",
  },
];

interface SourcePaneProps {
  rawText: string;
  onChangeText: (value: string) => void;
  onAnalyze: () => void;
  onClear: () => void;
  loading: boolean;
  error: string | null;
  analyzedText: string | null;
  claims: Claim[];
  vagueTerms: VagueTerm[];
  activeClaimId: string | null;
  onToggleClaim: (id: string) => void;
  onHoverClaim: (id: string | null) => void;
}

interface TextSegment {
  text: string;
  start: number;
  end: number;
  claim: Claim | null;
  vague: VagueTerm | null;
}

function buildSegments(
  source: string,
  claims: Claim[],
  vagueTerms: VagueTerm[],
  activeClaimId: string | null
): TextSegment[] {
  const points = new Set<number>([0, source.length]);
  for (const c of claims) {
    if (c.span && c.span.end > c.span.start && c.span.end <= source.length) {
      points.add(c.span.start);
      points.add(c.span.end);
    }
  }
  for (const v of vagueTerms) {
    if (v.end > v.start && v.end <= source.length) {
      points.add(v.start);
      points.add(v.end);
    }
  }

  const sorted = Array.from(points).sort((a, b) => a - b);
  const segments: TextSegment[] = [];

  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i];
    const end = sorted[i + 1];
    if (end <= start) continue;

    const matchingClaims = claims.filter(
      (c) => c.span && c.span.start <= start && c.span.end >= end
    );
    const chosenClaim =
      matchingClaims.find((c) => c.id === activeClaimId) ??
      matchingClaims.find((c) => c.trust_status === "Blocked") ??
      matchingClaims[0] ??
      null;

    const chosenVague =
      vagueTerms.find((v) => v.start <= start && v.end >= end) ?? null;

    segments.push({
      text: source.slice(start, end),
      start,
      end,
      claim: chosenClaim,
      vague: chosenVague,
    });
  }
  return segments;
}

export const SourcePane: React.FC<SourcePaneProps> = ({
  rawText,
  onChangeText,
  onAnalyze,
  onClear,
  loading,
  error,
  analyzedText,
  claims,
  vagueTerms,
  activeClaimId,
  onToggleClaim,
  onHoverClaim,
}) => {
  const segments = useMemo(() => {
    if (!analyzedText) return [];
    return buildSegments(analyzedText, claims, vagueTerms, activeClaimId);
  }, [analyzedText, claims, vagueTerms, activeClaimId]);

  const isStale = analyzedText !== null && rawText.trim() !== analyzedText.trim();
  const wordCount = rawText.trim() ? rawText.trim().split(/\s+/).length : 0;

  const handleKeyDown = (e: React.KeyboardEvent, claimId: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggleClaim(claimId);
    }
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !loading && rawText.trim()) {
      e.preventDefault();
      onAnalyze();
    }
  };

  return (
    <section className="pane source-pane" aria-labelledby="source-heading">
      <div className="pane-header">
        <div>
          <span className="pane-eyebrow">Step 01 · Message Inspector</span>
          <h2 id="source-heading">Original Client Request</h2>
          <p className="pane-subtitle">
            Paste one raw message. Your exact wording stays anchored beside every claim.
          </p>
        </div>
        <div className="meta-counter" aria-live="polite">
          <span>{rawText.length.toLocaleString()} chars</span>
          <span aria-hidden="true">·</span>
          <span>{wordCount} words</span>
        </div>
      </div>

      <div className="presets-panel" role="group" aria-label="Sample client requests">
        <span className="presets-label">Samples</span>
        <div className="presets">
          {PRESET_SAMPLES.map((sample) => {
            const isSelected = rawText.trim() === sample.text.trim();
            return (
              <button
                key={sample.id}
                type="button"
                className={`btn-chip preset-chip ${isSelected ? "chip-active" : ""}`}
                onClick={() => onChangeText(sample.text)}
                aria-pressed={isSelected}
              >
                <span className="chip-dot" aria-hidden="true" />
                {sample.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="composer-shell">
        <label htmlFor="raw-request-input" className="sr-only">
          Raw client request message
        </label>
        <textarea
          id="raw-request-input"
          className="source-textarea"
          rows={6}
          value={rawText}
          onChange={(e) => onChangeText(e.target.value)}
          onKeyDown={handleTextareaKeyDown}
          placeholder="Paste a client WhatsApp message, email, or rough brief here..."
        />
        <div className="composer-footer">
          <div className="action-row">
            <button
              type="button"
              className="btn-primary btn-analyze"
              onClick={onAnalyze}
              disabled={loading || !rawText.trim()}
            >
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Verifying…
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  {analyzedText ? "Re-analyze Request" : "Analyze Request"}
                </>
              )}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={onClear}
              disabled={loading && !rawText}
            >
              Clear
            </button>
          </div>
          <span className="kbd-hint" aria-hidden="true">
            <kbd>Ctrl</kbd>+<kbd>Enter</kbd> to run
          </span>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div>
            <strong>Error:</strong> {error}
          </div>
        </div>
      )}

      {isStale && (
        <div className="alert alert-warning" role="status">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <div>
            Source text changed since the last run. Click <strong>Re-analyze Request</strong> to refresh highlights.
          </div>
        </div>
      )}

      {analyzedText && (
        <div className="annotated-box reveal" aria-labelledby="annotated-heading">
          <div className="annotated-header">
            <div className="annotated-title-group">
              <span className="proof-tag">SOURCE PROOF</span>
              <h3 id="annotated-heading">Synced Source Highlights</h3>
            </div>
            <div className="legend" aria-label="Highlight legend">
              <span className="legend-item legend-confirmed">Confirmed</span>
              <span className="legend-item legend-unclear">Unclear</span>
              <span className="legend-item legend-blocked">Blocked</span>
              <span className="legend-item legend-vague">Vague word</span>
            </div>
          </div>

          <p className="proof-tip">
            Hover or click any highlighted quote to inspect its matching claim and Trust Gate checks.
          </p>

          <div className="annotated-text">
            {segments.map((seg) => {
              const key = `${seg.start}-${seg.end}`;
              if (!seg.claim && !seg.vague) {
                return <React.Fragment key={key}>{seg.text}</React.Fragment>;
              }

              const claim = seg.claim;
              const isActive = claim !== null && claim.id === activeClaimId;
              const classes = ["hl"];
              if (claim) {
                if (claim.trust_status === "Blocked") {
                  classes.push("hl-blocked");
                } else if (claim.label === "Confirmed") {
                  classes.push("hl-confirmed");
                } else {
                  classes.push("hl-unclear");
                }
              }
              if (seg.vague) {
                classes.push("hl-vague");
              }
              if (isActive) {
                classes.push("hl-active");
              }

              const titleParts: string[] = [];
              if (claim) {
                titleParts.push(`${claim.label} · ${claim.trust_status} (${claim.topic})`);
              }
              if (seg.vague) {
                titleParts.push(`Vague word "${seg.vague.term}": ${seg.vague.reason}`);
              }

              if (claim) {
                return (
                  <mark
                    key={key}
                    className={classes.join(" ")}
                    title={titleParts.join(" | ")}
                    tabIndex={0}
                    role="button"
                    aria-pressed={isActive}
                    aria-label={`${seg.text}. ${titleParts.join(". ")}`}
                    onClick={() => onToggleClaim(claim.id)}
                    onMouseEnter={() => onHoverClaim(claim.id)}
                    onMouseLeave={() => onHoverClaim(null)}
                    onFocus={() => onHoverClaim(claim.id)}
                    onBlur={() => onHoverClaim(null)}
                    onKeyDown={(e) => handleKeyDown(e, claim.id)}
                  >
                    {seg.text}
                  </mark>
                );
              }

              return (
                <mark
                  key={key}
                  className={classes.join(" ")}
                  title={titleParts.join(" | ")}
                >
                  {seg.text}
                </mark>
              );
            })}
          </div>

          {vagueTerms.length > 0 && (
            <div className="vague-list" aria-label="Flagged vague words">
              <div className="vague-list-head">
                <strong>Flagged Vague Words</strong>
                <span className="count-badge badge-amber">{vagueTerms.length}</span>
              </div>
              <ul className="vague-grid">
                {vagueTerms.map((v, idx) => (
                  <li key={`${v.term}-${v.start}-${idx}`} className="vague-item">
                    <span className="vague-token">“{v.term}”</span>
                    <span className="vague-reason">{v.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
