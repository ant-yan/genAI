"use client";

import { Plane, ExternalLink } from "lucide-react";
import { useCountUp } from "@/hooks/useCountUp";

export default function PricingCardExpanded({
  price,
  daysMin,
  daysMax,
  pricingLane,
  hazardFlag,
  highValue,
  insurancePct,
  sourceUrl,
  sourceName,
}: {
  price: number;
  daysMin: number;
  daysMax: number;
  pricingLane: "parcel" | "freight";
  hazardFlag: boolean;
  highValue: boolean;
  insurancePct?: number;
  sourceUrl?: string;
  sourceName?: string;
}) {
  const displayPrice = useCountUp(price, 1200);
  const features = [
    { label: "Door-to-door courier delivery", active: pricingLane === "parcel" },
    { label: "Airport-to-airport freight", active: pricingLane === "freight" },
    { label: "Real-time shipment tracking", active: true },
    { label: "Customs clearance included", active: true },
    { label: "DG-certified handling", active: hazardFlag },
    { label: "High-value security escort", active: highValue },
    { label: `Basic cargo insurance (${insurancePct ?? 6}% of freight value)`, active: true },
  ].filter((f) => f.active);

  return (
    <div
      className="gradient-mesh-1 flex h-full flex-col justify-between rounded-3xl p-5 sm:p-8"
      style={{ boxShadow: "var(--shadow-card)", transition: "transform 0.2s ease, box-shadow 0.3s ease" }}
      onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "var(--shadow-card-hover)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "var(--shadow-card)"; e.currentTarget.style.transform = "translateY(0)"; }}
    >
      <div>
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#E2D3FE]/20 to-[#FFC2E2]/20">
            <Plane className="h-5 w-5 text-[--color-navy]" strokeWidth={1.2} />
          </div>
          <div>
            <span className="text-[14px] font-semibold text-[--color-gray-500]">Air Freight</span>
            <span className="ml-2 inline-block rounded-full bg-[#F97316]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#F97316]">
              {pricingLane === "parcel" ? "Express Parcel" : "Industrial"}
            </span>
          </div>
        </div>

        <p className="text-[30px] font-bold tracking-[-0.03em] text-[--color-navy] sm:text-[42px]">
          ${displayPrice.toLocaleString()}
        </p>
        <p className="mt-1 text-[14px] font-medium text-[--color-gray-500]">
          {daysMin} &ndash; {daysMax} days estimated transit
        </p>

        <div className="my-6 border-t border-[--color-navy]/[0.06]" />

        <p className="mb-3 text-[11px] font-semibold tracking-[0.08em] text-[--color-gray-500] uppercase">
          Included in your quote
        </p>
        <ul className="flex flex-col gap-2.5">
          {features.map((f) => (
            <li key={f.label} className="flex items-center gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F97316]/10">
                <svg className="h-3 w-3 text-[#F97316]" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.5 6l2.5 2.5 4.5-5" />
                </svg>
              </span>
              <span className="text-[13px] font-medium text-[--color-navy]">{f.label}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[10px] italic text-[--color-gray-500]">
          Insurance excludes: inherent vice, improper packaging, perishable spoilage.
        </p>
      </div>

      {sourceUrl && (
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-1.5 text-[11px] font-medium text-[--color-gray-500] transition-colors duration-200 hover:text-[#F97316]"
          title={sourceName ? `Pricing based on latest spot rates found on ${sourceName}` : "Live market data source"}
        >
          <ExternalLink className="h-3 w-3" strokeWidth={1.2} />
          <span>Source: Live Market Data</span>
        </a>
      )}
    </div>
  );
}
