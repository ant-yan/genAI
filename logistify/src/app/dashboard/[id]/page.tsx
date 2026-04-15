"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import type { QuoteData } from "@/lib/types";
import DashboardView from "../DashboardView";

type ErrorType = "not-found" | "server-error" | null;

export default function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [d, setD] = useState<QuoteData | null>(null);
  const [errorType, setErrorType] = useState<ErrorType>(null);

  function fetchQuote() {
    setErrorType(null);
    setD(null);
    fetch(`/api/quote/${id}`)
      .then((res) => {
        if (!res.ok) {
          setErrorType(res.status === 404 || res.status === 400 ? "not-found" : "server-error");
          throw new Error();
        }
        return res.json();
      })
      .then((data) => setD(data))
      .catch(() => {
        setErrorType((prev) => prev ?? "server-error");
      });
  }

  useEffect(() => {
    fetchQuote();
  }, [id]);

  if (errorType === "not-found") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p className="text-[16px] font-semibold text-[--color-navy]">Quote not found</p>
        <p className="text-[13px] text-[--color-gray-500]">This quote may have been deleted or the link is invalid.</p>
        <button
          type="button"
          onClick={() => router.push("/")}
          className="text-[14px] font-medium text-[#F97316] transition-colors hover:text-[#EA580C]"
        >
          Create a new quote
        </button>
      </div>
    );
  }

  if (errorType === "server-error") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p className="text-[16px] font-semibold text-[--color-navy]">Failed to load quote</p>
        <p className="text-[13px] text-[--color-gray-500]">Something went wrong on our end. Please try again.</p>
        <button
          type="button"
          onClick={fetchQuote}
          className="text-[14px] font-medium text-[#F97316] transition-colors hover:text-[#EA580C]"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!d) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-[2.5px] border-[#FED7AA] border-t-[--color-primary]" />
          <p className="text-[14px] text-[--color-gray-500]">Loading quote data...</p>
        </div>
      </div>
    );
  }

  return <DashboardView d={d} id={id} />;
}
