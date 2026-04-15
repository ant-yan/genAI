"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { X, Loader2, RotateCcw, Zap, ChevronDown } from "lucide-react";
import type { QuoteData } from "@/lib/types";
import { fetchHSPrediction, checkHSServiceHealth } from "@/services/hsService";
import type { HSPrediction } from "@/services/hsService";

function Field({
  label,
  value,
  onChange,
  type = "text",
  step,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  step?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-[12px] font-medium text-[--color-gray-500]">{label}</label>
      <input
        type={type}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-[--color-gray-500]/20 bg-[--color-white] px-3 py-2.5 text-[14px] font-medium text-[--color-navy] outline-none transition-colors focus:border-[--color-primary] focus:ring-1 focus:ring-[--color-primary]/30"
      />
    </div>
  );
}

export default function EditQuoteModal({
  d,
  onClose,
}: {
  d: QuoteData;
  onClose: () => void;
}) {
  const router = useRouter();
  const [origin, setOrigin] = useState(d.origin);
  const [destination, setDestination] = useState(d.destination);
  const [itemName, setItemName] = useState(d.item_name);
  const [quantity, setQuantity] = useState(String(d.quantity));
  const [weightKg, setWeightKg] = useState(String(d.weight_kg));
  const [volumeCbm, setVolumeCbm] = useState(String(d.volume_cbm));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // HS Code Matcher state
  const [hsCode, setHsCode] = useState("");
  const [isAutoDetectEnabled, setIsAutoDetectEnabled] = useState(false);
  const [hsResult, setHsResult] = useState<HSPrediction | null>(null);
  const [hsLoading, setHsLoading] = useState(false);
  const [mlOffline, setMlOffline] = useState(false);
  const [showAlternatives, setShowAlternatives] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Check ML service health on mount
  useEffect(() => {
    checkHSServiceHealth().then((online) => {
      if (!online) setMlOffline(true);
    });
  }, []);

  // Debounced auto-detect when item name changes
  useEffect(() => {
    if (!isAutoDetectEnabled || mlOffline || itemName.trim().length < 5) return;

    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      setHsLoading(true);
      setShowAlternatives(false);
      try {
        const result = await fetchHSPrediction(itemName.trim());
        setHsCode(result.prediction);
        setHsResult(result);
      } catch {
        // fail silently — ML service may be temporarily unavailable
      } finally {
        setHsLoading(false);
      }
    }, 500);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [itemName, isAutoDetectEnabled, mlOffline]);

  // Reset HS state when toggle is turned off
  function handleToggle() {
    if (isAutoDetectEnabled) {
      setIsAutoDetectEnabled(false);
      setHsResult(null);
      setShowAlternatives(false);
    } else {
      setIsAutoDetectEnabled(true);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const hsNote = hsCode ? `, HS code ${hsCode}` : "";
    const q = `Ship ${quantity} ${itemName} from ${origin} to ${destination}, ${weightKg}kg, ${volumeCbm}CBM${hsNote}`;

    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      const data = await res.json();
      router.push(`/dashboard/${data.id}`);
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  const isHighConfidence = hsResult && hsResult.confidence > 0.7;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <form
        onSubmit={handleSubmit}
        className="glass-card w-full max-w-md p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-[16px] font-bold text-[--color-navy]">Edit & Re-Quote</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[--color-gray-500] transition-colors hover:bg-black/5 hover:text-[--color-navy]"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="space-y-4">
          <Field label="Origin" value={origin} onChange={setOrigin} />
          <Field label="Destination" value={destination} onChange={setDestination} />
          <Field label="Item Name / Description" value={itemName} onChange={setItemName} />

          {/* ── HS Code field ───────────────────────────────────────────── */}
          <div>
            {/* Label row with toggle */}
            <div className="mb-1 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <label className="text-[12px] font-medium text-[--color-gray-500]">HS Code</label>
                {hsLoading && (
                  <Loader2 className="h-3 w-3 animate-spin text-[--color-primary]" />
                )}
              </div>

              {/* Auto-detect toggle */}
              <button
                type="button"
                onClick={handleToggle}
                disabled={mlOffline}
                title={mlOffline ? "ML Service Offline" : undefined}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  mlOffline
                    ? "cursor-not-allowed bg-slate-100 text-slate-400"
                    : isAutoDetectEnabled
                    ? "bg-[--color-primary] text-white shadow-sm"
                    : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                }`}
              >
                <Zap className="h-3 w-3" />
                {mlOffline ? "ML Offline" : isAutoDetectEnabled ? "Auto-Detect ON" : "Auto-Detect"}
              </button>
            </div>

            {/* HS Code input */}
            <input
              type="text"
              value={hsCode}
              onChange={(e) => {
                setHsCode(e.target.value);
                setHsResult(null); // clear AI result on manual edit
              }}
              placeholder="e.g. 854370"
              className={`w-full rounded-xl border px-3 py-2.5 text-[14px] font-medium text-[--color-navy] outline-none transition-colors focus:ring-1 ${
                hsResult
                  ? isHighConfidence
                    ? "border-emerald-300 bg-emerald-50/30 focus:border-emerald-400 focus:ring-emerald-200"
                    : "border-amber-300 bg-amber-50/30 focus:border-amber-400 focus:ring-amber-200"
                  : "border-[--color-gray-500]/20 bg-[--color-white] focus:border-[--color-primary] focus:ring-[--color-primary]/30"
              }`}
            />

            {/* Alternatives dropdown */}
            {hsResult?.low_confidence && hsResult.alternatives.length > 0 && (
              <div className="mt-1.5">
                <button
                  type="button"
                  onClick={() => setShowAlternatives((v) => !v)}
                  className="flex items-center gap-1 text-[11px] font-medium text-amber-600 hover:text-amber-700"
                >
                  Not quite right? Try these
                  <ChevronDown className={`h-3 w-3 transition-transform ${showAlternatives ? "rotate-180" : ""}`} />
                </button>

                {showAlternatives && (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {hsResult.alternatives.map((alt) => (
                      <button
                        key={alt.hs_code}
                        type="button"
                        onClick={() => {
                          setHsCode(alt.hs_code);
                          setShowAlternatives(false);
                        }}
                        className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-[--color-primary] hover:text-white"
                      >
                        {alt.hs_code} <span className="font-normal opacity-70">({alt.percent})</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>
          {/* ── end HS Code field ────────────────────────────────────────── */}

          <div className="grid grid-cols-3 gap-3">
            <Field label="Quantity" value={quantity} onChange={setQuantity} type="number" step="1" />
            <Field label="Weight (kg)" value={weightKg} onChange={setWeightKg} type="number" step="0.1" />
            <Field label="Volume (CBM)" value={volumeCbm} onChange={setVolumeCbm} type="number" step="0.001" />
          </div>
          <p className="text-[11px] italic text-[--color-gray-500]">
            Tip: Use actual measured weight. Carriers will re-weigh at pickup — discrepancies cause billing adjustments.
          </p>
        </div>

        {error && (
          <p className="mt-4 text-[13px] font-medium text-[#EF4444]">{error}</p>
        )}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex-1 rounded-xl border border-[--color-gray-500]/20 px-4 py-2.5 text-[14px] font-medium text-[--color-gray-500] transition-colors hover:bg-black/5 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="abstract-art-bg flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[14px] font-semibold text-white transition-all hover:brightness-110 disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Quoting...
              </>
            ) : (
              <>
                <RotateCcw className="h-4 w-4" strokeWidth={2} />
                Re-Quote
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
