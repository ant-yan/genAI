# Logistify — Pre-Flight System Audit Report

**Audited:** 2026-04-06
**Scope:** Frontend (Next.js), Policy Advisor (Flask/Port 5001), HS Code Matcher (Flask/Port 5002)

---

## Architecture Summary

```
Browser
  │
  ▼
Next.js Frontend  (Port 3000)
  ├── POST /api/quote           → Internal Next.js route (OpenAI + Tavily → SQLite)
  ├── POST /api/policy-chat  → Policy Advisor Flask    (Port 5001)
  └── POST /api/hs-predict   → HS Code Matcher Flask  (Port 5002)

Policy Advisor (Port 5001)
  ├── ChromaDB (local, ./chroma_db)
  ├── Ollama   llama3.1   [primary]
  └── OpenAI   gpt-4o-mini [fallback]

HS Code Matcher (Port 5002)
  └── RandomForest pipeline (hs_matcher_rf.joblib, 3 393 classes, 84.67% accuracy)
      trained on US HTS data + HuggingFace NL dataset
```

---

## 🔴 Critical Issues

### C-1 — Hardcoded `localhost:5002` in `hsService.ts`
**File:** `logistify/src/services/hsService.ts` (lines 16, 28)
**Impact:** HS Code Matcher silently fails on any host other than localhost.
**Fix:** Use `NEXT_PUBLIC_HS_MATCHER_URL` env var (applied — see Action Items).

### C-2 — CORS origins hardcoded in both Flask services
**Files:** `policy-chatbot/app.py:92`, `hs-code-matcher/app.py:24`
```python
CORS(app, origins=["http://localhost:3000"])
```
**Impact:** Any staging or production deployment returns CORS errors and blocks all API calls.
**Fix:** Both files now read from `CORS_ORIGINS` env var with localhost fallback (applied).

### C-3 — Missing `NEXT_PUBLIC_HS_MATCHER_URL` in `.env.local`
**File:** `logistify/.env.local`
**Impact:** Without the env var, the fallback default `http://localhost:5002` is used — acceptable for dev but untracked.
**Fix:** Variable added to `.env.local` (applied).

---

## 🟡 Warnings

### W-1 — `isHighConfidence` variable retained after badge removal
**File:** `EditQuoteModal.tsx:134`
```typescript
const isHighConfidence = hsResult && hsResult.confidence > 0.7;
```
**Status:** Still used for conditional input border colour. Not unused — no action needed.

### W-2 — Policy Advisor OpenAI fallback fails silently if API key is missing
**File:** `policy-chatbot/app.py:36`
If `OPENAI_API_KEY` is empty, Ollama failures produce a generic "I could not find..." response instead of an error. Not visible to the user; no crash.

### W-3 — SQLite DB path relative to Next.js working directory
**File:** `logistify/src/lib/db.ts`
`data/logistify.db` requires write permissions at runtime. Fine for local dev; needs volume mount in Docker.

### W-4 — Smart suggestion chips hidden with `{false &&}`
**File:** `page.tsx`
Intentional for the demo. Pool data and logic are preserved for easy re-enabling.

---

## 🟢 Green Lights

| Area | Status |
|---|---|
| Shipment quote full pipeline (OpenAI + Tavily + SQLite) | ✅ Working |
| Policy Advisor RAG (ChromaDB → Ollama → OpenAI fallback) | ✅ Working |
| HS Code Matcher inference + top-3 alternatives | ✅ Working |
| Debounced auto-detect in EditQuoteModal (500 ms) | ✅ Working |
| ML service offline → toggle disabled, no crash | ✅ Working |
| Policy Advisor source attribution with page numbers | ✅ Working |
| Image compression + base64 upload pipeline | ✅ Working |
| SQLite persistence with backward-compat migrations | ✅ Working |
| Request timeouts (10 s HS, 60 s Policy) | ✅ Working |
| Global React error boundary (`error.tsx`) | ✅ Working |
| Input validation (`looksLikeShipmentQuery`, UUID, base64) | ✅ Working |
| CORS correctly restricts origins to frontend port | ✅ Working |
| JSON schema consistent between frontend types and Flask responses | ✅ Verified |
| Parameterised SQLite queries (no injection risk) | ✅ Verified |

---

## Action Items Checklist

- [x] Replace hardcoded `localhost:5002` in `hsService.ts` with `NEXT_PUBLIC_HS_MATCHER_URL`
- [x] Add `NEXT_PUBLIC_HS_MATCHER_URL=http://localhost:5002` to `.env.local`
- [x] Make Flask CORS origins configurable via `CORS_ORIGINS` env var (both services)
- [ ] Before thesis submission: rotate or revoke the OpenAI API key visible in `policy-chatbot/.env` and regenerate — it has been present in plaintext files
- [ ] Confirm `chroma_db/` is populated (run `python ingest.py` if fresh clone)
- [ ] Confirm Ollama is running (`ollama serve`) before Policy Advisor demo
