"""
seed_vector_db.py — One-time ChromaDB initialisation for the Policy Advisor.

Run this script once after cloning the repository (or whenever the PDF documents
in the Knowledge folder change) to build the local vector store that the
Policy Advisor API relies on.

Usage:
    cd policy-chatbot
    python seed_vector_db.py

What it does:
    1. Validates that the PDF knowledge base exists and is non-empty.
    2. Wipes any existing chroma_db/ directory so the build is always clean.
    3. Loads and chunks all PDFs using a 500-token window with 50-token overlap.
    4. Embeds every chunk with the local sentence-transformers model
       (sentence-transformers/all-MiniLM-L6-v2, ~90 MB, downloaded automatically
       on first run).
    5. Persists the resulting vector store to ./chroma_db.

After a successful run you can start the API server:
    python app.py
"""

import os
import sys
import glob
import shutil

# ── Dependency check ──────────────────────────────────────────────────────────
try:
    from langchain_community.document_loaders import PyPDFLoader
    from langchain.text_splitter import RecursiveCharacterTextSplitter
    from langchain_huggingface import HuggingFaceEmbeddings
    from langchain_community.vectorstores import Chroma
except ImportError as e:
    sys.exit(
        f"\n[ERROR] Missing dependency: {e}\n"
        "Run:  pip install -r requirements.txt\n"
    )

# ── Configuration ─────────────────────────────────────────────────────────────
BASE_DIR       = os.path.dirname(os.path.abspath(__file__))
KNOWLEDGE_DIR  = os.path.join(BASE_DIR, "..", "knowledge")   # ../knowledge/
CHROMA_DIR     = os.path.join(BASE_DIR, "chroma_db")
EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"
CHUNK_SIZE     = 500
CHUNK_OVERLAP  = 50


def validate_knowledge_dir() -> list[str]:
    """Return a list of PDF paths, or exit with a helpful message."""
    abs_dir = os.path.abspath(KNOWLEDGE_DIR)
    if not os.path.isdir(abs_dir):
        sys.exit(
            f"\n[ERROR] Knowledge directory not found:\n  {abs_dir}\n\n"
            "Place your PDF policy documents in the 'knowledge/' folder at the\n"
            "project root (alongside this policy-chatbot/ directory) and re-run.\n"
        )

    pdfs = glob.glob(os.path.join(abs_dir, "*.pdf"))
    if not pdfs:
        sys.exit(
            f"\n[ERROR] No PDF files found in:\n  {abs_dir}\n\n"
            "Add at least one PDF document and re-run this script.\n"
        )

    return pdfs


def wipe_chroma():
    """Delete any existing chroma_db/ so we always start clean."""
    if os.path.exists(CHROMA_DIR):
        shutil.rmtree(CHROMA_DIR)
        print(f"      Wiped existing chroma_db at {CHROMA_DIR}")


def load_and_chunk(pdf_paths: list[str]):
    all_docs = []
    for path in sorted(pdf_paths):
        print(f"      → {os.path.basename(path)}")
        loader = PyPDFLoader(path)
        all_docs.extend(loader.load())

    print(f"      Loaded {len(all_docs)} pages from {len(pdf_paths)} file(s).")

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
    )
    chunks = splitter.split_documents(all_docs)
    print(f"      Created {len(chunks)} chunks "
          f"(size={CHUNK_SIZE}, overlap={CHUNK_OVERLAP}).")
    return chunks


def embed_and_persist(chunks):
    print(f"\n[3/4] Loading embedding model: {EMBEDDING_MODEL}")
    print("      (First run downloads ~90 MB — please wait...)")
    embeddings = HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL)

    print(f"\n[4/4] Embedding {len(chunks)} chunks and writing to ./chroma_db ...")
    Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        persist_directory=CHROMA_DIR,
    )


def main():
    print("=" * 60)
    print(" Logistify — Policy Advisor  |  Vector DB Seed Script")
    print("=" * 60)

    print("\n[1/4] Validating knowledge base ...")
    pdf_paths = validate_knowledge_dir()
    print(f"      Found {len(pdf_paths)} PDF(s) in {os.path.abspath(KNOWLEDGE_DIR)}")

    print("\n[2/4] Loading and chunking PDFs ...")
    wipe_chroma()
    chunks = load_and_chunk(pdf_paths)

    embed_and_persist(chunks)

    print("\n" + "=" * 60)
    print(f" Done!  {len(chunks)} chunks stored in ./chroma_db")
    print(" Next step:  python app.py")
    print("=" * 60 + "\n")


if __name__ == "__main__":
    main()
