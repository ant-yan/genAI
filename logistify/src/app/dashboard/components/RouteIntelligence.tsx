import { Package, AlertTriangle, Plane, Truck, Ship, Sparkles } from "lucide-react";
import type { QuoteData } from "@/lib/types";

export default function RouteIntelligence({ d }: { d: QuoteData }) {
  const seaFeasible = d.sea_feasible ?? false;
  const modes = ["Air", d.van_feasible && "Ground", seaFeasible && "Sea"].filter(Boolean).join(" + ");
  const modeCount = 1 + (d.van_feasible ? 1 : 0) + (seaFeasible ? 1 : 0);

  return (
    <div className="glass-card p-5 transition-shadow duration-300 sm:p-8">
      <h2 className="mb-6 text-[12px] font-semibold tracking-[0.1em] text-[--color-gray-500] uppercase">
        Route Intelligence
      </h2>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] px-4 py-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-100 to-amber-50">
            <Package className="h-4 w-4 text-[#F97316]" strokeWidth={1.2} />
          </div>
          <div>
            <p className="text-[11px] font-medium text-[--color-gray-500]">Pricing Lane</p>
            <p className="text-[14px] font-semibold text-[--color-navy]">
              {d.pricing_lane === "parcel" ? "Express Parcel" : "Industrial Freight"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] px-4 py-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-indigo-50">
            {modeCount >= 3 ? (
              <Ship className="h-4 w-4 text-indigo-500" strokeWidth={1.2} />
            ) : d.van_feasible || seaFeasible ? (
              <Truck className="h-4 w-4 text-indigo-500" strokeWidth={1.2} />
            ) : (
              <Plane className="h-4 w-4 text-indigo-500" strokeWidth={1.2} />
            )}
          </div>
          <div>
            <p className="text-[11px] font-medium text-[--color-gray-500]">Available Modes</p>
            <p className="text-[14px] font-semibold text-[--color-navy]">
              {modeCount === 1 ? "Air Only" : modes}
            </p>
          </div>
        </div>

        {d.hazard_flag && (
          <div className="flex items-center gap-3 rounded-2xl bg-amber-50/80 px-4 py-3.5 ring-1 ring-amber-100/60">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-orange-100">
              <AlertTriangle className="h-4 w-4 text-amber-500" strokeWidth={1.2} />
            </div>
            <div>
              <p className="text-[11px] font-medium text-amber-600">Hazardous Cargo</p>
              <p className="text-[12px] leading-snug font-semibold text-amber-700">{d.hazard_reason}</p>
            </div>
          </div>
        )}

        {d.high_value && (
          <div className="flex items-center gap-3 rounded-2xl bg-violet-50/80 px-4 py-3.5 ring-1 ring-violet-100/60">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-purple-50">
              <Sparkles className="h-4 w-4 text-violet-500" strokeWidth={1.2} />
            </div>
            <div>
              <p className="text-[11px] font-medium text-violet-600">High-Value Shipment</p>
              <p className="text-[12px] leading-snug font-semibold text-violet-700">Security surcharge applied (5%)</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
