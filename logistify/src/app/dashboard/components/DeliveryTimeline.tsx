import { Clock, Plane, Truck, Ship } from "lucide-react";
import type { QuoteData } from "@/lib/types";

const MILESTONES = ["Pickup", "Origin Customs", "In Transit", "Dest. Customs", "Delivery"];

function generateMilestoneDates(totalDays: number): string[] {
  const now = new Date();
  const fractions = [0, 0.05, 0.15, 0.85, 1];
  return fractions.map((f) => {
    const d = new Date(now);
    d.setDate(d.getDate() + Math.round(totalDays * f));
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  });
}

function TimelineRow({
  label,
  icon,
  daysMin,
  daysMax,
  dates,
  accentColor,
}: {
  label: string;
  icon: React.ReactNode;
  daysMin: number;
  daysMax: number;
  dates: string[];
  accentColor: string;
}) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <span style={{ color: accentColor }}>{icon}</span>
        <span className="text-[12px] font-semibold text-[--color-navy]">{label}</span>
        <span className="text-[11px] text-[--color-gray-500]">({daysMin} &ndash; {daysMax} days)</span>
      </div>

      {/* Mobile: vertical timeline */}
      <div className="flex flex-col gap-0 sm:hidden">
        {MILESTONES.map((m, i) => (
          <div key={m} className="flex items-start gap-3">
            <div className="flex flex-col items-center">
              <div
                className="h-[14px] w-[14px] shrink-0 rounded-full border-[2.5px] border-white"
                style={{ backgroundColor: accentColor }}
              />
              {i < MILESTONES.length - 1 && (
                <div
                  className="w-[2px]"
                  style={{ backgroundColor: `${accentColor}30`, height: "28px" }}
                />
              )}
            </div>
            <div className="-mt-0.5 pb-1">
              <p className="text-[11px] font-medium text-[--color-navy]">{m}</p>
              <p className="text-[10px] text-[--color-gray-500]">{dates[i]}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: horizontal timeline */}
      <div className="hidden sm:block">
        <div className="relative flex items-start justify-between">
          <div
            className="absolute left-[6px] right-[6px] top-[6px] h-[2px] rounded-full"
            style={{ backgroundColor: `${accentColor}20` }}
          />
          <div
            className="absolute left-[6px] top-[6px] h-[2px] rounded-full"
            style={{ backgroundColor: accentColor, width: "100%" }}
          />
          {MILESTONES.map((m, i) => (
            <div key={m} className="relative z-10 flex flex-col items-center" style={{ width: "20%" }}>
              <div
                className="h-[14px] w-[14px] rounded-full border-[2.5px] border-white"
                style={{ backgroundColor: accentColor }}
              />
              <p className="mt-1.5 text-center text-[10px] font-medium text-[--color-navy]">{m}</p>
              <p className="text-center text-[10px] text-[--color-gray-500]">{dates[i]}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DeliveryTimeline({ d }: { d: QuoteData }) {
  const airDates = generateMilestoneDates(d.air_days_max);
  const vanDates = d.van_feasible ? generateMilestoneDates(d.van_days_max) : [];
  const seaFeasible = d.sea_feasible ?? false;
  const seaDates = seaFeasible ? generateMilestoneDates(d.sea_days_max ?? 0) : [];

  return (
    <div className="glass-card p-5 sm:p-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#E2D3FE]/20 to-[#FFC2E2]/20">
          <Clock className="h-[18px] w-[18px] text-[--color-gray-500]" strokeWidth={1.2} />
        </div>
        <h2 className="text-[12px] font-semibold tracking-[0.1em] text-[--color-gray-500] uppercase">
          Delivery Timeline
        </h2>
      </div>

      <TimelineRow
        label="Air"
        icon={<Plane className="h-3.5 w-3.5" strokeWidth={1.2} />}
        daysMin={d.air_days_min}
        daysMax={d.air_days_max}
        dates={airDates}
        accentColor="#F97316"
      />

      {d.van_feasible && (
        <>
          <div className="my-5 border-t border-[#F1F5F9]" />
          <TimelineRow
            label="Ground"
            icon={<Truck className="h-3.5 w-3.5" strokeWidth={1.2} />}
            daysMin={d.van_days_min}
            daysMax={d.van_days_max}
            dates={vanDates}
            accentColor="#4F46E5"
          />
        </>
      )}

      {seaFeasible && (
        <>
          <div className="my-5 border-t border-[#F1F5F9]" />
          <TimelineRow
            label="Sea"
            icon={<Ship className="h-3.5 w-3.5" strokeWidth={1.2} />}
            daysMin={d.sea_days_min ?? 0}
            daysMax={d.sea_days_max ?? 0}
            dates={seaDates}
            accentColor="#0891B2"
          />
        </>
      )}
    </div>
  );
}
