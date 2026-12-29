# BriefReady — Round 2 Submission Document

**Team:** Team Coder Army  
**Members:** Raj Kulkarni, Yash Sharma  
**Hackathon:** CodeOfDuty Hackathon (We Code Coders)  
**Official Build Window:** Dec 29, 2026 10:00 AM IST – Jan 1, 2027 10:00 AM IST  
**Submission Rule:** Team leader submits a single filing; repository, PDF, and live links must open publicly in incognito with zero sign-in.

### Live Deployment (Render)
- **Frontend (Static Site):** https://briefready-frontend-yuiy.onrender.com
- **Backend API (Web Service):** https://briefready-5j4m.onrender.com ([/health](https://briefready-5j4m.onrender.com/health))
- **Cold-start note:** The free Render backend may take ~50s to wake on the first cold request.

---

## 1. Completed Features (Round 2 MVP)

- **Zero-login public-ready workflow:** Opens directly to a two-pane workspace with no login, settings page, database, empty dashboard, or onboarding walkthrough.
- **Side-by-side analysis:** Paste any raw client message (or load 1 of 3 presets: *Bakery website*, *Coaching redesign*, *Ultra-short WhatsApp note*) while keeping the original text visible beside structured output.
- **Claim labeling & vague-word flags:** Labels items `Confirmed`, `Unclear`, or `Missing` with exact verbatim quotes and flags subjective/unbounded words (`modern`, `simple`, `ASAP`, `quickly`, `around`, `maybe`, `affordable`, `etc`, etc.) with exact character spans.
- **Click, hover, and keyboard highlight sync:** Clicking, hovering, focusing, or pressing Enter/Space on a source span syncs with its claim card (and vice versa). Every color badge includes explicit text labels.
- **Standout feature — Three-Check Trust Gate (`backend/trust_gate.py`, pure Python, no AI):**
  1. **Normalized quote match** (curly quotes, dashes, casing, whitespace normalization + exact character offsets).
  2. **Number / date consistency** (commas, `k`/`lakh`/`cr`/`m` suffixes, word numbers, month names, currency symbols/codes).
  3. **Negation conflict detection** (flags polarity flips on overlapping content).
  - Statuses: `Verified | Needs review | Blocked`. Hard invariant: unmatched or failed claims cannot stay `Confirmed` (`unverified_confirmed_count == 0`).
- **Editable Brief & Checklist:** All unresolved items default to **`To be confirmed`** (no silent guesses). Reviewers can edit brief fields, copy the brief as Markdown, and toggle/edit/add/remove checklist items.
- **Prioritized Copyable Client Questions:** High/Medium/Low questions rendered into editable, one-click copyable **WhatsApp** and **Email** drafts with `aria-live` feedback.
- **Responsible design:** Zero message storage (in-memory only), server-side `LLM_API_KEY` only, XML `<client_request_data>` prompt-injection framing, deterministic PII warning banner (email, phone, PAN-like, card/ID-like digits), visible Privacy & AI disclosure banner, and human-in-the-loop editing.
- **Resilient API:** `GET /health`, `POST /api/analyze`, CORS, 1 automatic JSON repair retry when LLM is enabled, and pure-Python deterministic fallback when `LLM_API_KEY` is unset.

---

## 2. Technology & Implementation Details

- **Backend (`backend/`):** Python 3.14, FastAPI, Pydantic v2, Uvicorn, pytest.
  - `schemas.py` — strict typed API models (`AnalyzeRequest`, `AnalyzeResponse`, `Claim`, `QuoteSpan`, `VagueTerm`, `BriefSection`, `ChecklistItem`, `ClientQuestion`, `MessageDrafts`, `TrustSummary`, `PiiWarning`).
  - `trust_gate.py` — pure-Python stdlib Three-Check Trust Gate, vague-word scanner, and PII detector.
  - `main.py` — FastAPI server, greeting-aware clause splitter, topic classifier, prompt-injection LLM wrapper (1 JSON retry), deterministic fallback, and Trust Gate checklist sync.
  - `test_trust_gate.py` — 6 automated pytest tests (invented quote, changed number/date, negation conflict vs. preserved negation, empty input, valid quote + exact span, Missing claim + PII detection).
- **Frontend (`frontend/`):** React 18, TypeScript (strict), Vite 6, plain accessible CSS (no external font CDNs or trackers).
  - `src/types.ts` — shared TypeScript interfaces matching backend schemas.
  - `src/components/SourcePane.tsx` — textarea, sample presets, overlap-safe highlight renderer, vague-word list, keyboard/click/hover sync.
  - `src/components/BriefPane.tsx` — privacy/AI banner, PII alert, Trust Gate summary strip, tabbed Claims / Editable Brief / Editable Checklist / Questions & Copy views.
  - `src/App.tsx`, `src/main.tsx`, `src/index.css`, `index.html`.
