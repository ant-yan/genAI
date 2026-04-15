"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";

export default function Toast({ message }: { message: string }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setExiting(true), 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className="no-print fixed bottom-6 left-1/2 z-50 flex items-center gap-2.5 rounded-2xl border-l-[3px] border-[--color-primary] bg-[--color-white] px-4 py-3 text-[13px] font-medium text-[--color-navy]"
      style={{
        boxShadow: "0 8px 30px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)",
        animation: exiting
          ? "toastOut 0.25s ease-in forwards"
          : "toastIn 0.3s ease-out forwards",
      }}
    >
      <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15">
        <Check className="h-3 w-3 text-emerald-600" strokeWidth={2.5} />
      </div>
      {message}
    </div>
  );
}
