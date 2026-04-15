"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { ArrowLeft, Package, Sparkles, Plane, Truck, Ship, Pencil, Clock } from "lucide-react";
import type { QuoteData } from "@/lib/types";
import CargoProfile from "./components/CargoProfile";
import RouteIntelligence from "./components/RouteIntelligence";
import BrokerList from "./components/BrokerList";
import PricingCard from "./components/PricingCard";
import PricingCardExpanded from "./components/PricingCardExpanded";
import DeliveryTimeline from "./components/DeliveryTimeline";
import ExportActions from "./components/ExportActions";
import Toast from "@/components/Toast";
import EditQuoteModal from "./components/EditQuoteModal";
import CostWarnings from "./components/CostWarnings";
import { getSeasonalMultiplier } from "@/app/api/quote/_lib/pricing";

const RouteMap = dynamic<{ origin: [number, number]; destination: [number, number] }>(
  () => import("./RouteMap"),
  { ssr: false },
);

export default function DashboardView({ d, id }: { d: QuoteData; id?: string }) {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  const seaFeasible = d.sea_feasible ?? false;
  const modeCount = 1 + (d.van_feasible ? 1 : 0) + (seaFeasible ? 1 : 0);
  const recLabel = d.recommendation.mode === "air" ? "Air Freight" : d.recommendation.mode === "sea" ? "Sea Freight" : "Ground Freight";

  const peakSeasonLabel = getSeasonalMultiplier(d.origin).label;

  return (
    <div className="page-enter min-h-screen">
      {/* Top Nav */}
      <nav className="no-print mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="flex items-center gap-2 text-[14px] font-medium text-[--color-gray-500] transition-colors duration-200 hover:text-[--color-navy]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.2} />
            <span className="hidden sm:inline">Back to Search</span>
            <span className="sm:hidden">Back</span>
          </button>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => router.push("/history")}
              className="no-print mr-1 text-[13px] font-medium text-[--color-gray-500] transition-colors duration-200 hover:text-[--color-navy] sm:mr-2"
            >
              History
            </button>
            <ExportActions d={d} id={id} onToast={showToast} />
            <div className="hidden items-center gap-3 sm:flex">
              <div className="abstract-art-bg flex h-8 w-8 items-center justify-center rounded-xl">
                <Package className="h-4 w-4 text-white" strokeWidth={1.2} />
              </div>
              <span className="text-[16px] font-semibold text-[--color-navy]">Quote Overview</span>
            </div>
          </div>
        </div>
      </nav>

      {/* Dashboard Content */}
      <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16">
        {/* Route Title */}
        <div className="mb-6 sm:mb-8">
          <p className="text-[12px] font-semibold tracking-[0.1em] text-[--color-gray-500] uppercase">Route</p>
          <div className="mt-1.5 flex items-center gap-3">
            <h1 className="text-[22px] font-bold tracking-[-0.03em] text-[--color-navy] sm:text-[30px]">
              {d.origin} <span className="mx-1 text-[#CBD5E1]">&rarr;</span> {d.destination}
            </h1>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="no-print flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[--color-gray-500] transition-colors hover:bg-black/5 hover:text-[--color-primary]"
              title="Edit & Re-quote"
            >
              <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="hidden sm:inline">Edit</span>
            </button>
          </div>
          {d.quote_valid_until && (() => {
            const daysLeft = Math.ceil((new Date(d.quote_valid_until).getTime() - Date.now()) / 86400000);
            const color = daysLeft <= 0 ? "text-[#EF4444]" : daysLeft <= 3 ? "text-[#F59E0B]" : "text-[--color-gray-500]";
            const label = daysLeft <= 0 ? "Quote expired" : `Quote valid until ${new Date(d.quote_valid_until).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
            return (
              <div className={`mt-1.5 flex items-center gap-1.5 text-[12px] font-medium ${color}`}>
                <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{label}</span>
              </div>
            );
          })()}
        </div>

        {/* AI Recommendation */}
        <div className="animate-slide-up glass-card mb-6 p-5 sm:p-7" style={{ animationDelay: "0ms" }}>
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="gradient-mesh-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-[0_4px_16px_rgba(249,115,22,0.15)] sm:h-12 sm:w-12">
              <Sparkles className="h-5 w-5 text-[#F97316]" strokeWidth={1.2} />
            </div>
            <div>
              <p className="text-[12px] font-semibold tracking-[0.06em] text-[--color-gray-500] uppercase sm:text-[13px]">
                AI Recommendation
              </p>
              <p className="mt-1.5 text-[16px] font-bold tracking-[-0.02em] text-[--color-navy] sm:text-[20px]">
                {modeCount > 1 ? (
                  <>We recommend <span style={{ color: "#F97316" }}>{recLabel}</span></>
                ) : (
                  <><span style={{ color: "#F97316" }}>Air Freight</span> &mdash; Your Only Viable Mode</>
                )}
              </p>
              <p className="mt-1 text-[14px] text-[--color-gray-500]">
                {modeCount > 1 && d.recommendation.savings > 0 ? (
                  <>
                    Save <span className="font-semibold text-[--color-navy]">${d.recommendation.savings.toLocaleString()}</span>{" "}
                    ({d.recommendation.savings_pct}%) &mdash;{" "}
                  </>
                ) : null}
                {d.recommendation.reason}
              </p>
            </div>
          </div>
        </div>

        {/* Peak Season Banner */}
        {peakSeasonLabel && (
          <div className="animate-slide-up mb-6 flex items-center gap-2.5 rounded-2xl border border-[#F59E0B]/20 bg-[#F59E0B]/5 px-5 py-3" style={{ animationDelay: "50ms" }}>
            <span className="text-[14px]">&#9888;&#65039;</span>
            <span className="text-[12px] font-medium text-[#92400E]">{peakSeasonLabel}</span>
          </div>
        )}

        {/* 3-Column Info Row */}
        <div className="mb-6 grid gap-6 lg:grid-cols-3">
          <div className="animate-slide-up" style={{ animationDelay: "100ms" }}><CargoProfile d={d} /></div>
          <div className="animate-slide-up" style={{ animationDelay: "150ms" }}><RouteIntelligence d={d} /></div>
          <div className="animate-slide-up" style={{ animationDelay: "200ms" }}><BrokerList d={d} /></div>
        </div>

        {/* Map + Pricing Row */}
        {modeCount === 3 ? (
          <>
            <div className="animate-slide-up mb-6" style={{ animationDelay: "250ms" }}>
              <div
                className="glass-card overflow-hidden min-h-[220px] sm:min-h-[300px]"
                aria-label="Route map"
                style={{ boxShadow: "0 8px 30px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04), 0 0 1px rgba(0,0,0,0.06)" }}
              >
                <RouteMap origin={d.origin_coords} destination={d.destination_coords} />
              </div>
            </div>
            <div className="animate-slide-up mb-6 grid gap-6 lg:grid-cols-3" style={{ animationDelay: "300ms" }}>
              <PricingCard
                icon={<Plane className="h-5 w-5 text-[--color-navy]" strokeWidth={1.2} />}
                label="Air Freight"
                price={d.air_price}
                daysMin={d.air_days_min}
                daysMax={d.air_days_max}
                meshClass="gradient-mesh-1"
                sourceUrl={d.market_source_url}
                sourceName={d.market_source_name}
                isRecommended={d.recommendation.mode === "air"}
                recommendedLabel="Speed & Security"
              />
              <PricingCard
                icon={<Truck className="h-5 w-5 text-[--color-navy]" strokeWidth={1.2} />}
                label="Ground Freight"
                price={d.van_price}
                daysMin={d.van_days_min}
                daysMax={d.van_days_max}
                meshClass="gradient-mesh-2"
                sourceUrl={d.market_source_url}
                sourceName={d.market_source_name}
                ecoPct={d.co2_saved_pct}
                isRecommended={d.recommendation.mode === "van"}
                recommendedLabel="Best Value"
              />
              <PricingCard
                icon={<Ship className="h-5 w-5 text-[--color-navy]" strokeWidth={1.2} />}
                label="Sea Freight"
                price={d.sea_price ?? 0}
                daysMin={d.sea_days_min ?? 0}
                daysMax={d.sea_days_max ?? 0}
                meshClass="gradient-mesh-3"
                sourceUrl={d.market_source_url}
                sourceName={d.market_source_name}
                ecoPct={d.co2_saved_pct}
                isRecommended={d.recommendation.mode === "sea"}
                recommendedLabel="Lowest Cost"
              />
            </div>
          </>
        ) : modeCount === 2 ? (
          <div className="animate-slide-up mb-6 grid gap-6 lg:grid-cols-3" style={{ animationDelay: "250ms" }}>
            <div
              className="glass-card overflow-hidden min-h-[220px] sm:min-h-[300px] lg:col-span-2"
              aria-label="Route map"
              style={{ boxShadow: "0 8px 30px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04), 0 0 1px rgba(0,0,0,0.06)" }}
            >
              <RouteMap origin={d.origin_coords} destination={d.destination_coords} />
            </div>
            <div className="flex flex-col gap-6">
              <PricingCard
                icon={<Plane className="h-5 w-5 text-[--color-navy]" strokeWidth={1.2} />}
                label="Air Freight"
                price={d.air_price}
                daysMin={d.air_days_min}
                daysMax={d.air_days_max}
                meshClass="gradient-mesh-1"
                sourceUrl={d.market_source_url}
                sourceName={d.market_source_name}
                isRecommended={d.recommendation.mode === "air"}
                recommendedLabel="Speed & Security"
              />
              {d.van_feasible && (
                <PricingCard
                  icon={<Truck className="h-5 w-5 text-[--color-navy]" strokeWidth={1.2} />}
                  label="Ground Freight"
                  price={d.van_price}
                  daysMin={d.van_days_min}
                  daysMax={d.van_days_max}
                  meshClass="gradient-mesh-2"
                  sourceUrl={d.market_source_url}
                  sourceName={d.market_source_name}
                  ecoPct={d.co2_saved_pct}
                  isRecommended={d.recommendation.mode === "van"}
                  recommendedLabel="Best Value"
                />
              )}
              {seaFeasible && !d.van_feasible && (
                <PricingCard
                  icon={<Ship className="h-5 w-5 text-[--color-navy]" strokeWidth={1.2} />}
                  label="Sea Freight"
                  price={d.sea_price ?? 0}
                  daysMin={d.sea_days_min ?? 0}
                  daysMax={d.sea_days_max ?? 0}
                  meshClass="gradient-mesh-3"
                  sourceUrl={d.market_source_url}
                  sourceName={d.market_source_name}
                  ecoPct={d.co2_saved_pct}
                  isRecommended={d.recommendation.mode === "sea"}
                  recommendedLabel="Lowest Cost"
                />
              )}
            </div>
          </div>
        ) : (
          <div className="animate-slide-up mb-6 grid gap-6 lg:grid-cols-2" style={{ animationDelay: "250ms" }}>
            <div
              className="glass-card overflow-hidden min-h-[220px] sm:min-h-[300px]"
              aria-label="Route map"
              style={{ boxShadow: "0 8px 30px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04), 0 0 1px rgba(0,0,0,0.06)" }}
            >
              <RouteMap origin={d.origin_coords} destination={d.destination_coords} />
            </div>
            <PricingCardExpanded
              price={d.air_price}
              daysMin={d.air_days_min}
              daysMax={d.air_days_max}
              pricingLane={d.pricing_lane}
              hazardFlag={d.hazard_flag}
              highValue={d.high_value}
              insurancePct={d.air_breakdown.insurance_pct}
              sourceUrl={d.market_source_url}
              sourceName={d.market_source_name}
            />
          </div>
        )}

        {/* Cost Warnings */}
        <CostWarnings d={d} />

        {/* Price Estimate Disclaimer */}
        <p className="mb-4 text-[11px] italic text-[--color-gray-500]">
          Prices are estimates based on current market data. Final invoicing may differ due to actual weight verification at pickup, fuel surcharge adjustments, and customs processing fees.
        </p>

        <div className="animate-slide-up" style={{ animationDelay: "350ms" }}>
          <DeliveryTimeline d={d} />
        </div>
      </div>

      {/* Footer */}
      <footer className="no-print py-8 text-center">
        <p className="text-[12px] text-[#CBD5E1]">
          &copy; 2026 Logistify. AI Logistics Platform | Yerevan, Armenia.
        </p>
      </footer>

      {toast && <Toast message={toast} />}
      {editOpen && <EditQuoteModal d={d} onClose={() => setEditOpen(false)} />}
    </div>
  );
}
