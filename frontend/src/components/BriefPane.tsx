import React, { useEffect, useState } from "react";
import type {
  AnalyzeResponse,
  BriefSection,
  ChecklistItem,
  Claim,
  ClaimLabel,
  ClientQuestion,
} from "../types";

interface BriefPaneProps {
  result: AnalyzeResponse | null;
  activeClaimId: string | null;
  onToggleClaim: (id: string) => void;
  onHoverClaim: (id: string | null) => void;
}

type TabKey = "claims" | "brief" | "checklist" | "questions";
type ClaimFilter = "All" | ClaimLabel | "Blocked";

function claimBadgeClass(claim: Claim): string {
  if (claim.label === "Confirmed") return "pill pill-confirmed";
  if (claim.label === "Unclear") return "pill pill-unclear";
  return "pill pill-missing";
}

function trustBadgeClass(status: Claim["trust_status"]): string {
  if (status === "Verified") return "pill pill-verified";
  if (status === "Blocked") return "pill pill-blocked";
  return "pill pill-review";
}

function claimCardAccent(claim: Claim): string {
  if (claim.trust_status === "Blocked") return "claim-rail-blocked";
  if (claim.label === "Confirmed") return "claim-rail-confirmed";
  if (claim.label === "Unclear") return "claim-rail-unclear";
  return "claim-rail-missing";
}

function briefToText(brief: BriefSection): string {
  return [
    "# Project Brief (BriefReady)",
    "",
    `## Summary`,
    brief.project_summary || "To be confirmed",
    "",
    `## Goals`,
    ...brief.goals.map((g) => `- ${g}`),
    "",
    `## Deliverables`,
    ...brief.deliverables.map((d) => `- ${d}`),
    "",
    `## Timeline`,
    brief.timeline || "To be confirmed",
    "",
    `## Budget`,
    brief.budget || "To be confirmed",
    "",
    `## Constraints`,
    ...brief.constraints.map((c) => `- ${c}`),
    "",
    `## Audience & Style`,
    brief.audience_and_style || "To be confirmed",
    "",
    `## Out of Scope`,
    brief.out_of_scope || "To be confirmed",
  ].join("\n");
}

function isUnresolved(value: string): boolean {
  return value.trim().toLowerCase() === "to be confirmed" || value.trim() === "";
}

const CheckIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const XIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const CopyIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

