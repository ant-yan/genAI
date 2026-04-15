"""
Ingestion Pipeline — run once to embed PDFs into ChromaDB.

Usage:
    python ingest.py

What it does:
    1. Loads all PDFs from ../logistify/Knowledge/
    2. Splits them into 500-token chunks with 50-token overlap
    3. Embeds each chunk using sentence-transformers/all-MiniLM-L6-v2 (local, free)
    4. Persists the vector store to ./chroma_db

Re-run this script any time the PDFs change.
"""

import os
import glob
from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma

KNOWLEDGE_DIR = os.path.join(os.path.dirname(__file__), "../knowledge")
CHROMA_DIR = os.path.join(os.path.dirname(__file__), "chroma_db")
EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"
CHUNK_SIZE = 500
CHUNK_OVERLAP = 50


def load_pdfs(directory: str) -> list:
    pdf_paths = glob.glob(os.path.join(directory, "*.pdf"))
    if not pdf_paths:
        raise FileNotFoundError(f"No PDF files found in: {directory}")

    all_docs = []
    for path in pdf_paths:
        print(f"  Loading: {os.path.basename(path)}")
        loader = PyPDFLoader(path)
        docs = loader.load()
        all_docs.extend(docs)

    return all_docs


def main():
    print(f"[1/4] Loading PDFs from: {os.path.abspath(KNOWLEDGE_DIR)}")
    docs = load_pdfs(KNOWLEDGE_DIR)
    print(f"      Loaded {len(docs)} pages from {len(set(d.metadata.get('source', '') for d in docs))} files.")

    print(f"[2/4] Splitting into chunks (size={CHUNK_SIZE}, overlap={CHUNK_OVERLAP})...")
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
    )
    chunks = splitter.split_documents(docs)
    print(f"      Created {len(chunks)} chunks.")

    print(f"[3/4] Loading embedding model: {EMBEDDING_MODEL}")
    print("      (First run will download ~90MB — this may take a minute.)")
    embeddings = HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL)

    print(f"[4/4] Embedding and persisting to: {os.path.abspath(CHROMA_DIR)}")
    vectorstore = Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        persist_directory=CHROMA_DIR,
    )

    print(f"\nDone! Ingested {len(chunks)} chunks into ChromaDB at ./chroma_db")
    print("You can now start the Flask server with: python app.py")


if __name__ == "__main__":
    main()
