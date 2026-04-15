"use client";

import { Globe, Zap, Shield } from "lucide-react";
import Navbar from "@/components/Navbar";

export default function About() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      {/* Content */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-0">
        <div className="w-full max-w-4xl text-center">
          <p className="text-[12px] font-semibold tracking-[0.1em] text-[--color-gray-500] uppercase">
            About Us
          </p>
          <h1 className="mt-3 text-[clamp(26px,4.5vw,48px)] font-bold leading-[1.1] tracking-[-0.04em] text-[--color-navy]">
            Freight logistics, reimagined
            <br />
            with <span className="text-[--color-primary]">AI.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-[--color-gray-500] sm:mt-5 sm:text-[16px]">
            Logistify uses generative AI to instantly analyze global freight
            routes, calculate optimal pricing, and match you with the best
            brokers — all from a single natural language query.
          </p>

          {/* Feature Cards */}
          <div className="mx-auto mt-8 grid max-w-3xl gap-4 sm:mt-12 sm:gap-5 sm:grid-cols-3">
            <div className="glass-card flex flex-col items-center gap-3 p-6 transition-shadow duration-300">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[--color-primary]/10">
                <Globe className="h-5 w-5 text-[--color-primary]" strokeWidth={1.8} />
              </div>
              <h3 className="text-[14px] font-semibold text-[--color-navy]">
                Global Coverage
              </h3>
              <p className="text-[13px] leading-relaxed text-[--color-gray-500]">
                Air, rail, and sea routes across 190+ countries analyzed in real
                time.
              </p>
            </div>

            <div className="glass-card flex flex-col items-center gap-3 p-6 transition-shadow duration-300">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[--color-primary]/10">
                <Zap className="h-5 w-5 text-[--color-primary]" strokeWidth={1.8} />
              </div>
              <h3 className="text-[14px] font-semibold text-[--color-navy]">
                Instant Quotes
              </h3>
              <p className="text-[13px] leading-relaxed text-[--color-gray-500]">
                Get freight pricing in seconds, not hours. Powered by AI route
                optimization.
              </p>
            </div>

            <div className="glass-card flex flex-col items-center gap-3 p-6 transition-shadow duration-300">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[--color-primary]/10">
                <Shield className="h-5 w-5 text-[--color-primary]" strokeWidth={1.8} />
              </div>
              <h3 className="text-[14px] font-semibold text-[--color-navy]">
                Hazmat Compliant
              </h3>
              <p className="text-[13px] leading-relaxed text-[--color-gray-500]">
                Automatic hazardous material detection and regulatory compliance
                checks.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center px-4">
        <p className="text-[12px] text-[#CBD5E1]">
          &copy; 2026 Logistify. AI Logistics Platform | Yerevan, Armenia.
        </p>
      </footer>
    </div>
  );
}
