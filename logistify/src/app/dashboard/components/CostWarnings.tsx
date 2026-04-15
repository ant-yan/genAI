"use client";

import { useState } from "react";
import { ChevronDown, AlertTriangle } from "lucide-react";
import type { QuoteData } from "@/lib/types";

interface Warning {
  text: string;
}

function getWarnings(d: QuoteData): Warning[] {
  const warnings: Warning[] = [];

  // Always show
  warnings.push({ text: "Customs examination fees may apply if cargo is selected for inspection." });

  // Sea freight warnings
  if (d.sea_feasible && d.sea_price > 0) {
    warnings.push({ text: "Port demurrage: $80\u2013150/day per container if cargo exceeds free storage time (typically 3\u20135 days)." });
    warnings.push({ text: "Terminal Handling Charges (THC) at origin and destination ports may add $150\u2013$400." });
  }

  // International route (different countries)
  const originCountry = d.origin.split(",").pop()?.trim().toLowerCase() ?? "";
  const destCountry = d.destination.split(",").pop()?.trim().toLowerCase() ?? "";
  const isInternational = originCountry !== destCountry;

  if (isInternational) {
    warnings.push({ text: "Import duties & VAT are not included in this quote and vary by commodity type and destination country." });
    warnings.push({ text: "Customs brokerage fees ($50\u2013$250) may apply at the destination." });
    if (d.estimated_duty_pct > 0) {
      warnings.push({ text: `Estimated import duty: ~${d.estimated_duty_pct}% of declared cargo value.` });
    }
  }

  // Heavy freight
  if (d.weight_kg > 500) {
    warnings.push({ text: "Residential delivery surcharge (+$50\u2013$150) applies if delivering to a non-commercial address." });
    warnings.push({ text: "Liftgate service (+$75\u2013$200) may be required if no loading dock is available." });
  }

  // Hazmat
  if (d.hazard_flag) {
    warnings.push({ text: "DG documentation fees ($25\u2013$75) are separate from the hazmat handling surcharge." });
  }

  // Fragile items — insurance packaging warning (Phase 5B)
  if (d.image_analysis) {
    const desc = d.image_analysis.cargo_description.toLowerCase();
    const fragile = ["glass", "ceramic", "porcelain", "artwork", "art", "mirror", "crystal", "marble"];
    if (fragile.some((f) => desc.includes(f))) {
      warnings.push({ text: "Insurance claims may be denied if packaging is deemed inadequate for the shipping mode. Ensure items are professionally packed." });
    }
  }

  return warnings;
}

export default function CostWarnings({ d }: { d: QuoteData }) {
  const [open, setOpen] = useState(false);
  const warnings = getWarnings(d);

  if (warnings.length === 0) return null;

  return (
    <div className="animate-slide-up glass-card mb-6" style={{ animationDelay: "320ms" }}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-5 py-4 text-left sm:px-7"
      >
        <div className="flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 text-[#F59E0B]" strokeWidth={1.5} />
          <span className="text-[13px] font-semibold text-[--color-navy]">
            Additional Costs You Should Know
          </span>
          <span className="rounded-full bg-[#F59E0B]/10 px-2 py-0.5 text-[11px] font-semibold text-[#F59E0B]">
            {warnings.length}
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-[--color-gray-500] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          strokeWidth={1.5}
        />
      </button>
      {open && (
        <div className="border-t border-[--color-navy]/[0.06] px-5 pb-5 pt-4 sm:px-7">
          <ul className="flex flex-col gap-2.5">
            {warnings.map((w) => (
              <li key={w.text} className="flex items-start gap-2.5">
                <span className="mt-1 flex h-1.5 w-1.5 shrink-0 rounded-full bg-[#F59E0B]" />
                <span className="text-[12px] leading-relaxed text-[--color-gray-500]">{w.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
