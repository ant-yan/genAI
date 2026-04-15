"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="glass-card mx-auto flex w-full max-w-md flex-col items-center gap-6 p-10 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[rgba(239,68,68,0.08)]">
          <AlertTriangle className="h-7 w-7 text-[#EF4444]" />
        </div>
        <div>
          <h2 className="text-[18px] font-semibold text-[--color-navy]">
            Something went wrong
          </h2>
          <p className="mt-2 text-[14px] text-[--color-gray-500]">
            {error.message || "An unexpected error occurred."}
          </p>
        </div>
        <div className="flex gap-4">
          <button
            type="button"
            onClick={reset}
            className="abstract-art-bg rounded-2xl px-6 py-2.5 text-[14px] font-semibold text-white shadow-[0_4px_20px_rgba(249,115,22,0.35)] transition-all hover:brightness-110"
          >
            Try again
          </button>
          <Link
            href="/"
            className="flex items-center rounded-2xl border border-[--color-gray-500]/20 px-6 py-2.5 text-[14px] font-semibold text-[--color-navy] transition-colors hover:bg-[--color-gray-500]/5"
          >
            Back to Search
          </Link>
        </div>
      </div>
    </div>
  );
}
