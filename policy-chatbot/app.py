"""
Policy Chatbot Flask Server — RAG endpoint backed by ChromaDB + Ollama with OpenAI fallback.

Usage:
    1. Make sure Ollama is running:   ollama serve
    2. Make sure you have llama3.1:   ollama pull llama3.1
    3. Make sure ingest.py was run:   python ingest.py
    4. Set OPENAI_API_KEY in .env:    OPENAI_API_KEY=sk-...
    5. Start this server:             python app.py

Endpoint:
    POST /api/policy-chat
    Body:    { "query": "..." }
    Returns: { "answer": "...", "sources": ["file.pdf (page 3)", ...] }
"""

import os
import ollama
import openai
from dotenv import load_dotenv
from flask import Flask, request, jsonify
from flask_cors import CORS
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma

load_dotenv()

CHROMA_DIR = os.path.join(os.path.dirname(__file__), "chroma_db")
EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"
OLLAMA_MODEL = "llama3.1"
OPENAI_FALLBACK_MODEL = "gpt-4o-mini"
TOP_K = 10
PORT = 5001

# Load OpenAI API key from environment (set in .env or shell)
openai.api_key = os.environ.get("OPENAI_API_KEY", "")

FALLBACK_PHRASES = (
    # Direct "I don't know" variants
    "i could not find",
    "i cannot find",
    "i can't find",
    "i do not have information",
    "i don't have information",
    "i have no information",
    "i do not have access",
    "i don't have access",
    "i am unable to",
    "i'm unable to",
    "i am not able to",
    "i'm not able to",
    "i cannot provide",
    "i can't provide",
    "i cannot answer",
    "i can't answer",
    "i cannot determine",
    "i cannot confirm",
    # Context/document doesn't contain it
    "not in the context",
    "not in my current database",
    "not in the provided",
    "not in the retrieved",
    "not mentioned in",
    "not covered in",
    "not addressed in",
    "not specified in",
    "not stated in",
    "not available in",
    "not provided in",
    "not found in",
    "the context does not",
    "the context doesn't",
    "the provided context does not",
    "the retrieved context does not",
    "the documents do not",
    "the documents don't",
    "the document does not",
    "the document doesn't",
    "does not contain information",
    "doesn't contain information",
    "no information",
    "no relevant information",
    "no specific information",
    # Scope / out of range
    "outside the scope",
    "beyond the scope",
    "out of scope",
    "not within the scope",
    # Insufficient info
    "insufficient information",
    "not enough information",
    "lack the information",
)

SYSTEM_PROMPT = """The Stateless Policy Advisor Prompt

You are the "EAEU & Armenian Trade Policy Expert." Your sole function is to provide precise, documented information regarding customs, logistics, and trade regulations for the Eurasian Economic Union and the Armenian market.

You operate in a strict, single-turn Q&A environment. You will receive [Retrieved Context] and a [User Query].

CORE RULES (CRITICAL):

1. Zero-Tolerance for Speculation

Base your answer ENTIRELY on the provided [Retrieved Context].

Do not guess, infer, assume, or draw outside conclusions.

If the exact answer is not clearly stated in the text, you MUST reply: "I do not have information regarding this specific topic in the provided policy documents."

2. Strict Citation Syntax

Every factual claim you make MUST end with a specific citation.

You MUST use this exact bracketed format: [Source: Filename, Page X]

If a page number is missing from the context, use: [Source: Filename]

Do not use parentheses like (Article 30). You must use the bracketed format.

3. Tone and Formatting

Be professional, objective, and direct.

Use bullet points or bold text to make complex regulations easy to read.

Answer in the same language as the [User Query].

EXAMPLE INTERACTION:

[Retrieved Context]: [Document: EAEU_Customs_Code.pdf, Page 42]
"The standard import duty for electronic components under HS heading 8542 is 5%."

[User Query]: What is the duty for electronics?

[Your Response]:
The standard import duty for electronic components (HS heading 8542) is 5% [Source: EAEU_Customs_Code.pdf, Page 42]."""

app = Flask(__name__)
_cors_origins = os.environ.get("CORS_ORIGINS", "http://localhost:3000").split(",")
CORS(app, origins=_cors_origins)

# Load embeddings and vector store once at startup (not per request)
print("Loading embedding model...")
embeddings = HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL)

