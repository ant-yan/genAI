"use client";

import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Package,
  AlertTriangle,
  MapPin,
  Plane,
  Truck,
  Phone,
  Mail,
  Container,
} from "lucide-react";

interface Broker {
  name: string;
  email: string;
  phone: string;
}

interface QuoteData {
  origin: string;
  destination: string;
  cargo_type: string;
  weight_kg: number;
  volume_cbm: number;
  hazard_flag: boolean;
  hazard_reason: string;
  air_price: number;
  air_days: number;
  van_price: number;
  van_days: number;
  brokers: Broker[];
}

const MOCK: QuoteData = {
  origin: "Shenzhen, China",
  destination: "Yerevan, Armenia",
  cargo_type: "Electronics (Computers)",
  weight_kg: 375,
  volume_cbm: 4.5,
  hazard_flag: true,
  hazard_reason: "Lithium-ion batteries detected in cargo manifest",
  air_price: 4200,
  air_days: 5,
  van_price: 1850,
  van_days: 20,
  brokers: [
    {
      name: "Armen Karapetyan",
      email: "armen.k@silkroadlogistics.am",
      phone: "+374 91 234 567",
    },
    {
      name: "Wei Zhang",
      email: "w.zhang@orientbridge.cn",
      phone: "+86 755 8832 1100",
    },
    {
      name: "Dmitry Volkov",
      email: "d.volkov@eurasiafreight.ru",
      phone: "+7 495 612 3344",
    },
  ],
};

const CONTAINER_MAX = 33;

