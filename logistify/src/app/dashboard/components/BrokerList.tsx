import { Phone, Mail, BadgeCheck } from "lucide-react";
import type { QuoteData, Broker } from "@/lib/types";

function buildMailtoHref(broker: Broker, d: QuoteData): string {
  const subject = `Shipping Inquiry: ${d.item_name} — ${d.origin} → ${d.destination}`;
  const body = `Dear ${broker.name} Team,

I am reaching out regarding a shipping quote for the following shipment:

  Route: ${d.origin} → ${d.destination}
  Cargo: ${d.item_name} (${d.cargo_type})
  Quantity: ${d.quantity} unit(s)
  Weight: ${d.weight_kg} kg
  Volume: ${d.volume_cbm} CBM

I would appreciate a detailed proposal including rates, transit times, and any applicable surcharges.

Looking forward to hearing from you.

Best regards`;

  return `mailto:${broker.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export default function BrokerList({ d }: { d: QuoteData }) {
  return (
    <div className="glass-card p-5 transition-shadow duration-300 sm:p-8">
      <h2 className="mb-6 text-[12px] font-semibold tracking-[0.1em] text-[--color-gray-500] uppercase">
        Matched Brokers
      </h2>
      <div className="flex flex-col divide-y divide-[#F1F5F9]" role="list">
        {d.brokers.map((broker, i) => (
          <div
            key={broker.email}
            role="listitem"
            className={`flex items-start justify-between gap-4 ${
              i === 0 ? "pb-5" : i === d.brokers.length - 1 ? "pt-5" : "py-5"
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-[14px] font-semibold text-[--color-navy]">{broker.name}</p>
                {broker.is_market_leader && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    style={{ backgroundColor: "rgba(59,130,246,0.08)", color: "#3B82F6" }}
                    title="Verified market leader for this route"
                  >
                    <BadgeCheck className="h-3 w-3" strokeWidth={1.5} />
                    Top Rated
                  </span>
                )}
              </div>
              <p className="mt-1 truncate text-[12px] text-[--color-gray-500]">{broker.email}</p>
              <p className="text-[12px] text-[--color-gray-500]">{broker.phone}</p>
            </div>
            <div className="flex shrink-0 gap-2 pt-0.5">
              <a
                href={`tel:${broker.phone.replace(/\s+/g, "")}`}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[--color-gray-500] transition-all duration-200 hover:text-[#F97316]"
                style={{ backgroundColor: "rgba(249,115,22,0.08)" }}
                title={`Call ${broker.name}`}
              >
                <Phone className="h-3.5 w-3.5" strokeWidth={1.2} />
              </a>
              <a
                href={buildMailtoHref(broker, d)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[--color-gray-500] transition-all duration-200 hover:text-[#F97316]"
                style={{ backgroundColor: "rgba(249,115,22,0.08)" }}
                title={`Email ${broker.name}`}
              >
                <Mail className="h-3.5 w-3.5" strokeWidth={1.2} />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
