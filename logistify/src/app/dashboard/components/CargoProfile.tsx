import { Package, Monitor, GlassWater, Eye, Scale, PackageOpen, type LucideIcon } from "lucide-react";
import type { QuoteData } from "@/lib/types";

function getCargoIcon(itemName: string): LucideIcon {
  const lower = itemName.toLowerCase();
  if (
    lower.includes("computer") || lower.includes("laptop") ||
    lower.includes("monitor") || lower.includes("electronic") ||
    lower.includes("server") || lower.includes("display")
  ) return Monitor;
  if (
    lower.includes("wine") || lower.includes("liquid") ||
    lower.includes("beverage") || lower.includes("oil") ||
    lower.includes("water") || lower.includes("juice") ||
    lower.includes("chemical")
  ) return GlassWater;
  return Package;
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[12px] font-medium text-[--color-gray-500]">{label}</p>
      <p className="mt-1 text-[15px] font-semibold text-[--color-navy]">{value}</p>
    </div>
  );
}

function ConfidenceBar({ label, value }: { label: string; value: number }) {
  const color =
    value >= 80 ? "#22C55E" :
    value >= 60 ? "#F97316" :
    "#EF4444";

  return (
    <div className="flex items-center gap-2">
      <span className="w-14 text-[11px] text-[--color-gray-500]">{label}</span>
      <div className="h-1.5 flex-1 rounded-full bg-[#E2E8F0]">
        <div
          className="h-1.5 rounded-full transition-all duration-500"
          style={{ width: `${value}%`, backgroundColor: color }}
        />
      </div>
      <span className="w-8 text-right text-[10px] font-semibold" style={{ color }}>
        {value}%
      </span>
    </div>
  );
}

export default function CargoProfile({ d }: { d: QuoteData }) {
  const CargoIcon = getCargoIcon(d.item_name);

  return (
    <div className="glass-card p-5 transition-shadow duration-300 sm:p-8">
      <div className="mb-6 flex items-center gap-3">
        {d.cargo_image_thumbnail ? (
          <div className="relative">
            <img
              src={d.cargo_image_thumbnail}
              alt="Cargo"
              className="h-10 w-10 rounded-xl object-cover"
            />
            <div className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[--color-primary] shadow-sm">
              <Eye className="h-2.5 w-2.5 text-white" />
            </div>
          </div>
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#E2D3FE]/20 to-[#FFC2E2]/20">
            <CargoIcon className="h-[18px] w-[18px] text-[--color-navy]" strokeWidth={1.2} />
          </div>
        )}
        <h2 className="text-[12px] font-semibold tracking-[0.1em] text-[--color-gray-500] uppercase">
          Cargo Profile
        </h2>
      </div>
      <div className="flex flex-col gap-5">
        <Detail label="Item" value={d.item_name} />
        <Detail label="Category" value={d.cargo_type} />
        <Detail label="Quantity" value={`${d.quantity} unit${d.quantity !== 1 ? "s" : ""}`} />
        <div className="grid grid-cols-2 gap-4">
          <Detail label="Weight" value={`${d.weight_kg} kg`} />
          <Detail label="Volume" value={`${d.volume_cbm} CBM`} />
        </div>
        {(d.volumetric_billing ?? false) && (
          <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 px-3.5 py-2.5 dark:bg-amber-950/30">
            <Scale className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={1.5} />
            <div>
              <p className="text-[13px] font-semibold text-amber-700 dark:text-amber-300">
                Billed at Volumetric Weight
              </p>
              <p className="mt-0.5 text-[11px] text-amber-600/80 dark:text-amber-400/80">
                Chargeable weight: {d.chargeable_weight_kg ?? d.weight_kg} kg (actual: {d.weight_kg} kg)
              </p>
              <p className="text-[11px] text-amber-600/80 dark:text-amber-400/80">
                Calculated using industry standard 167 kg/CBM for Air
              </p>
            </div>
          </div>
        )}
        {d.cargo_image_thumbnail && (
          <div className="flex items-center gap-1.5">
            <Eye className="h-3 w-3 text-[--color-primary]" />
            <span className="text-[11px] font-semibold text-[--color-primary]">
              {d.image_analysis?.cargo_description || "Visual AI analysis"}
            </span>
          </div>
        )}
        {d.image_analysis && (
          <div className="space-y-2.5">
            <p className="text-[11px] font-semibold tracking-[0.05em] text-[--color-gray-500] uppercase">
              AI Confidence
            </p>
            <div className="space-y-1.5">
              <ConfidenceBar label="Cargo ID" value={d.image_analysis.confidence.cargo_identification} />
              <ConfidenceBar label="Quantity" value={d.image_analysis.confidence.quantity_estimate} />
              <ConfidenceBar label="Hazards" value={d.image_analysis.confidence.hazard_detection} />
              <ConfidenceBar label="Size Est." value={d.image_analysis.confidence.size_estimate} />
            </div>
            {d.image_analysis.reference_objects.length > 0 && (
              <p className="text-[11px] text-[--color-gray-500]">
                Scale refs: {d.image_analysis.reference_objects.join(", ")}
              </p>
            )}
            {d.image_analysis.estimated_dimensions !== "No reference objects available" && (
              <div>
                <p className="text-[12px] font-medium text-[--color-gray-500]">Est. Size</p>
                <p className="mt-1 text-[13px] font-semibold text-[--color-navy]">
                  {d.image_analysis.estimated_dimensions}
                </p>
              </div>
            )}
            {d.image_analysis.packaging_note && (
              <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-2.5" style={{ background: "rgba(249,115,22,0.06)", border: "1px solid rgba(249,115,22,0.12)" }}>
                <PackageOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[--color-primary]" strokeWidth={1.5} />
                <p className="text-[12px] font-medium text-[--color-navy]">
                  {d.image_analysis.packaging_note}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
