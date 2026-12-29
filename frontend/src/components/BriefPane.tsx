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
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
  };

  if (!result || !brief) {
    return (
      <section className="pane brief-pane empty-pane" aria-labelledby="brief-heading">
        <h2 id="brief-heading">2. Verified Brief & Client Questions</h2>
        <p className="pane-subtitle">
          Paste a client request on the left (or pick a sample) and click{" "}
          <strong>Analyze Request</strong>.
        </p>
        <div className="empty-points">
          <div className="empty-card">
            <strong>Three-Check Trust Gate</strong>
            <p>
              Pure-Python quote match, number/date consistency, and negation check. Unmatched quotes
              cannot stay <em>Confirmed</em>.
            </p>
          </div>
          <div className="empty-card">
            <strong>No Silent Guesses</strong>
            <p>
              Unresolved items stay <em>To be confirmed</em> inside an editable brief and checklist.
            </p>
          </div>
          <div className="empty-card">
            <strong>One-Click Questions</strong>
            <p>
              Prioritized WhatsApp & Email follow-ups ready to review and copy.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const filteredClaims = result.claims.filter((c) => {
    if (filter === "All") return true;
    if (filter === "Blocked") return c.trust_status === "Blocked";
    return c.label === filter;
  });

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
    <section className="pane brief-pane" aria-labelledby="brief-heading">
      <div className="pane-header">
        <div>
          <h2 id="brief-heading">2. Verified Brief & Client Questions</h2>
          <p className="pane-subtitle">
            Review and edit everything before sending. Human oversight stays in charge.
          </p>
        </div>
        <span className="pill pill-mode">
          Mode: {result.mode === "llm" ? `LLM (${result.model ?? "server"})` : "Deterministic fallback"}
        </span>
      </div>

      {/* Privacy & AI disclosure banner */}
      <div className="banner banner-privacy" role="note">
        <strong>Privacy & AI Notice:</strong> {result.privacy_notice}{" "}
        <span className="banner-sub">{result.ai_disclosure}</span>
      </div>

      {result.pii_warning.has_pii && (
        <div className="alert alert-warning" role="alert">
          <strong>PII Warning:</strong> {result.pii_warning.message}
        </div>
      )}

      {/* Trust Gate Summary */}
      <div className="trust-bar" aria-label="Trust Gate summary">
        <div className="trust-stat stat-verified">
          <span className="stat-num">{result.trust_summary.verified_count}</span>
          <span className="stat-label">Verified</span>
        </div>
        <div className="trust-stat stat-review">
          <span className="stat-num">{result.trust_summary.needs_review_count}</span>
          <span className="stat-label">Needs review</span>
        </div>
        <div className="trust-stat stat-blocked">
          <span className="stat-num">{result.trust_summary.blocked_count}</span>
          <span className="stat-label">Blocked</span>
        </div>
        <div className="trust-stat stat-invariant">
          <span className="stat-num">{result.trust_summary.unverified_confirmed_count}</span>
          <span className="stat-label">Unverified Confirmed</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs" role="tablist" aria-label="Brief views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "claims"}
          className={`tab-btn ${tab === "claims" ? "tab-active" : ""}`}
          onClick={() => setTab("claims")}
        >
          Claims ({result.claims.length})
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
          Checklist ({checklist.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "questions"}
          className={`tab-btn ${tab === "questions" ? "tab-active" : ""}`}
          onClick={() => setTab("questions")}
        >
          Questions & Copy ({questions.length})
        </button>
      </div>

      {/* Tab Panel: Claims */}
      {tab === "claims" && (
        <div role="tabpanel" aria-label="Claims and Trust Gate results">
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
              <p className="muted">No claims match the selected filter.</p>
            )}
            {filteredClaims.map((claim) => {
              const isActive = activeClaimId === claim.id;
              return (
                <article
                  key={claim.id}
                  id={`claim-card-${claim.id}`}
                  className={`claim-card ${isActive ? "claim-active" : ""} ${
                    claim.trust_status === "Blocked" ? "claim-blocked" : ""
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
                      <span className="claim-topic">{claim.topic}</span>
                    </div>
                  </div>

                  <p className="claim-statement">{claim.statement}</p>

                  {claim.quote ? (
                    <blockquote className="claim-quote">“{claim.quote}”</blockquote>
                  ) : (
                    <p className="muted small">No quote in source (flagged for confirmation).</p>
                  )}

                  <div className="checks-row" aria-label="Three-Check Trust Gate details">
                    <span className={claim.checks.quote_match ? "chk-pass" : "chk-fail"}>
                      {claim.checks.quote_match ? "PASS" : "FAIL"} · Quote match
                    </span>
                    <span className={claim.checks.number_date_consistency ? "chk-pass" : "chk-fail"}>
                      {claim.checks.number_date_consistency ? "PASS" : "FAIL"} · Numbers/dates
                    </span>
                    <span className={claim.checks.negation_conflict ? "chk-pass" : "chk-fail"}>
                      {claim.checks.negation_conflict ? "PASS" : "FAIL"} · Negation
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
        <div role="tabpanel" aria-label="Editable project brief" className="brief-editor">
          <div className="editor-top">
            <p className="muted small">
              Unresolved items explicitly say <strong>To be confirmed</strong>. Edit any field directly.
            </p>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => copyText("brief", briefToText(brief))}
            >
              {copiedKey === "brief" ? "Copied Brief!" : "Copy Brief (Markdown)"}
            </button>
          </div>

          <label className="field-label">
            Project Summary
            <textarea
              rows={2}
              value={brief.project_summary}
              onChange={(e) => setBrief({ ...brief, project_summary: e.target.value })}
            />
          </label>

          <label className="field-label">
            Goals (one per line)
            <textarea
              rows={3}
              value={brief.goals.join("\n")}
              onChange={(e) => updateBriefList("goals", e.target.value)}
            />
          </label>

          <label className="field-label">
            Deliverables (one per line)
            <textarea
              rows={3}
              value={brief.deliverables.join("\n")}
              onChange={(e) => updateBriefList("deliverables", e.target.value)}
            />
          </label>

          <div className="field-grid">
            <label className="field-label">
              Timeline
              <input
                type="text"
                className={brief.timeline === "To be confirmed" ? "input-tbc" : ""}
                value={brief.timeline}
                onChange={(e) => setBrief({ ...brief, timeline: e.target.value })}
              />
            </label>

            <label className="field-label">
              Budget
              <input
                type="text"
                className={brief.budget === "To be confirmed" ? "input-tbc" : ""}
                value={brief.budget}
                onChange={(e) => setBrief({ ...brief, budget: e.target.value })}
              />
            </label>
          </div>

          <label className="field-label">
            Audience & Style
            <input
              type="text"
              className={brief.audience_and_style === "To be confirmed" ? "input-tbc" : ""}
              value={brief.audience_and_style}
              onChange={(e) => setBrief({ ...brief, audience_and_style: e.target.value })}
            />
          </label>

          <label className="field-label">
            Constraints (one per line)
            <textarea
              rows={2}
              value={brief.constraints.join("\n")}
              onChange={(e) => updateBriefList("constraints", e.target.value)}
            />
          </label>

          <label className="field-label">
            Out of Scope
            <input
              type="text"
              className={brief.out_of_scope === "To be confirmed" ? "input-tbc" : ""}
              value={brief.out_of_scope}
              onChange={(e) => setBrief({ ...brief, out_of_scope: e.target.value })}
            />
          </label>
        </div>
      )}

      {/* Tab Panel: Editable Checklist */}
      {tab === "checklist" && (
        <div role="tabpanel" aria-label="Editable scope checklist" className="checklist-panel">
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
              placeholder="Add another checklist item..."
            />
            <button type="button" className="btn-secondary btn-sm" onClick={addChecklistItem}>
              Add
            </button>
          </div>

          <ul className="checklist-list">
            {checklist.map((item) => (
              <li key={item.id} className="checklist-row">
                <button
                  type="button"
                  className={`pill ${
                    item.status === "Confirmed" ? "pill-confirmed" : "pill-review"
                  }`}
                  onClick={() => toggleChecklistStatus(item.id)}
                  aria-label={`Toggle status for ${item.item}. Currently ${item.status}.`}
                >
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
                    placeholder="Add review note..."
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
        <div role="tabpanel" aria-label="Prioritized client questions and copyable drafts">
          <ul className="question-list">
            {questions.map((q) => (
              <li key={q.id} className="question-card">
                <div className="claim-badges">
                  <span className={`pill pill-prio-${q.priority.toLowerCase()}`}>
                    {q.priority} priority
                  </span>
                  <span className="claim-topic">{q.topic}</span>
                </div>
                <p className="question-text">{q.question}</p>
                <p className="muted small">Why it matters: {q.why_it_matters}</p>
              </li>
            ))}
          </ul>

          <div className="draft-box">
            <div className="draft-header">
              <h3>WhatsApp Draft</h3>
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() => copyText("whatsapp", waDraft)}
              >
                {copiedKey === "whatsapp" ? "Copied WhatsApp!" : "Copy WhatsApp"}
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

          <div className="draft-box">
            <div className="draft-header">
              <h3>Email Draft</h3>
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() =>
                  copyText("email", `Subject: ${emailSubject}\n\n${emailBody}`)
                }
              >
                {copiedKey === "email" ? "Copied Email!" : "Copy Email"}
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
      )}

      <div className="sr-only" aria-live="polite">
        {copiedKey ? `Copied ${copiedKey} to clipboard.` : ""}
      </div>
    </section>
  );
};
