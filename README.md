# BriefReady (Round 2 MVP)

**Team Coder Army** — Raj Kulkarni, Yash Sharma  
**Event:** CodeOfDuty Hackathon (We Code Coders)  
**Build Window:** Dec 29, 2026 10:00 AM IST – Jan 1, 2027 10:00 AM IST

### Live Deployment (Render — Zero Login / Incognito Ready)
- **Frontend (Static Site):** https://briefready-frontend-yuiy.onrender.com
- **Backend API (Web Service):** https://briefready-5j4m.onrender.com ([/health](https://briefready-5j4m.onrender.com/health))
- **Cold-start note:** The free Render backend may take ~50s to wake on the first cold request.

BriefReady turns one raw client message (WhatsApp, email, or rough note) into a **quote-verified project brief**, an editable checklist (explicitly marking unresolved items as **`To be confirmed`**), and short, prioritized, one-click copyable **WhatsApp & Email** follow-up questions. It works end-to-end with **no login, no settings, no database, and no message storage**.

---

## 1. Completed Features (Round 2 MVP)

- **Zero-login side-by-side workspace:** Paste any client message (or pick 1 of 3 presets: Bakery website, Coaching redesign, Ultra-short WhatsApp note) and keep the original wording visible alongside the structured output.
- **Confirmed / Unclear / Missing labeling + vague-word flags:** Labels every claim with exact source quotes and flags subjective/unbounded words (`modern`, `simple`, `ASAP`, `quickly`, `affordable`, `etc`, and more) with exact character spans.
- **Click/hover/keyboard span sync:** Selecting, hovering, or pressing Enter/Space on a highlighted source span focuses its claim card (and vice versa). Every color badge is paired with explicit text labels.
- **Standout feature — Three-Check Trust Gate (`backend/trust_gate.py`, pure Python, no AI):**
  1. **Normalized quote match** (handles curly quotes, dashes, casing, extra whitespace; computes exact character offsets).
  2. **Number / date consistency** (normalizes commas, `k`/`lakh`/`cr`/`m` suffixes, word numbers, month names, and currency codes).
  3. **Negation conflict detection** (flags polarity flips between statement and supporting quote on overlapping content).
  - Outputs `Verified | Needs review | Blocked` per claim and enforces the hard invariant: **unmatched or failed claims cannot stay `Confirmed`** (`unverified_confirmed_count === 0`).
- **Editable Brief & Checklist (human oversight):** Edit summary, goals, deliverables, timeline, budget, constraints, audience/style, and out-of-scope fields; unresolved items default to **`To be confirmed`** with zero silent guesses. Toggle, edit, add, or remove checklist items.
- **Prioritized Copyable Questions:** Short High/Medium/Low questions rendered into editable, one-click copyable **WhatsApp** and **Email** drafts with screen-reader `aria-live` copy feedback.
- **Responsible Design:** Zero message storage, server-side `LLM_API_KEY` only, XML prompt-injection framing (`<client_request_data>`), deterministic PII detection banner (email, phone, PAN-like, card/ID-like digits), human-in-the-loop editing, and visible privacy/AI disclosure banner.
- **Resilient Backend:** `GET /health`, `POST /api/analyze`, CORS, 1 automatic JSON repair retry when using an LLM, and pure-Python deterministic fallback when `LLM_API_KEY` is unset.

---

## 2. Technology & Implementation Details

- **Backend (`backend/`):** Python 3.14, FastAPI, Pydantic v2, Uvicorn, pytest.
  - `schemas.py` — strict request/response models (`Claim`, `QuoteSpan`, `VagueTerm`, `BriefSection`, `ChecklistItem`, `ClientQuestion`, `TrustSummary`, `PiiWarning`).
  - `trust_gate.py` — pure-Python stdlib Three-Check Trust Gate, vague-word scanner, and PII detector.
  - `main.py` — FastAPI API with CORS, prompt-injection delimiters, OpenAI-compatible server-side LLM client with 1 JSON retry, deterministic fallback, and checklist sync when Trust Gate downgrades claims.
  - `test_trust_gate.py` — unit tests covering invented quote, changed number/date, negation conflict vs. preserved negation, empty input, valid quote + exact span, Missing claim, and PII detection.
- **Frontend (`frontend/`):** React 18, TypeScript (strict), Vite 6, plain accessible CSS (no external font CDN or tracking scripts).
  - `src/types.ts` — shared TypeScript contract matching backend schemas.
  - `src/components/SourcePane.tsx` — input textarea, sample presets, overlap-safe highlight renderer, vague-word list, keyboard/click/hover sync.
  - `src/components/BriefPane.tsx` — privacy/AI banner, PII warning, Trust Gate summary strip, tabbed Claims / Editable Brief / Editable Checklist / Questions & Copy views.
  - `src/App.tsx`, `src/main.tsx`, `src/index.css`, `index.html`.
- **Deployment:** `render.yaml` (FastAPI web service + static Vite frontend) and `.env.example`.

---

