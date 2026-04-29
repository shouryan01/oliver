# The Tailor — Build Tracker

## Phase 1: Backend Foundation
- [x] Scaffold project structure (backend/ + frontend/ dirs)
- [x] `backend/models.py` — Pydantic v2 schemas
- [x] `backend/db.py` — SQLite via aiosqlite
- [x] `backend/routers/ingest.py` — PDF/Markdown → MasterProfile
- [x] `backend/routers/scrape.py` — URL → JD JSON (httpx + BS4 fallback)
- [x] `backend/routers/synthesize.py` — Invention Engine (Gemini 2.5 Pro)
- [x] `backend/routers/validate.py` — Confidence scoring pass
- [x] `backend/invention_prompt.py` — Structured Gemini prompt
- [x] `backend/main.py` — FastAPI app entrypoint + CORS
- [x] `backend/requirements.txt`
- [ ] Port `keywords.ts` → `backend/keywords.py`
- [ ] Port `scorer.ts` → `backend/scorer.py`

## Phase 2: Frontend — Approval Form + PDF Preview
- [x] Init Next.js 16 app in `frontend/`
- [x] `frontend/app/page.tsx` — Upload landing page
- [x] `frontend/app/tailor/page.tsx` — Main workflow (JD → Level → Approve)
- [x] `frontend/app/tailor/ApprovalForm.tsx` — Color-coded bullet editor
- [x] `frontend/app/tailor/PDFPreview.tsx` — Deedy layout (React-PDF)
- [ ] `frontend/app/settings/page.tsx` — API keys + font preferences

## Phase 3: Invention Engine (thinking_level)
- [ ] Wire `invention_level` → `thinkingConfig.thinkingBudget`
- [ ] Confidence tier coloring in ApprovalForm
- [ ] Study guide tooltip rendering

## Phase 4: Scraping
- [ ] Firecrawl integration (optional, behind feature flag)
- [ ] Playwright headless fallback

## Phase 5: Polish
- [ ] Session history (SQLite sessions table)
- [ ] Study guide export (PDF/Markdown)
- [ ] Font switcher (Lato/Open Sans vs Aptos)