export const BriefPane: React.FC<BriefPaneProps> = ({
  result,
  activeClaimId,
  onToggleClaim,
  onHoverClaim,
}) => {
  const [tab, setTab] = useState<TabKey>("claims");
  const [filter, setFilter] = useState<ClaimFilter>("All");
  const [brief, setBrief] = useState<BriefSection | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [newCheckText, setNewCheckText] = useState("");
  const [waDraft, setWaDraft] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!result) {
      setBrief(null);
      setChecklist([]);
      setQuestions([]);
      setWaDraft("");
      setEmailSubject("");
      setEmailBody("");
      return;
    }
    setBrief({
      ...result.brief,
      goals: [...result.brief.goals],
      deliverables: [...result.brief.deliverables],
      constraints: [...result.brief.constraints],
    });
    setChecklist(result.checklist.map((k) => ({ ...k })));
    setQuestions(result.questions.map((q) => ({ ...q })));
    setWaDraft(result.messages.whatsapp);
    setEmailSubject(result.messages.email_subject);
    setEmailBody(result.messages.email_body);
    setFilter("All");
  }, [result]);

  useEffect(() => {
    if (!activeClaimId) return;
    const el = document.getElementById(`claim-card-${activeClaimId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeClaimId, tab]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
  };

  if (!result || !brief) {
    return (
      <section className="pane brief-pane empty-pane" aria-labelledby="brief-heading">
        <div className="pane-header">
          <div>
            <span className="pane-eyebrow">Step 02 · Trust Gate &amp; Studio</span>
            <h2 id="brief-heading">Verified Brief &amp; Client Questions</h2>
            <p className="pane-subtitle">
              Paste a client request on the left (or pick a sample) and click{" "}
              <strong>Analyze Request</strong>.
            </p>
          </div>
        </div>

        <div className="empty-hero">
          <div className="empty-hero-badge">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            Pure-Python Verification
          </div>
          <h3>Every claim must prove itself against the original message.</h3>
          <p>
            BriefReady separates verified facts from vague wording and missing scope — never
            silently inventing budgets, dates, or deliverables.
          </p>
        </div>

        <div className="empty-points">
          <div className="empty-card">
            <span className="empty-step">01</span>
            <div>
              <strong>Three-Check Trust Gate</strong>
              <p>
                Normalized quote match, number/date consistency, and negation check. Unmatched
                quotes cannot stay <em>Confirmed</em>.
              </p>
            </div>
          </div>
          <div className="empty-card">
            <span className="empty-step">02</span>
            <div>
              <strong>Zero Silent Guesses</strong>
              <p>
                Unresolved items stay <em>To be confirmed</em> inside an editable brief and
                interactive scope checklist.
              </p>
            </div>
          </div>
          <div className="empty-card">
            <span className="empty-step">03</span>
            <div>
              <strong>Client-Ready Follow-Ups</strong>
              <p>
                Prioritized WhatsApp &amp; Email questions crafted for quick copy-and-send review.
              </p>
            </div>
          </div>
        </div>

        <div className="empty-privacy">
          Zero sign-in · Zero database · Processed in memory only
        </div>
      </section>
    );
  }

  const filteredClaims = result.claims.filter((c) => {
    if (filter === "All") return true;
    if (filter === "Blocked") return c.trust_status === "Blocked";
    return c.label === filter;
  });

  const confirmedChecklistCount = checklist.filter((item) => item.status === "Confirmed").length;
  const checklistPct = checklist.length
    ? Math.round((confirmedChecklistCount / checklist.length) * 100)
    : 0;

  const toggleChecklistStatus = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: item.status === "Confirmed" ? "To be confirmed" : "Confirmed" }
          : item
      )
    );
  };

  const updateChecklistField = (id: string, field: "item" | "note", value: string) => {
    setChecklist((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  };

  const addChecklistItem = () => {
    const trimmed = newCheckText.trim();
    if (!trimmed) return;
    setChecklist((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        item: trimmed,
        status: "To be confirmed",
        claim_id: null,
        note: "Added by reviewer",
      },
    ]);
    setNewCheckText("");
  };

  const removeChecklistItem = (id: string) => {
    setChecklist((prev) => prev.filter((it) => it.id !== id));
  };

  const updateBriefList = (field: "goals" | "deliverables" | "constraints", raw: string) => {
    const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
    setBrief((prev) => (prev ? { ...prev, [field]: lines.length ? lines : ["To be confirmed"] } : prev));
  };

  return (
    <section className="pane brief-pane reveal" aria-labelledby="brief-heading">
      <div className="pane-header">
        <div>
          <span className="pane-eyebrow">Step 02 · Trust Gate &amp; Review Studio</span>
          <h2 id="brief-heading">Verified Brief &amp; Client Questions</h2>
          <p className="pane-subtitle">
            Review, verify, and edit before sending. Human oversight stays in charge.
          </p>
        </div>
        <span className={`pill ${result.mode === "llm" ? "pill-ai" : "pill-mode"}`}>
          {result.mode === "llm" ? `AI · ${result.model ?? "server"}` : "Deterministic fallback"}
        </span>
      </div>

      {/* Privacy & AI disclosure banner */}
      <div className="banner banner-privacy" role="note">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <div>
          <strong>Privacy &amp; AI Notice:</strong> {result.privacy_notice}{" "}
          <span className="banner-sub">{result.ai_disclosure}</span>
        </div>
      </div>

      {result.pii_warning.has_pii && (
        <div className="alert alert-warning" role="alert">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <div>
            <strong>PII Warning:</strong> {result.pii_warning.message}
          </div>
        </div>
      )}

      {/* Elevated Trust Gate Summary Cards */}
      <div className="trust-bar" aria-label="Trust Gate summary">
        <div className="trust-stat stat-verified">
          <div className="stat-top">
            <span className="stat-label">Verified</span>
            <span className="stat-dot dot-verified" aria-hidden="true" />
          </div>
          <span className="stat-num">{result.trust_summary.verified_count}</span>
          <span className="stat-caption">Quote-grounded</span>
        </div>
        <div className="trust-stat stat-review">
          <div className="stat-top">
            <span className="stat-label">Needs review</span>
            <span className="stat-dot dot-review" aria-hidden="true" />
          </div>
          <span className="stat-num">{result.trust_summary.needs_review_count}</span>
          <span className="stat-caption">Missing or vague</span>
        </div>
        <div className="trust-stat stat-blocked">
          <div className="stat-top">
            <span className="stat-label">Blocked</span>
            <span className="stat-dot dot-blocked" aria-hidden="true" />
          </div>
          <span className="stat-num">{result.trust_summary.blocked_count}</span>
          <span className="stat-caption">Failed gate check</span>
        </div>
        <div className="trust-stat stat-invariant">
          <div className="stat-top">
            <span className="stat-label">Unverified Confirmed</span>
            {result.trust_summary.unverified_confirmed_count === 0 && (
              <span className="stat-ok" aria-hidden="true">
                <CheckIcon />
              </span>
            )}
          </div>
          <span className="stat-num">{result.trust_summary.unverified_confirmed_count}</span>
          <span className="stat-caption">Hard invariant: 0</span>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="tabs" role="tablist" aria-label="Brief views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "claims"}
          className={`tab-btn ${tab === "claims" ? "tab-active" : ""}`}
          onClick={() => setTab("claims")}
        >
          Claims
          <span className="tab-count">{result.claims.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "brief"}
          className={`tab-btn ${tab === "brief" ? "tab-active" : ""}`}
          onClick={() => setTab("brief")}
        >
          Editable Brief
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "checklist"}
          className={`tab-btn ${tab === "checklist" ? "tab-active" : ""}`}
          onClick={() => setTab("checklist")}
        >
          Checklist
          <span className="tab-count">{checklist.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "questions"}
          className={`tab-btn ${tab === "questions" ? "tab-active" : ""}`}
          onClick={() => setTab("questions")}
        >
          Questions &amp; Copy
          <span className="tab-count">{questions.length}</span>
        </button>
      </div>

      {/* Tab Panel: Claims */}
      {tab === "claims" && (
        <div role="tabpanel" aria-label="Claims and Trust Gate results" className="tab-panel">
          <div className="filter-row" role="group" aria-label="Filter claims">
            {(["All", "Confirmed", "Unclear", "Missing", "Blocked"] as ClaimFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                className={`btn-chip ${filter === f ? "chip-active" : ""}`}
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="claim-list">
            {filteredClaims.length === 0 && (
              <p className="muted empty-filter">No claims match the selected filter.</p>
            )}
            {filteredClaims.map((claim) => {
              const isActive = activeClaimId === claim.id;
              return (
                <article
                  key={claim.id}
                  id={`claim-card-${claim.id}`}
                  className={`claim-card ${claimCardAccent(claim)} ${
                    isActive ? "claim-active" : ""
                  }`}
                  tabIndex={0}
                  onClick={() => onToggleClaim(claim.id)}
                  onMouseEnter={() => onHoverClaim(claim.id)}
                  onMouseLeave={() => onHoverClaim(null)}
                  onFocus={() => onHoverClaim(claim.id)}
                  onBlur={() => onHoverClaim(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onToggleClaim(claim.id);
                    }
                  }}
                  aria-label={`${claim.topic}: ${claim.label}, Trust Gate ${claim.trust_status}`}
                >
                  <div className="claim-top">
                    <div className="claim-badges">
                      <span className={claimBadgeClass(claim)}>{claim.label}</span>
                      <span className={trustBadgeClass(claim.trust_status)}>
                        Trust: {claim.trust_status}
                      </span>
                    </div>
                    <span className="claim-topic">{claim.topic}</span>
                  </div>

                  <p className="claim-statement">{claim.statement}</p>

                  {claim.quote ? (
                    <blockquote className="claim-quote">
                      <span className="quote-mark" aria-hidden="true">“</span>
                      {claim.quote}
                    </blockquote>
                  ) : (
                    <p className="no-quote-note">No matching quote in source — flagged for client confirmation.</p>
                  )}

                  <div className="checks-row" aria-label="Three-Check Trust Gate details">
                    <span className={`check-badge ${claim.checks.quote_match ? "chk-pass" : "chk-fail"}`}>
                      {claim.checks.quote_match ? <CheckIcon /> : <XIcon />}
                      <span>{claim.checks.quote_match ? "PASS" : "FAIL"}</span>
                      <span className="chk-label">Quote match</span>
                    </span>
                    <span className={`check-badge ${claim.checks.number_date_consistency ? "chk-pass" : "chk-fail"}`}>
                      {claim.checks.number_date_consistency ? <CheckIcon /> : <XIcon />}
                      <span>{claim.checks.number_date_consistency ? "PASS" : "FAIL"}</span>
                      <span className="chk-label">Numbers/dates</span>
                    </span>
                    <span className={`check-badge ${claim.checks.negation_conflict ? "chk-pass" : "chk-fail"}`}>
                      {claim.checks.negation_conflict ? <CheckIcon /> : <XIcon />}
                      <span>{claim.checks.negation_conflict ? "PASS" : "FAIL"}</span>
                      <span className="chk-label">Negation</span>
                    </span>
                  </div>

                  {claim.trust_reasons.length > 0 && (
                    <p className="trust-reason">{claim.trust_reasons.join(" ")}</p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab Panel: Editable Brief */}
      {tab === "brief" && (
        <div role="tabpanel" aria-label="Editable project brief" className="tab-panel brief-editor">
          <div className="editor-top">
            <p className="muted small">
              Unresolved items stay marked <strong>To be confirmed</strong>. Edit any field directly before exporting.
            </p>
            <button
              type="button"
              className={`btn-secondary btn-sm btn-copy ${copiedKey === "brief" ? "btn-copied" : ""}`}
              onClick={() => copyText("brief", briefToText(brief))}
            >
              {copiedKey === "brief" ? <CheckIcon /> : <CopyIcon />}
              {copiedKey === "brief" ? "Copied!" : "Copy Brief (MD)"}
            </button>
          </div>

          <div className="studio-group">
            <label className="field-label">
              <span className="label-row">
                <span>Project Summary</span>
                {isUnresolved(brief.project_summary) && <span className="tbc-tag">To be confirmed</span>}
              </span>
              <textarea
                rows={2}
                className={isUnresolved(brief.project_summary) ? "input-tbc" : ""}
                value={brief.project_summary}
                onChange={(e) => setBrief({ ...brief, project_summary: e.target.value })}
              />
            </label>

            <div className="field-grid">
              <label className="field-label">
                <span className="label-row">
                  <span>Goals (one per line)</span>
                  {brief.goals.length === 1 && isUnresolved(brief.goals[0]) && (
                    <span className="tbc-tag">To be confirmed</span>
                  )}
                </span>
                <textarea
                  rows={3}
                  className={brief.goals.length === 1 && isUnresolved(brief.goals[0]) ? "input-tbc" : ""}
                  value={brief.goals.join("\n")}
                  onChange={(e) => updateBriefList("goals", e.target.value)}
                />
              </label>

              <label className="field-label">
                <span className="label-row">
                  <span>Deliverables (one per line)</span>
                  {brief.deliverables.length === 1 && isUnresolved(brief.deliverables[0]) && (
                    <span className="tbc-tag">To be confirmed</span>
                  )}
                </span>
                <textarea
                  rows={3}
                  className={brief.deliverables.length === 1 && isUnresolved(brief.deliverables[0]) ? "input-tbc" : ""}
                  value={brief.deliverables.join("\n")}
                  onChange={(e) => updateBriefList("deliverables", e.target.value)}
                />
              </label>
            </div>
          </div>

          <div className="studio-group">
            <div className="field-grid">
              <label className="field-label">
                <span className="label-row">
                  <span>Timeline</span>
                  {isUnresolved(brief.timeline) && <span className="tbc-tag">To be confirmed</span>}
                </span>
                <input
                  type="text"
                  className={isUnresolved(brief.timeline) ? "input-tbc" : ""}
                  value={brief.timeline}
                  onChange={(e) => setBrief({ ...brief, timeline: e.target.value })}
                />
              </label>

              <label className="field-label">
                <span className="label-row">
                  <span>Budget</span>
                  {isUnresolved(brief.budget) && <span className="tbc-tag">To be confirmed</span>}
                </span>
                <input
                  type="text"
                  className={isUnresolved(brief.budget) ? "input-tbc" : ""}
                  value={brief.budget}
                  onChange={(e) => setBrief({ ...brief, budget: e.target.value })}
                />
              </label>
            </div>

            <label className="field-label">
              <span className="label-row">
                <span>Audience &amp; Style</span>
                {isUnresolved(brief.audience_and_style) && <span className="tbc-tag">To be confirmed</span>}
              </span>
              <input
                type="text"
                className={isUnresolved(brief.audience_and_style) ? "input-tbc" : ""}
                value={brief.audience_and_style}
                onChange={(e) => setBrief({ ...brief, audience_and_style: e.target.value })}
              />
            </label>

            <label className="field-label">
              <span className="label-row">
                <span>Constraints (one per line)</span>
                {brief.constraints.length === 1 && isUnresolved(brief.constraints[0]) && (
                  <span className="tbc-tag">To be confirmed</span>
                )}
              </span>
              <textarea
                rows={2}
                className={brief.constraints.length === 1 && isUnresolved(brief.constraints[0]) ? "input-tbc" : ""}
                value={brief.constraints.join("\n")}
                onChange={(e) => updateBriefList("constraints", e.target.value)}
              />
            </label>

            <label className="field-label">
              <span className="label-row">
                <span>Out of Scope</span>
                {isUnresolved(brief.out_of_scope) && <span className="tbc-tag">To be confirmed</span>}
              </span>
              <input
                type="text"
                className={isUnresolved(brief.out_of_scope) ? "input-tbc" : ""}
                value={brief.out_of_scope}
                onChange={(e) => setBrief({ ...brief, out_of_scope: e.target.value })}
              />
            </label>
          </div>
        </div>
      )}

      {/* Tab Panel: Editable Checklist */}
      {tab === "checklist" && (
        <div role="tabpanel" aria-label="Editable scope checklist" className="tab-panel checklist-panel">
          <div className="checklist-progress">
            <div className="progress-meta">
              <strong>Scope Readiness</strong>
              <span>
                {confirmedChecklistCount} / {checklist.length} confirmed ({checklistPct}%)
              </span>
            </div>
            <div className="progress-track" role="progressbar" aria-valuenow={checklistPct} aria-valuemin={0} aria-valuemax={100}>
              <div className="progress-fill" style={{ width: `${checklistPct}%` }} />
            </div>
          </div>

          <div className="add-row">
            <label htmlFor="new-check-item" className="sr-only">
              Add checklist item
            </label>
            <input
              id="new-check-item"
              type="text"
              value={newCheckText}
              onChange={(e) => setNewCheckText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addChecklistItem();
                }
              }}
              placeholder="Add another scope checklist item..."
            />
            <button type="button" className="btn-primary btn-sm" onClick={addChecklistItem}>
              + Add
            </button>
          </div>

          <ul className="checklist-list">
            {checklist.map((item) => (
              <li
                key={item.id}
                className={`checklist-row ${item.status === "Confirmed" ? "check-row-confirmed" : ""}`}
              >
                <button
                  type="button"
                  className={`pill status-toggle ${
                    item.status === "Confirmed" ? "pill-confirmed" : "pill-review"
                  }`}
                  onClick={() => toggleChecklistStatus(item.id)}
                  aria-label={`Toggle status for ${item.item}. Currently ${item.status}.`}
                >
                  {item.status === "Confirmed" ? <CheckIcon /> : null}
                  {item.status}
                </button>
                <div className="checklist-fields">
                  <textarea
                    rows={2}
                    aria-label="Checklist item description"
                    value={item.item}
                    onChange={(e) => updateChecklistField(item.id, "item", e.target.value)}
                  />
                  <input
                    type="text"
                    className="note-input"
                    aria-label="Checklist item note"
                    placeholder="Add review note…"
                    value={item.note}
                    onChange={(e) => updateChecklistField(item.id, "note", e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => removeChecklistItem(item.id)}
                  aria-label={`Remove checklist item ${item.item}`}
                  title="Remove item"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tab Panel: Client Questions & Copyable Drafts */}
      {tab === "questions" && (
        <div role="tabpanel" aria-label="Prioritized client questions and copyable drafts" className="tab-panel">
          <div className="section-subhead">
            <h3>Prioritized Questions</h3>
            <span className="muted small">Sent in order of scope &amp; schedule risk</span>
          </div>

          <ul className="question-list">
            {questions.map((q, idx) => (
              <li key={q.id} className={`question-card prio-rail-${q.priority.toLowerCase()}`}>
                <span className="q-rank" aria-hidden="true">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="q-body">
                  <div className="claim-badges">
                    <span className={`pill pill-prio-${q.priority.toLowerCase()}`}>
                      {q.priority} priority
                    </span>
                    <span className="claim-topic">{q.topic}</span>
                  </div>
                  <p className="question-text">{q.question}</p>
                  <p className="muted small">Why it matters: {q.why_it_matters}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="draft-grid">
            <div className="draft-box draft-whatsapp">
              <div className="draft-header">
                <div className="draft-title">
                  <span className="channel-badge channel-wa">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                    </svg>
                    WhatsApp
                  </span>
                  <h3>Follow-Up Draft</h3>
                </div>
                <button
                  type="button"
                  className={`btn-primary btn-sm btn-copy ${copiedKey === "whatsapp" ? "btn-copied" : ""}`}
                  onClick={() => copyText("whatsapp", waDraft)}
                >
                  {copiedKey === "whatsapp" ? <CheckIcon /> : <CopyIcon />}
                  {copiedKey === "whatsapp" ? "Copied!" : "Copy WhatsApp"}
                </button>
              </div>
              <label htmlFor="wa-draft" className="sr-only">
                Editable WhatsApp draft
              </label>
              <textarea
                id="wa-draft"
                rows={7}
                value={waDraft}
                onChange={(e) => setWaDraft(e.target.value)}
              />
            </div>

            <div className="draft-box draft-email">
              <div className="draft-header">
                <div className="draft-title">
                  <span className="channel-badge channel-mail">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                    Email
                  </span>
                  <h3>Follow-Up Draft</h3>
                </div>
                <button
                  type="button"
                  className={`btn-primary btn-sm btn-copy ${copiedKey === "email" ? "btn-copied" : ""}`}
                  onClick={() =>
                    copyText("email", `Subject: ${emailSubject}\n\n${emailBody}`)
                  }
                >
                  {copiedKey === "email" ? <CheckIcon /> : <CopyIcon />}
                  {copiedKey === "email" ? "Copied!" : "Copy Email"}
                </button>
              </div>
              <label className="field-label">
                Subject
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                />
              </label>
              <label className="field-label">
                Body
                <textarea
                  rows={8}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                />
              </label>
            </div>
          </div>
        </div>
      )}

      <div className="sr-only" aria-live="polite">
        {copiedKey ? `Copied ${copiedKey} to clipboard.` : ""}
      </div>
    </section>
  );
};
