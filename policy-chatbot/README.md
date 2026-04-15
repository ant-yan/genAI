# Policy Advisor Microservice

RAG-based trade policy chatbot backed by ChromaDB + Ollama (local) with OpenAI fallback.
Serves the Logistify frontend on **port 5001**.

---

## Prerequisites

| Tool | Purpose |
|---|---|
| Python 3.9+ | Runtime |
| [Ollama](https://ollama.com) | Local LLM inference |
| `llama3.1` model | Primary answering model |

---

## Setup (run once after cloning)

### 1 — Install dependencies
```bash
pip install -r requirements.txt
```

### 2 — Configure environment
Copy the example and fill in your OpenAI API key:
```bash
cp .env.example .env
# then edit .env and set OPENAI_API_KEY=sk-...
```

### 3 — Seed the vector database ⚠️ Required step
This builds the ChromaDB index from the PDF policy documents.
**Reviewers and contributors must run this before starting the server.**

```bash
python seed_vector_db.py
```

Expected output:
```
[1/4] Validating knowledge base ...
      Found 3 PDF(s) in .../knowledge
[2/4] Loading and chunking PDFs ...
[3/4] Loading embedding model ...   ← downloads ~90 MB on first run
[4/4] Embedding 1 200 chunks and writing to ./chroma_db ...
 Done!  1 200 chunks stored in ./chroma_db
```

### 4 — Start Ollama
```bash
ollama serve
ollama pull llama3.1   # first time only
```

### 5 — Start the API server
```bash
python app.py
```

Server starts at `http://localhost:5001`. Verify with:
```bash
curl http://localhost:5001/health
```

---

## API Reference

### `POST /api/policy-chat`
```json
// Request
{ "query": "What is the EAEU duty rate for electronics?" }

// Response
{
  "answer": "The standard import duty for ...",
  "sources": ["Customs-Code-of-the-EAEU.pdf (page 42)"],
  "model_used": "llama3.1"
}
```

### `GET /health`
Returns service status and model configuration.

---

## Architecture

```
POST /api/policy-chat
       │
       ▼
ChromaDB similarity search (top 10 chunks)
       │
       ▼
Ollama llama3.1  ──(fails or no answer?)──▶  OpenAI gpt-4o-mini
       │                                             │
       └─────────────────────────────────────────────┘
                           │
                           ▼
              { answer, sources, model_used }
```

---

## Knowledge Base

PDF documents live in `../knowledge/` (project root).
Re-run `python seed_vector_db.py` any time documents are added or updated.

| Document | Coverage |
|---|---|
| `Customs-Code-of-the-EAEU.pdf` | EAEU customs procedures, valuation, duties |
| `LAW OF THE REPUBLIC OF ARMENIA ON CUSTOMS REGULATION.pdf` | Armenian customs law |
| `lithium-battery-guidance-document.pdf` | Hazmat/battery shipping rules |

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `OPENAI_API_KEY` | Yes (for fallback) | OpenAI API key — used when Ollama cannot answer |
| `CORS_ORIGINS` | No | Comma-separated allowed origins. Default: `http://localhost:3000` |
