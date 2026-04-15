"use client";

import { ExternalLink, Leaf, Shield } from "lucide-react";
import { useCountUp } from "@/hooks/useCountUp";

export default function PricingCard({
  icon,
  label,
  price,
  daysMin,
  daysMax,
  meshClass,
  sourceUrl,
  sourceName,
  ecoPct,
  isRecommended,
  recommendedLabel,
}: {
  icon: React.ReactNode;
  label: string;
  price: number;
  daysMin: number;
  daysMax: number;
  meshClass: string;
  sourceUrl?: string;
  sourceName?: string;
  ecoPct?: number;
  isRecommended?: boolean;
  recommendedLabel?: string;
}) {
  const displayPrice = useCountUp(price, 1200);
  return (
    <div className={`${meshClass} rounded-3xl p-5 sm:p-7`} style={{ boxShadow: "var(--shadow-card)", transition: "transform 0.2s ease, box-shadow 0.3s ease" }} onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "var(--shadow-card-hover)"; e.currentTarget.style.transform = "translateY(-2px)"; }} onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "var(--shadow-card)"; e.currentTarget.style.transform = "translateY(0)"; }}>
      {(ecoPct || isRecommended) && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {isRecommended && (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-600">
              <Shield className="h-3 w-3" strokeWidth={1.5} />
              {recommendedLabel || "Recommended"}
            </span>
          )}
          {ecoPct != null && ecoPct > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
              <Leaf className="h-3 w-3" strokeWidth={1.5} />
              Eco-Friendly: -{ecoPct}% CO2
            </span>
          )}
        </div>
      )}

      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#E2D3FE]/20 to-[#FFC2E2]/20">
          {icon}
        </div>
        <span className="text-[14px] font-semibold text-[--color-gray-500]">{label}</span>
      </div>
      <p className="text-[28px] font-bold tracking-[-0.03em] text-[--color-navy] sm:text-[36px]">
        ${displayPrice.toLocaleString()}
      </p>
      <p className="mt-1 text-[13px] font-medium text-[--color-gray-500]">
        {daysMin} &ndash; {daysMax} days estimated transit
      </p>
      {sourceUrl && (
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-[--color-gray-500] transition-colors duration-200 hover:text-[#F97316]"
          title={sourceName ? `Pricing based on latest spot rates found on ${sourceName}` : "Live market data source"}
        >
          <ExternalLink className="h-3 w-3" strokeWidth={1.2} />
          <span>Source: Live Market Data</span>
        </a>
      )}
    </div>
  );
}