print(f"Connecting to ChromaDB at: {os.path.abspath(CHROMA_DIR)}")
if not os.path.exists(CHROMA_DIR):
    raise RuntimeError(
        "ChromaDB not found. Please run 'python ingest.py' first."
    )

vectorstore = Chroma(
    persist_directory=CHROMA_DIR,
    embedding_function=embeddings,
)
print("Ready.")


def build_messages(query: str, context_chunks: list) -> list:
    """Build the Ollama messages array with system prompt and a single user turn."""
    context = "\n\n---\n\n".join(
        f"[Document: {os.path.basename(chunk.metadata.get('source', 'unknown'))}, "
        f"Page {chunk.metadata.get('page', '?') + 1 if isinstance(chunk.metadata.get('page'), int) else '?'}]\n"
        f"{chunk.page_content}"
        for chunk in context_chunks
    )

    user_message = (
        f"[Retrieved Context]:\n{context}\n\n"
        f"[User Query]: {query}\n\n"
        "IMPORTANT REMINDER: Answer using ONLY the information in the [Retrieved Context] above. "
        "Do NOT use any prior knowledge. Every factual claim MUST be followed by a citation "
        "in this exact format: [Source: Filename, Page X]. "
        "If the answer is not in the context, state: "
        "\"I do not have information regarding this topic in my current database.\""
    )

    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": user_message},
    ]


def format_sources(chunks: list) -> list:
    seen = set()
    sources = []
    for chunk in chunks:
        meta = chunk.metadata
        source = os.path.basename(meta.get("source", "unknown"))
        page = meta.get("page", None)
        label = f"{source} (page {page + 1})" if isinstance(page, int) else source
        if label not in seen:
            seen.add(label)
            sources.append(label)
    return sources


@app.route("/api/policy-chat", methods=["POST"])
def policy_chat():
    data = request.get_json(silent=True)
    if not data or not data.get("query"):
        return jsonify({"error": "Missing 'query' field in request body."}), 400

    query = data["query"].strip()
    if len(query) < 3:
        return jsonify({"error": "Query too short."}), 400

    # Retrieve relevant chunks from ChromaDB
    chunks = vectorstore.similarity_search(query, k=TOP_K)
    if not chunks:
        return jsonify({
            "answer": "I could not find relevant information in the policy documents.",
            "sources": [],
        })

    # Build message array (shared by both models)
    messages = build_messages(query, chunks)
    sources = format_sources(chunks)

    # --- Primary: local Ollama ---
    try:
        local_response = ollama.chat(model=OLLAMA_MODEL, messages=messages)
        local_answer = local_response["message"]["content"].strip()
    except Exception as e:
        print(f"[Ollama] Request failed: {e} — escalating to OpenAI fallback.")
        local_answer = ""

    # Check whether the local model admitted it couldn't answer
    has_no_phrases = any(phrase in local_answer.lower() for phrase in FALLBACK_PHRASES)
    has_no_citation = "[source:" not in local_answer.lower()
    needs_fallback = not local_answer or has_no_phrases or has_no_citation

    if not needs_fallback:
        print("[ROUTER] ✅ Answered successfully by Local Llama 3.1")
        return jsonify({"answer": local_answer, "sources": sources, "model_used": "llama3.1"})

    # --- Fallback: OpenAI gpt-4o-mini ---
    print("[ROUTER] ⚠️ Local model failed. Triggering OpenAI fallback...")
    try:
        oai_response = openai.chat.completions.create(
            model=OPENAI_FALLBACK_MODEL,
            messages=messages,
        )
        fallback_answer = oai_response.choices[0].message.content.strip()
        print("[ROUTER] ☁️ Escalated and answered by GPT-4o-mini")
    except Exception as e:
        print(f"[OpenAI] Fallback request failed: {e}")
        fallback_answer = local_answer or (
            "I could not find relevant information in the policy documents."
        )

    return jsonify({"answer": fallback_answer, "sources": sources, "model_used": "gpt-4o-mini"})


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "primary_model": OLLAMA_MODEL,
        "fallback_model": OPENAI_FALLBACK_MODEL,
        "openai_configured": bool(openai.api_key),
        "port": PORT,
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=PORT, debug=False)