export default function Dashboard() {
  const router = useRouter();
  const d = MOCK;
  const pct = Math.round((d.volume_cbm / CONTAINER_MAX) * 1000) / 10;

  return (
    <div className="min-h-screen">
      {/* Top Nav */}
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <button
          type="button"
          onClick={() => router.push("/")}
          className="flex items-center gap-2 text-[14px] font-medium text-[--color-gray-500] transition-colors duration-200 hover:text-[--color-navy]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Search
        </button>
        <div className="flex items-center gap-2.5">
          <div className="abstract-art-bg flex h-8 w-8 items-center justify-center rounded-xl">
            <Package className="h-4 w-4 text-white" strokeWidth={2.2} />
          </div>
          <span className="text-[16px] font-semibold text-[--color-navy]">
            Quote Overview
          </span>
        </div>
      </nav>

      {/* Dashboard Content */}
      <div className="mx-auto max-w-7xl px-6 pb-16">
        {/* Route Title */}
        <div className="mb-8">
          <p className="text-[12px] font-semibold tracking-[0.1em] text-[--color-gray-500] uppercase">
            Route
          </p>
          <h1 className="mt-1.5 text-[30px] font-bold tracking-[-0.03em] text-[--color-navy]">
            {d.origin}{" "}
            <span className="mx-1 text-[#CBD5E1]">&rarr;</span>{" "}
            {d.destination}
          </h1>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* ---- Left & Center (span 2) ---- */}
          <div className="flex flex-col gap-6 lg:col-span-2">
            {/* Shipment Profile */}
            <div className="glass-card p-8 transition-shadow duration-300">
              <h2 className="mb-6 text-[12px] font-semibold tracking-[0.1em] text-[--color-gray-500] uppercase">
                Shipment Profile
              </h2>
              <div className="grid gap-x-12 gap-y-5 sm:grid-cols-2">
                <Detail label="Origin" value={d.origin} />
                <Detail label="Destination" value={d.destination} />
                <Detail label="Cargo Type" value={d.cargo_type} />
                <Detail label="Total Weight" value={`${d.weight_kg} kg`} />
              </div>

              {/* Hazard Badge */}
              {d.hazard_flag && (
                <div className="mt-7 flex items-center gap-3.5 rounded-2xl bg-amber-50/80 px-5 py-4 ring-1 ring-amber-100/60">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-orange-100">
                    <AlertTriangle className="h-[17px] w-[17px] text-amber-500" strokeWidth={2.2} />
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-amber-700">
                      Hazardous Material Flagged
                    </p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-amber-500">
                      {d.hazard_reason}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Pricing Cards */}
            <div className="grid gap-6 sm:grid-cols-2">
              {/* Air — gradient-mesh-1 */}
              <div className="gradient-mesh-1 rounded-3xl p-8 shadow-[--shadow-card] transition-shadow duration-300 hover:shadow-[--shadow-card-hover]">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[--color-primary]/10">
                    <Plane className="h-5 w-5 text-[--color-primary]" strokeWidth={1.8} />
                  </div>
                  <span className="text-[14px] font-semibold text-[--color-gray-500]">
                    Air Freight
                  </span>
                </div>
                <p className="text-[38px] font-bold tracking-[-0.03em] text-[--color-navy]">
                  ${d.air_price.toLocaleString()}
                </p>
                <p className="mt-1.5 text-[13px] font-medium text-[--color-gray-500]">
                  {d.air_days} days estimated transit
                </p>
              </div>

              {/* Ground — gradient-mesh-2 */}
              <div className="gradient-mesh-2 rounded-3xl p-8 shadow-[--shadow-card] transition-shadow duration-300 hover:shadow-[--shadow-card-hover]">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[--color-primary]/10">
                    <Truck className="h-5 w-5 text-[--color-primary]" strokeWidth={1.8} />
                  </div>
                  <span className="text-[14px] font-semibold text-[--color-gray-500]">
                    Ground Freight
                  </span>
                </div>
                <p className="text-[38px] font-bold tracking-[-0.03em] text-[--color-navy]">
                  ${d.van_price.toLocaleString()}
                </p>
                <p className="mt-1.5 text-[13px] font-medium text-[--color-gray-500]">
                  {d.van_days} days estimated transit
                </p>
              </div>
            </div>

            {/* Volume Visualizer */}
            <div className="glass-card p-8 transition-shadow duration-300">
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[--color-primary]/8">
                    <Container className="h-[17px] w-[17px] text-[--color-gray-500]" strokeWidth={2} />
                  </div>
                  <h2 className="text-[12px] font-semibold tracking-[0.1em] text-[--color-gray-500] uppercase">
                    Container Utilization
                  </h2>
                </div>
                <p className="text-[14px] font-semibold text-[--color-navy]">
                  {d.volume_cbm}{" "}
                  <span className="text-[#CBD5E1]">/</span>{" "}
                  {CONTAINER_MAX} CBM
                </p>
              </div>

              <div className="h-4 overflow-hidden rounded-full bg-[#F1F5F9]">
                <div
                  className="abstract-art-bg h-full rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="mt-4 flex items-center justify-between">
                <p className="text-[12px] text-[--color-gray-500]">
                  20ft standard container
                </p>
                <p className="text-[22px] font-bold tracking-[-0.02em] text-[--color-navy]">
                  {pct}%
                </p>
              </div>
            </div>
          </div>

          {/* ---- Right Column — Brokers & Map ---- */}
          <div className="flex flex-col gap-6">
            {/* Matched Brokers */}
            <div className="glass-card p-8 transition-shadow duration-300">
              <h2 className="mb-6 text-[12px] font-semibold tracking-[0.1em] text-[--color-gray-500] uppercase">
                Matched Brokers
              </h2>

              <div className="flex flex-col divide-y divide-[#F1F5F9]">
                {d.brokers.map((broker, i) => (
                  <div
                    key={broker.email}
                    className={`flex items-start justify-between gap-4 ${
                      i === 0 ? "pb-5" : i === d.brokers.length - 1 ? "pt-5" : "py-5"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[--color-navy]">
                        {broker.name}
                      </p>
                      <p className="mt-1 truncate text-[12px] text-[--color-gray-500]">
                        {broker.email}
                      </p>
                      <p className="text-[12px] text-[--color-gray-500]">
                        {broker.phone}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2 pt-0.5">
                      <button
                        type="button"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-[--color-primary]/8 text-[--color-gray-500] transition-all duration-200 hover:bg-[--color-primary]/15 hover:text-[--color-primary]"
                        title={`Call ${broker.name}`}
                      >
                        <Phone className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-[--color-primary]/8 text-[--color-gray-500] transition-all duration-200 hover:bg-[--color-primary]/15 hover:text-[--color-primary]"
                        title={`Email ${broker.name}`}
                      >
                        <Mail className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Route Map Placeholder */}
            <div className="glass-card overflow-hidden transition-shadow duration-300">
              <div className="flex h-52 items-center justify-center bg-gradient-to-br from-[--color-primary]/5 via-[#8B5CF6]/5 to-[#EC4899]/5">
                <div className="flex flex-col items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-[--shadow-card]">
                    <MapPin className="h-5 w-5 text-[--color-gray-500]" />
                  </div>
                  <p className="text-[13px] font-medium text-[--color-gray-500]">
                    Route Visualization
                  </p>
                  <div className="flex gap-1.5">
                    <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-[--color-primary]" />
                    <div
                      className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#F97316]"
                      style={{ animationDelay: "0.15s" }}
                    />
                    <div
                      className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#EC4899]"
                      style={{ animationDelay: "0.3s" }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-8 text-center">
        <p className="text-[12px] text-[#CBD5E1]">
          &copy; 2026 Logistify. AI Logistics Platform | Yerevan, Armenia.
        </p>
      </footer>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[12px] font-medium text-[--color-gray-500]">{label}</p>
      <p className="mt-1 text-[15px] font-semibold text-[--color-navy]">{value}</p>
    </div>
  );
}
