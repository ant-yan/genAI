"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plane, Truck, Ship, Clock, Trash2, Search, X, AlertTriangle } from "lucide-react";
import type { QuoteSummary } from "@/lib/types";
import Navbar from "@/components/Navbar";

const PAGE_SIZE = 20;

export default function HistoryPage() {
  const router = useRouter();
  const [quotes, setQuotes] = useState<QuoteSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchQuotes(0);
  }, []);

  async function fetchQuotes(newOffset: number) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/quotes?limit=${PAGE_SIZE}&offset=${newOffset}`);
      if (!res.ok) throw new Error("Failed to load quotes.");
      const data: QuoteSummary[] = await res.json();
      if (newOffset === 0) {
        setQuotes(data);
      } else {
        setQuotes((prev) => [...prev, ...data]);
      }
      setHasMore(data.length === PAGE_SIZE);
      setOffset(newOffset);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load quotes.");
    } finally {
      setLoading(false);
    }
  }

  function loadMore() {
    fetchQuotes(offset + PAGE_SIZE);
  }

  async function confirmDelete() {
    if (!confirmDeleteId) return;
    setDeletingId(confirmDeleteId);
    setConfirmDeleteId(null);
    try {
      const res = await fetch(`/api/quote/${confirmDeleteId}`, { method: "DELETE" });
      if (res.ok) {
        setQuotes((prev) => prev.filter((q) => q.id !== confirmDeleteId));
      } else {
        setError("Failed to delete quote.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete quote.");
    } finally {
      setDeletingId(null);
    }
  }

  const filteredQuotes = useMemo(() => {
    if (!searchTerm.trim()) return quotes;
    const term = searchTerm.toLowerCase();
    return quotes.filter(
      (q) =>
        q.item_name.toLowerCase().includes(term) ||
        q.origin.toLowerCase().includes(term) ||
        q.destination.toLowerCase().includes(term) ||
        q.query.toLowerCase().includes(term),
    );
  }, [quotes, searchTerm]);

  return (
    <div className="page-enter min-h-screen">
      <Navbar />

      {/* Content */}
      <main className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16">
        <div className="mb-2">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="flex items-center gap-2 text-[14px] font-medium text-[--color-gray-500] transition-colors duration-200 hover:text-[--color-navy]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.2} />
            Back to Search
          </button>
        </div>

        <div className="mb-8">
          <h1 className="text-[24px] font-bold tracking-[-0.03em] text-[--color-navy] sm:text-[30px]">
            Quote History
          </h1>
          <p className="mt-1 text-[14px] text-[--color-gray-500]">
            Browse your past shipping quotes
          </p>
        </div>

        {/* Search Bar */}
        {quotes.length > 0 && (
          <div className="glass-card mb-6 flex items-center gap-3 px-5 py-3">
            <Search className="h-4 w-4 shrink-0 text-[--color-gray-500]" strokeWidth={1.5} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by item, city, or query..."
              aria-label="Search quotes"
              className="flex-1 bg-transparent text-[14px] text-[--color-navy] placeholder-[#CBD5E1] outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="text-[--color-gray-500] transition-colors hover:text-[--color-navy]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            )}
          </div>
        )}

        {error && (
          <div className="glass-card mb-6 flex items-center gap-4 p-4">
            <AlertTriangle className="h-5 w-5 shrink-0 text-[#EF4444]" strokeWidth={1.5} />
            <p className="flex-1 text-[13px] text-[--color-gray-500]">{error}</p>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-[13px] font-semibold text-[#F97316] transition-colors hover:text-[#EA580C]"
            >
              Dismiss
            </button>
          </div>
        )}

        {!loading && quotes.length === 0 && !error && (
          <div className="glass-card flex flex-col items-center gap-4 py-16">
            <Clock className="h-10 w-10 text-[#CBD5E1]" strokeWidth={1.2} />
            <p className="text-[15px] font-medium text-[--color-gray-500]">No quotes yet</p>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="text-[14px] font-semibold text-[#F97316] transition-colors hover:text-[#EA580C]"
            >
              Create your first quote
            </button>
          </div>
        )}

        {quotes.length > 0 && filteredQuotes.length === 0 && (
          <div className="glass-card flex flex-col items-center gap-4 py-16">
            <Search className="h-10 w-10 text-[#CBD5E1]" strokeWidth={1.2} />
            <p className="text-[15px] font-medium text-[--color-gray-500]">
              No quotes match &ldquo;{searchTerm}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="text-[14px] font-semibold text-[#F97316] transition-colors hover:text-[#EA580C]"
            >
              Clear search
            </button>
          </div>
        )}

        {filteredQuotes.length > 0 && (
          <div className="flex flex-col gap-4">
            {filteredQuotes.map((q) => (
              <div
                key={q.id}
                onClick={() => router.push(`/dashboard/${q.id}`)}
                className="glass-card w-full cursor-pointer p-4 text-left transition-all duration-200 hover:scale-[1.01] hover:shadow-lg sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-[--color-navy] sm:text-[15px]">
                      {q.origin}{" "}
                      <span className="mx-1 text-[#CBD5E1]">&rarr;</span>{" "}
                      {q.destination}
                    </p>
                    <p className="mt-1 truncate text-[12px] text-[--color-gray-500] sm:text-[13px]">
                      {q.item_name} &mdash; &ldquo;{q.query}&rdquo;
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 sm:mt-1">
                      <div className="flex items-center gap-1.5">
                        <Plane className="h-3.5 w-3.5 text-[#F97316]" strokeWidth={1.2} />
                        <span className="text-[13px] font-bold text-[--color-navy] sm:text-[15px]">
                          ${q.air_price.toLocaleString()}
                        </span>
                      </div>
                      {q.van_price > 0 && (
                        <div className="flex items-center gap-1.5">
                          <Truck className="h-3.5 w-3.5 text-indigo-500" strokeWidth={1.2} />
                          <span className="text-[13px] font-bold text-[--color-navy] sm:text-[15px]">
                            ${q.van_price.toLocaleString()}
                          </span>
                        </div>
                      )}
                      {(q.sea_price ?? 0) > 0 && (
                        <div className="flex items-center gap-1.5">
                          <Ship className="h-3.5 w-3.5 text-cyan-600" strokeWidth={1.2} />
                          <span className="text-[13px] font-bold text-[--color-navy] sm:text-[15px]">
                            ${(q.sea_price ?? 0).toLocaleString()}
                          </span>
                        </div>
                      )}
                      <p className="text-[11px] text-[#CBD5E1]">
                        {new Date(q.created_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmDeleteId(q.id);
                    }}
                    disabled={deletingId === q.id}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[--color-gray-500] transition-all duration-200 hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                    title="Delete quote"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {hasMore && quotes.length > 0 && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={loadMore}
              disabled={loading}
              className="glass-card px-8 py-3 text-[14px] font-semibold text-[--color-gray-500] transition-all duration-200 hover:scale-[1.03] hover:text-[#F97316] disabled:opacity-50"
              style={{ borderRadius: "1rem" }}
            >
              {loading ? "Loading..." : "Load More"}
            </button>
          </div>
        )}

        {loading && quotes.length === 0 && (
          <div className="flex justify-center py-16">
            <div className="flex flex-col items-center gap-4">
              <div className="h-10 w-10 animate-spin rounded-full border-[2.5px] border-[#FED7AA] border-t-[--color-primary]" />
              <p className="text-[14px] text-[--color-gray-500]">Loading history...</p>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="py-8 text-center">
        <p className="text-[12px] text-[#CBD5E1]">
          &copy; 2026 Logistify. AI Logistics Platform | Yerevan, Armenia.
        </p>
      </footer>

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (() => {
        const q = quotes.find((q) => q.id === confirmDeleteId);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
            onClick={() => setConfirmDeleteId(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-dialog-title"
              className="glass-card mx-4 w-full max-w-md p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-col items-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50">
                  <AlertTriangle className="h-7 w-7 text-red-500" strokeWidth={1.5} />
                </div>
                <h3 id="delete-dialog-title" className="mt-5 text-[18px] font-bold text-[--color-navy]">
                  Delete Quote
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[--color-gray-500]">
                  Are you sure you want to delete this quote? This action cannot be undone.
                </p>
                {q && (
                  <div className="mt-4 w-full rounded-xl bg-[--color-navy]/[0.04] px-4 py-3">
                    <p className="text-[13px] font-semibold text-[--color-navy]">
                      {q.origin} &rarr; {q.destination}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[--color-gray-500]">{q.item_name}</p>
                  </div>
                )}
                <div className="mt-6 flex w-full gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="glass-card flex-1 py-3 text-[14px] font-semibold text-[--color-gray-500] transition-all duration-200 hover:scale-[1.02] hover:text-[--color-navy]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmDelete}
                    className="flex-1 rounded-3xl bg-red-500 py-3 text-[14px] font-semibold text-white transition-all duration-200 hover:scale-[1.02] hover:bg-red-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