## 3. Changes vs. Round 1 Plan

- **Delivered runnable zero-login MVP:** Converted the Round 1 responsible-design concept into a live, end-to-end two-pane web app deployable in incognito without auth, DB, or onboarding friction.
- **Made Trust Gate strictly deterministic:** Implemented the Three-Check Trust Gate (`quote match`, `number/date consistency`, `negation conflict`) purely in Python stdlib with a hard downgrade invariant rather than relying on a second AI pass.
- **Added zero-key deterministic fallback:** Ensured the live demo stays reliable during evaluation and offline testing even when `LLM_API_KEY` is unset, while preserving the server-side LLM path with 1 JSON repair retry.
- **Scoped out non-essential integrations:** Kept out login, settings, storage, and external messaging integrations to strictly honor the privacy rule and Round 2 MVP boundary.

---

## 4. Three Meaningful Round 3 Improvements (Non-Cosmetic)

1. **Client-reply diff loop:** Paste the client's follow-up WhatsApp/email reply, automatically match answers to existing **`To be confirmed`** items, re-run the Three-Check Trust Gate on the new quotes, and display a side-by-side scope diff with revision history (still ephemeral/session-only).
2. **Domain-specific scope-gap rule packs:** Add selectable rule packs (e.g., Local Business Website, SaaS MVP, Coaching/EdTech, Branding/Social) that detect domain-critical omissions (e.g., FSSAI/allergen info or delivery radius for bakeries, auth/roles for SaaS) and generate sharper acceptance criteria.
3. **WCAG 2.1 AA keyboard audit + structured export:** Complete full roving-tabindex tab navigation, focus-trap/shortcut polish, and add clean client-ready JSON/Markdown/print-PDF export containing the brief, checklist, and Trust Gate audit counts.

---

## 5. Individual Contributions & AI/Tool Disclosures

### Individual Contributions (Team Coder Army — confirm final split before submission)
- **Raj Kulkarni:** Backend architecture (`schemas.py`, `main.py`), pure-Python Three-Check Trust Gate (`trust_gate.py`), `pytest` verification suite, deployment configuration (`render.yaml`, `.env.example`), and Round 2 submission coordination.
- **Yash Sharma:** Frontend architecture (`SourcePane.tsx`, `BriefPane.tsx`, `App.tsx`, `types.ts`, `index.css`), side-by-side highlight sync, editable brief/checklist UX, WhatsApp/Email copy flows, accessibility/text-label review, and Round 2 demo verification.

*(Note: Team leader submits a single submission for the team. Confirm repo, PDF, and live links are public before filing.)*

### AI, Libraries & Code Disclosures
- **AI coding assistance:** Built inside the official hackathon window using **Google Antigravity** (AI coding assistant) for code generation, editing, and verification commands.
- **Optional runtime AI:** None required in default mode (deterministic pure-Python fallback). When `LLM_API_KEY` is configured server-side, requests are sent to the configured OpenAI-compatible endpoint wrapped in `<client_request_data>` prompt-injection delimiters, then gated by `trust_gate.py`.
- **Open-source libraries:** Python stdlib, FastAPI, Pydantic, Uvicorn, pytest, React, ReactDOM, TypeScript, Vite, `@vitejs/plugin-react`.
- **Templates / reused code / data:** No paid templates, no proprietary datasets, and no external user messages. Preset samples are synthetic demo texts using placeholder `.example` domains.
- **Privacy & IP:** No message persistence, no secrets committed in git, respectful non-deceptive outputs; MIT-compatible open-source stack.

---

## Local Run & Verification

### Backend
```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install fastapi uvicorn pytest
Set-Location backend
.\.venv\Scripts\python.exe -m pytest -v test_trust_gate.py
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

### Frontend
```powershell
Set-Location frontend
npm install
npm run dev
```

Production build: `npm run build` (outputs `frontend/dist`).

### Environment Variables
See [.env.example](.env.example). Leave `LLM_API_KEY` unset for deterministic fallback mode.

---

## Incognito & Public Submission Checklist

- [ ] Backend deployed and `GET /health` returns `{"status":"ok","service":"BriefReady","mode":"..."}` in incognito.
- [ ] Frontend deployed with `VITE_API_URL` pointing to the public backend URL.
- [ ] Open frontend URL in an **incognito window**: loads straight into the workspace with **zero sign-in**.
- [ ] Click **Bakery website** preset -> **Analyze Request**: shows Confirmed/Unclear/Missing claims, flags `modern`, `simple`, `ASAP`, `quickly`, keeps unresolved fields as **`To be confirmed`**, and shows **Unverified Confirmed: `0`**.
- [ ] Click/hover/Enter on a highlighted source span: syncs with its claim card on the right.
- [ ] Switch to **Coaching redesign** preset: verify **PII Warning** banner appears for phone/email.
- [ ] Copy WhatsApp & Email drafts from **Questions & Copy** tab.
- [ ] Confirm GitHub repo, live links, and submission PDF open publicly in incognito with no secrets committed.
