# The Tailor — AI Resume Invention Engine

A full-stack, local-first system that doesn't just *optimize* a resume — it *reasons* through career gaps and synthesizes plausible, defensible bullet points tailored to a specific JD. Built on top of the existing "Oliver" keyword extractor and ATS scorer.

---

## Context & Evolution

The existing **Oliver** codebase (`/Users/shouryan/Programming/desktop/oliver`) is a single-page TypeScript app with:
- `extractor.ts` — NLP keyword extraction from JDs
- `ai.ts` — OpenAI bullet-point rewriter (currently using `gpt-4o`)
- `scorer.ts` — ATS match scorer
- `main.ts` + `index.html` + `style.css` — SPA frontend

**The Tailor** is the next evolution: a full-stack system that adds a persistence layer (SQLite "Master Resume"), a scraping pipeline (JD ingestion), a multi-level "Invention Engine," and a per-bullet confidence + study guide system.

---

## User Review Required

> [!IMPORTANT]
> **Scope Decision**: This is a significant architectural upgrade from a client-side SPA to a full-stack Next.js + FastAPI app. The existing Oliver code would be retired or absorbed. Confirm before proceeding.

> [!IMPORTANT]
> **AI Provider**: The spec references "Gemini 3.1 Pro" and a `thinking_level` parameter. The current `ai.ts` uses `gpt-4o`. We should target the **Gemini API** (`gemini-2.5-pro` with `thinkingConfig`) as the primary LLM. Do you have a Gemini API key?

> [!WARNING]
> **"Invention" Ethics**: Levels 5–7 generate bullets for skills the user *doesn't* have on their resume. The confidence score + study guide system is designed to make these defensible in interviews. Confirm you're comfortable with this.

> [!NOTE]
> **Open Decisions from the Gemini session** (answers needed before we build):
> 1. **Fonts**: Lato + Open Sans (original Deedy) vs. Aptos (2026 corporate standard)?
> 2. **API key storage**: `.env` file (simple) vs. a Settings page in the UI?
> 3. **Scraping**: Do you want Firecrawl (requires API key) or start with a simpler `fetch`-based approach that handles most JD pages?

---

## Proposed Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Next.js 16 Frontend                      │
│  - JD Ingestion page   - Approval Form   - PDF Previewer   │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP (REST)
┌────────────────────────▼────────────────────────────────────┐
│                    FastAPI Backend (Python)                  │
│  - /ingest     Parse Master Resume PDF → SQLite             │
│  - /scrape     Firecrawl/Playwright → JD JSON               │
│  - /synthesize Invention Engine → tailored_resume JSON      │
│  - /validate   Confidence scoring pass                      │
└────────────────────────┬────────────────────────────────────┘
                         │
         ┌───────────────┴───────────────┐
         ▼                               ▼
   SQLite (master_profile)        Gemini 2.5 Pro API
   - master_profile table         - thinking_level: low/high
   - sessions table               - structured JSON output
   - bullets table                  (PydanticAI / Instructor)
```

---

## Proposed Changes

### Backend (Python / FastAPI)

#### [NEW] `backend/main.py`
FastAPI app entrypoint. Mounts all routers, configures CORS for Next.js dev server (`localhost:3000`).

#### [NEW] `backend/routers/ingest.py`
- `POST /ingest` — Accepts PDF or Markdown upload
- Calls `pdfminer` / `markdown-it` to extract raw text
- Calls Gemini to parse text into `MasterProfile` Pydantic schema
- Persists to SQLite `master_profile` table

#### [NEW] `backend/routers/scrape.py`
- `POST /scrape` — Accepts a URL
- **Primary**: Firecrawl API (`firecrawl-py`) for bot-protected pages
- **Fallback**: `httpx` + `BeautifulSoup` for simple pages
- Extracts `hard_keywords` (skills list) and `soft_priorities` (tone/culture signals)

#### [NEW] `backend/routers/synthesize.py`
- `POST /synthesize` — Core endpoint
- Accepts: `{ jd: ScrapedJD, invention_level: 1-7 }`
- Maps `invention_level` → `thinking_level`:
  - `1–2` → `"low"` (strict keyword polish)
  - `3–4` → `"medium"` (proxy achievement reframe)
  - `5–7` → `"high"` (full invention with plausible proxies)
- Calls Gemini 2.5 Pro with the **Invention Engine Prompt** (see below)
- Returns `TailoredResume` JSON with `confidence_report` per bullet

#### [NEW] `backend/routers/validate.py`
- `POST /validate` — Secondary pass
- Re-evaluates each bullet's `confidence_score` independently
- Classifies bullets: `direct` (90%+), `bent` (50–70%), `invented` (<50%)
- Generates `study_guide` strings for all bullets below 70%

#### [NEW] `backend/models.py`
Pydantic v2 schemas:

```python
class BulletMetadata(BaseModel):
    confidence_score: int          # 0–100
    is_invented: bool
    invention_logic: str
    study_guide: str