- **Deployment & config:** `render.yaml` (FastAPI web service + static Vite frontend), `.env.example`, `.gitignore`.

---

## 3. Changes vs. Round 1 Plan

- **From plan to working incognito MVP:** Converted the Round 1 concept into a working, end-to-end two-pane web application deployable with zero login, DB, or onboarding friction.
- **Pure-Python Trust Gate:** Implemented the Three-Check Trust Gate deterministically in Python stdlib (no LLM verifier) with a hard invariant downgrading unverified `Confirmed` claims to `Unclear` (`Blocked`).
- **Deterministic zero-key fallback:** Added a pure-Python fallback analyzer so demos stay reliable even without `LLM_API_KEY`, while retaining the server-side OpenAI-compatible LLM path with 1 JSON retry.
- **E2E polish from browser verification:** Fixed source-span click-to-toggle state, filtered pure greetings (`"Hey!"`) out of claims/summary, ranked `Deliverables` ahead of `Timeline`, separated `Contact Detail`, wrapped email subjects on word boundaries, and changed checklist descriptions from single-line inputs to wrapped textareas.
- **Strict MVP boundary:** Excluded login, settings, persistence, and external messaging integrations to honor the privacy and build-window rules.

---

## 4. Three Meaningful Round 3 Upgrades (Non-Cosmetic)

1. **Client-reply diff loop:** Paste the client's follow-up WhatsApp or email reply, map responses to existing **`To be confirmed`** items, re-run the Three-Check Trust Gate on new quotes, and display a side-by-side scope diff before updating the brief (ephemeral/session-only).
2. **Domain-specific scope-gap rules:** Add selectable rule packs (e.g., Local Business Website, SaaS MVP, Coaching/EdTech, Branding/Social) that catch domain-specific omissions and produce targeted acceptance criteria and follow-up questions.
3. **WCAG 2.1 AA keyboard navigation + JSON/MD export:** Complete roving-tabindex tab navigation, focus management, and keyboard shortcuts alongside downloadable **JSON** and **Markdown** exports that include the brief, checklist, and Trust Gate audit counts.

---

## 5. Individual Contributions (Team Coder Army)

*(Confirm final split before single team-leader submission.)*

- **Raj Kulkarni:** Backend API (`schemas.py`, `main.py`), pure-Python Three-Check Trust Gate (`trust_gate.py`), `pytest` suite (`test_trust_gate.py`), deployment config (`render.yaml`, `.env.example`, `.gitignore`), and submission docs.
- **Yash Sharma:** Frontend UI (`SourcePane.tsx`, `BriefPane.tsx`, `App.tsx`, `types.ts`, `index.css`), side-by-side highlight sync, editable brief/checklist UX, WhatsApp/Email copy flows, accessibility text labels, and incognito QA.

---

## 6. AI, Tool & License Disclosures

- **AI coding assistant:** Built inside the official hackathon window using **Google Antigravity** for code drafting, editing, browser verification, and documentation.
- **Runtime AI:** Default mode runs **without any external AI call** (deterministic Python fallback). Optional server-side LLM mode wraps untrusted input in `<client_request_data>` tags and runs every claim through `trust_gate.py`.
- **Open-source libraries:** Python stdlib, FastAPI, Pydantic, Uvicorn, pytest, React, ReactDOM, TypeScript, Vite, `@vitejs/plugin-react`.
- **Templates / reused code / data:** No paid templates, proprietary datasets, or real client messages. All sample presets are synthetic demo texts using `.example` domains.
- **Privacy, secrets & IP:** Zero message storage, no secrets committed in the repo, MIT-compatible open-source stack, no deceptive/harmful outputs.

---

## 7. Public Links & Verification Checklist

- **Public GitHub Repo:** https://github.com/kulkarniraj2611/briefready
- **Public Live App URL:** https://briefready-frontend-yuiy.onrender.com
- **Public API Health URL:** https://briefready-5j4m.onrender.com/health
- **Public PDF Link:** `<PASTE_PUBLIC_PDF_URL>`
- [x] `pytest` passes (6/6) with zero warnings.
- [x] `npm run build` succeeds with zero TypeScript errors.
- [x] `/api/analyze` smoke check verified `unverified_confirmed_count == 0` on bakery sample.
- [x] `.gitignore` excludes `.venv`, `node_modules`, `dist`, `.env`, `__pycache__`; repo secret scan clean.
- [ ] All deployed & submission links verified in an incognito window with zero sign-in.
