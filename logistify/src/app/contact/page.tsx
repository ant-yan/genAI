"use client";

import { Mail, Phone, MapPin } from "lucide-react";
import Navbar from "@/components/Navbar";

export default function Contact() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      {/* Content */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-0">
        <div className="w-full max-w-4xl">
          <div className="text-center">
            <p className="text-[12px] font-semibold tracking-[0.1em] text-[--color-gray-500] uppercase">
              Get in Touch
            </p>
            <h1 className="mt-3 text-[clamp(26px,4.5vw,48px)] font-bold leading-[1.1] tracking-[-0.04em] text-[--color-navy]">
              Let&apos;s move your freight
              <br />
              <span className="text-[--color-primary]">smarter.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-[--color-gray-500] sm:mt-5 sm:text-[16px]">
              Have questions about our platform or need a custom logistics
              solution? Reach out — our team is ready to help.
            </p>
          </div>

          {/* Contact Cards */}
          <div className="mx-auto mt-8 grid max-w-2xl gap-4 sm:mt-12 sm:gap-5 sm:grid-cols-3">
            <div className="glass-card flex flex-col items-center gap-3 p-6 transition-shadow duration-300">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[--color-primary]/10">
                <Mail className="h-5 w-5 text-[--color-primary]" strokeWidth={1.8} />
              </div>
              <h3 className="text-[14px] font-semibold text-[--color-navy]">
                Email
              </h3>
              <a
                href="mailto:hello@logistify.ai"
                className="text-[13px] text-[--color-gray-500] transition-colors duration-200 hover:text-[--color-primary] hover:underline"
              >
                hello@logistify.ai
              </a>
            </div>

            <div className="glass-card flex flex-col items-center gap-3 p-6 transition-shadow duration-300">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[--color-primary]/10">
                <Phone className="h-5 w-5 text-[--color-primary]" strokeWidth={1.8} />
              </div>
              <h3 className="text-[14px] font-semibold text-[--color-navy]">
                Phone
              </h3>
              <a
                href="tel:+37410123456"
                className="text-[13px] text-[--color-gray-500] transition-colors duration-200 hover:text-[--color-primary] hover:underline"
              >
                +374 10 123 456
              </a>
            </div>

            <div className="glass-card flex flex-col items-center gap-3 p-6 transition-shadow duration-300">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[--color-primary]/10">
                <MapPin className="h-5 w-5 text-[--color-primary]" strokeWidth={1.8} />
              </div>
              <h3 className="text-[14px] font-semibold text-[--color-navy]">
                Office
              </h3>
              <p className="text-[13px] text-center text-[--color-gray-500]">
                Yerevan, Armenia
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