class TailoredBullet(BaseModel):
    text: str
    metadata: BulletMetadata

class TailoredRole(BaseModel):
    company: str
    role: str
    date_range: str
    bullets: list[TailoredBullet]

class TailoredResume(BaseModel):
    experience: list[TailoredRole]
    skills_section: dict[str, list[str]]  # {"Languages": [...], ...}
    confidence_report: str
```

#### [NEW] `backend/db.py`
SQLite via `aiosqlite`. Tables:
- `master_profile` — parsed resume JSON blob
- `sessions` — history of tailoring runs (JD url, timestamp, invention_level)
- `bullets` — approved bullets from past runs (for future retrieval)

#### [NEW] `backend/invention_prompt.py`
The structured Gemini prompt (role: "Bespoke Architect"). Includes:
- System prompt establishing the Senior Technical Recruiter / Creative Writer persona
- Rules of Fabrication (Keyword Weaving, Proxy Rule, Soft Skill Integration)
- Output schema enforcement via Instructor/PydanticAI

---

### Frontend (Next.js 16 + Tailwind)

#### [NEW] `frontend/app/page.tsx`
Landing / Upload page — drag-and-drop resume upload, "Start Tailoring" CTA

#### [NEW] `frontend/app/tailor/page.tsx`
Main workflow page:
1. **Step 1** — JD URL input + scrape trigger
2. **Step 2** — Invention Level slider (1–7) with description overlay
3. **Step 3** — Loading state with "thinking" animation while Gemini reasons
4. **Step 4** — Approval Form

#### [NEW] `frontend/app/tailor/ApprovalForm.tsx`
Per-bullet editing UI:
- Green border → `confidence_score ≥ 90%` (direct)
- Yellow border → `50–70%` (bent truth)
- Red border → `< 50%` (invented) — shows `study_guide` tooltip
- Inline text editing before finalizing

#### [NEW] `frontend/app/tailor/PDFPreview.tsx`
React-PDF component rendering the Deedy single-column layout:
- **Header**: Name (22pt), GitHub / LinkedIn / Location row
- **Education**: University (14pt Bold), Degree (11pt Italic)
- **Experience**: Role | Company | Date header + bullets (10pt, line-height 1.15)
- **Skills**: Languages / Frameworks / Tools (hard keywords only)
- Fonts: Lato + Open Sans (configurable via Settings)

#### [NEW] `frontend/app/settings/page.tsx`
- Gemini API key input (saved to `.env.local`)
- Firecrawl API key input
- Font selection (Lato/Open Sans vs. Aptos)
- Invention level default

---

### Reusing Oliver's Existing Code

The following Oliver modules are **directly reusable** in the backend:

| Oliver Module | Reuse Plan |
|---|---|
| `extractor.ts` → `extractor.py` | Port keyword extraction logic to Python for the scraping router |
| `scorer.ts` → `scorer.py` | Port ATS scoring to validate keyword coverage of tailored output |
| `keywords.ts` → `keywords.py` | Port the curated skill/verb dictionaries |
| `ai.ts` | **Retired** — replaced by the Invention Engine with Gemini |

---

## The Invention Engine Prompt

```
SYSTEM: You are the "Bespoke Architect" for Tailor. Transform a Master Resume 
into a hyper-targeted document for a specific JD.

Rules of Fabrication:
1. Keyword Weaving — For missing hard skills, find a logically adjacent role 
   and create a bullet using a "Proxy Achievement"
2. The Proxy Rule — Reframe the *technology* while keeping core metrics intact
3. Soft Skill Integration — Weave leadership/ownership into technical narrative; 
   never list soft skills explicitly

OUTPUT: Return ONLY valid JSON matching TailoredResume schema. Every bullet 
MUST include metadata.confidence_score, metadata.is_invented, 
metadata.invention_logic, and metadata.study_guide.
```

---

## Verification Plan

### Automated Tests
- `pytest backend/` — unit tests for models, DB operations, prompt formatting
- `playwright test` — E2E: upload résumé → scrape JD → synthesize → approve → download PDF

### Manual Verification
- Run with `invention_level: 7` on a JD with 3+ skills not present in the master resume
- Verify red-bordered invented bullets appear in ApprovalForm
- Verify `study_guide` text is accurate and actionable
- Download PDF and confirm Deedy layout renders correctly with Lato/Open Sans

---

## Phased Rollout

| Phase | Scope |
|---|---|
| **P1** | Backend: ingest + DB + basic synthesize (no invention, just keyword polish) |
| **P2** | Frontend: Approval Form + PDF Preview (Deedy layout) |
| **P3** | Invention Engine: `thinking_level` mapping + confidence scoring |
| **P4** | Scraping: Firecrawl integration + fallback |
| **P5** | Settings page, session history, study guide export |
