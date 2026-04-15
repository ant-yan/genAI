"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Package, Menu, X } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

const NAV_LINKS = [
  { label: "History", href: "/history" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handleMouseDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [open]);

  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6 sm:py-6">
      <Link href="/" className="flex items-center gap-3">
        <div className="abstract-art-bg flex h-10 w-10 items-center justify-center rounded-2xl shadow-[0_4px_16px_rgba(249,115,22,0.3)]">
          <Package className="h-5 w-5 text-white" strokeWidth={2.2} />
        </div>
        <span className="text-[19px] font-semibold tracking-[-0.02em] text-[--color-navy]">
          Logistify
        </span>
      </Link>

      {/* Desktop nav */}
      <nav className="hidden items-center gap-8 sm:flex">
        {NAV_LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`text-[14px] font-medium transition-colors duration-200 ${
              pathname === item.href
                ? "font-semibold text-[--color-navy]"
                : "text-[--color-gray-500] hover:text-[--color-navy]"
            }`}
          >
            {item.label}
          </Link>
        ))}
        <ThemeToggle />
      </nav>

      {/* Mobile hamburger */}
      <div className="relative sm:hidden" ref={menuRef}>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-[--color-navy] transition-colors hover:bg-black/5"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" strokeWidth={2} /> : <Menu className="h-5 w-5" strokeWidth={2} />}
        </button>

        {open && (
          <div className="glass-card menu-slide-in absolute right-0 top-12 z-50 flex w-48 flex-col py-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`px-5 py-3 text-[14px] font-medium transition-colors duration-200 ${
                  pathname === item.href
                    ? "font-semibold text-[--color-navy]"
                    : "text-[--color-gray-500] hover:text-[--color-navy]"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <div className="border-t border-[--color-gray-500]/10 mx-4 my-1" />
            <div className="flex items-center gap-2 px-5 py-2">
              <span className="text-[13px] text-[--color-gray-500]">Theme</span>
              <ThemeToggle />
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
