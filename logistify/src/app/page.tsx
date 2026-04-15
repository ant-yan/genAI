"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Search, Loader2, AlertTriangle, ImagePlus, X, Camera, Plane,
  BookOpen, Sparkles, Clipboard, Check, FileText, Cpu, ChevronDown,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import { looksLikeShipmentQuery } from "@/lib/validation";
import type { QuoteSummary } from "@/lib/types";
import { queryPolicyChat } from "@/services/policyService";
import type { PolicyResponse } from "@/services/policyService";
import { fetchHSPrediction } from "@/services/hsService";
import type { HSPrediction } from "@/services/hsService";

type Mode = "shipment" | "policy" | "hs-code";

const HERO_PHRASES = [
  "Intelligent Routing",
  "Global Cargo Solutions",
  "Seamless Supply Chains",
  "Smarter Matching",
  "AI-Powered Logistics",
];

const LOADING_MESSAGES_TEXT = [
  "Understanding your shipment...",
  "Searching broker networks...",
  "Analyzing spot rate markets...",
  "Calculating optimal pricing...",
  "Generating your quote...",
];

const LOADING_MESSAGES_IMAGE = [
  "Inspecting cargo image with AI...",
  "Detecting size & reference objects...",
  "Searching broker networks...",
  "Analyzing spot rate markets...",
  "Optimizing your quote...",
];

const SUGGESTION_POOL = [
  "What is the EAEU unified customs tariff rate for HS code 8471 (computers)?",
  "What documents are required to import goods from China into Armenia via EAEU?",
  "How is customs value calculated under EAEU Customs Code Article 39?",
  "What are the VAT rules for importing goods into Armenia under EAEU regulations?",
  "What EAEU rules apply to lithium battery imports by air freight?",
  "What are the Armenian excise tax rates on alcoholic beverages?",
  "How does the EAEU free trade zone regime apply to goods transiting through Armenia?",
  "What is the duty-free threshold for personal imports in the EAEU?",
  "What rules-of-origin requirements apply to Armenian-manufactured goods in the EAEU?",
  "What permits are required to import pharmaceutical products into Armenia?",
  "What EAEU phytosanitary requirements apply to importing agricultural goods?",
  "How are customs duties calculated for DDP Incoterms shipments in the EAEU?",
];

function pickSuggestions(): string[] {
  return [...SUGGESTION_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
}

function parseSource(source: string): { filename: string; page: string } {
  const match = source.match(/^(.+?)\s*\(page\s*(\d+)\)$/i);
  return match ? { filename: match[1].trim(), page: match[2] } : { filename: source, page: "?" };
}

function compressImage(file: File, maxDim: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas not supported"));
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = URL.createObjectURL(file);
  });
}

const TYPE_SPEED = 60;
const DELETE_SPEED = 35;
const PAUSE_AFTER_TYPE = 2000;
const PAUSE_AFTER_DELETE = 400;

export default function Home() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [msgIndex, setMsgIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Mode switcher
  const [activeMode, setActiveMode] = useState<Mode>("shipment");

  // Policy Advisor state
  const [policyAnswer, setPolicyAnswer] = useState<string | null>(null);
  const [policySources, setPolicySources] = useState<string[]>([]);
  const [policyLoading, setPolicyLoading] = useState(false);
  const [policyError, setPolicyError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [sourceModal, setSourceModal] = useState<string | null>(null);
  const policyResultRef = useRef<HTMLDivElement>(null);

  // HS Code Matcher state
  const [hsResult, setHsResult] = useState<HSPrediction | null>(null);
  const [hsLoading, setHsLoading] = useState(false);
  const [hsError, setHsError] = useState<string | null>(null);
  const [showHsAlternatives, setShowHsAlternatives] = useState(false);
  const hsResultRef = useRef<HTMLDivElement>(null);

  // Image upload state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [recentQuotes, setRecentQuotes] = useState<QuoteSummary[]>([]);

  // Fetch recent quotes on mount
  useEffect(() => {
    fetch("/api/quotes?limit=3&offset=0")
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((data) => setRecentQuotes(data.quotes ?? []))
      .catch(() => {});
  }, []);

  function handleModeChange(mode: Mode) {
    setActiveMode(mode);
    setQuery("");
    if (mode !== "policy") {
      setPolicyAnswer(null);
      setPolicySources([]);
      setPolicyError(null);
      setSuggestions([]);
    } else {
      setSuggestions(pickSuggestions());
    }
    if (mode !== "hs-code") {
      setHsResult(null);
      setHsError(null);
      setShowHsAlternatives(false);
    }
    setError(null);
  }

  function handleClearPolicy() {
    setPolicyAnswer(null);
    setPolicySources([]);
    setPolicyError(null);
  }

  async function handleCopy() {
    if (!policyAnswer) return;
    try {
      await navigator.clipboard.writeText(policyAnswer);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard not available
    }
  }

  // Typing effect
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [displayText, setDisplayText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const currentPhrase = HERO_PHRASES[phraseIndex];

  const tick = useCallback(() => {
    if (!isDeleting) {
      const next = currentPhrase.slice(0, displayText.length + 1);
      setDisplayText(next);
      if (next === currentPhrase) { setTimeout(() => setIsDeleting(true), PAUSE_AFTER_TYPE); return; }
    } else {
      const next = currentPhrase.slice(0, displayText.length - 1);
      setDisplayText(next);
      if (next === "") { setIsDeleting(false); setPhraseIndex((p) => (p + 1) % HERO_PHRASES.length); return; }
    }
  }, [displayText, isDeleting, currentPhrase]);

  useEffect(() => {
    const speed = isDeleting ? DELETE_SPEED : TYPE_SPEED;
    const t = setTimeout(tick, displayText === currentPhrase ? PAUSE_AFTER_TYPE : displayText === "" ? PAUSE_AFTER_DELETE : speed);
    return () => clearTimeout(t);
  }, [tick, displayText, isDeleting, currentPhrase]);

  const LOADING_MESSAGES = imageBase64 ? LOADING_MESSAGES_IMAGE : LOADING_MESSAGES_TEXT;

  useEffect(() => {
    if (!loading) return;
    const delays = imageBase64 ? [0, 4000, 7000, 10000, 13000] : [0, 3000, 6000, 9000, 12000];
    const timers = delays.map((delay, i) => setTimeout(() => setMsgIndex(i), delay));
    return () => timers.forEach(clearTimeout);
  }, [loading, imageBase64]);

  async function processFile(file: File) {
    if (file.size > 10 * 1024 * 1024) { setError("Image too large. Please upload an image under 10MB."); return; }
    if (!file.type.startsWith("image/")) { setError("Please upload an image file (JPEG, PNG, or WebP)."); return; }
    setError(null);
    try {
      const [apiImg, thumb] = await Promise.all([compressImage(file, 1024, 0.7), compressImage(file, 256, 0.6)]);
      setImageBase64(apiImg);
      setImagePreview(thumb);
    } catch { setError("Failed to process image. Please try a different file."); }
  }

  async function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  }

  function removeImage() { setImageBase64(null); setImagePreview(null); }
  function handleDragOver(e: React.DragEvent) { e.preventDefault(); e.stopPropagation(); setIsDragOver(true); }
  function handleDragLeave(e: React.DragEvent) { e.preventDefault(); e.stopPropagation(); setIsDragOver(false); }
  function handleDrop(e: React.DragEvent) {
    e.preventDefault(); e.stopPropagation(); setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  }

  async function handleSearch(overrideQuery?: string) {
    const effectiveQuery = (overrideQuery ?? query).trim();

    // Policy Advisor
    if (activeMode === "policy") {
      if (!effectiveQuery) return;
      setPolicyError(null);
      setPolicyAnswer(null);
      setPolicySources([]);
      setPolicyLoading(true);
      setTimeout(() => policyResultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
      try {
        const result: PolicyResponse = await queryPolicyChat(effectiveQuery);
        setPolicyAnswer(result.answer);
        setPolicySources(result.sources);
      } catch (err) {
        setPolicyError(
          err instanceof Error
            ? err.message
            : "Could not reach the Policy AI service. Make sure the Flask server is running on port 5001.",
        );
      } finally {
        setPolicyLoading(false);
      }
      return;
    }

    // HS Code Matcher
    if (activeMode === "hs-code") {
      if (!effectiveQuery) return;
      setHsError(null);
      setHsResult(null);
      setShowHsAlternatives(false);
      setHsLoading(true);
      setTimeout(() => hsResultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
      try {
        const result = await fetchHSPrediction(effectiveQuery);
        setHsResult(result);
      } catch (err) {
        setHsError(
          err instanceof Error
            ? err.message
            : "Could not reach the HS Matcher service. Make sure the ML server is running on port 5002.",
        );
      } finally {
        setHsLoading(false);
      }
      return;
    }

    // Shipment Planner
    if (imageBase64 && !effectiveQuery) {
      textareaRef.current?.focus();
      setError("Please describe where this is shipping from and to, e.g. \"Shenzhen to Berlin, 25 units\"");
      return;
    }
    if (!effectiveQuery && !imageBase64) return;
    setError(null);
    if (!imageBase64 && !looksLikeShipmentQuery(effectiveQuery)) {
      setError("That doesn't look like a shipment description. Try something like \"Ship 10 laptops from Shanghai to Berlin\".");
      return;
    }
    setLoading(true);
    setMsgIndex(0);
    try {
      const body: Record<string, string> = { query: effectiveQuery };
      if (imageBase64) body.image = imageBase64;
      if (imagePreview) body.thumbnail = imagePreview;
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Request failed with status ${res.status}`);
      }
      const data = await res.json();
      router.push(`/dashboard/${data.id}`);
    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  function handleChipClick(suggestion: string) {
    setQuery(suggestion);
    handleSearch(suggestion);
  }

  function getPlaceholder(): string {
    if (activeMode === "policy") return "Ask about customs rules, hazmat regulations, or duty rates...";
    if (activeMode === "hs-code") return "Describe your product to find its HS tariff code...";
    return imageBase64
      ? "Where is this shipping from and to? e.g. Shenzhen to Berlin, 25 units..."
      : "Ship 25 computers from Shenzhen to Yerevan, batteries included...";
  }

  const isSubmitDisabled =
    (activeMode === "shipment" && !query.trim() && !imageBase64) ||
    (activeMode === "policy" && (!query.trim() || policyLoading)) ||
    (activeMode === "hs-code" && (!query.trim() || hsLoading));

  // Segmented control tabs
  const TABS: { id: Mode; label: string; disabled?: boolean }[] = [
    { id: "shipment", label: "Shipment Planner" },
    { id: "policy",   label: "Policy Advisor" },
    // { id: "hs-code",  label: "HS Code Matcher" },
  ];
  const activeIndex = TABS.findIndex((t) => t.id === activeMode);

  return (
    <div className="page-enter flex min-h-screen flex-col">
      <Navbar />

      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-16 sm:px-6 sm:pb-36">
        <div className="w-full max-w-2xl text-center">
          <h1
            className="flex items-center justify-center text-[clamp(34px,5.5vw,56px)] font-bold leading-none tracking-[-0.04em] text-[--color-primary]"
            style={{ minHeight: "clamp(34px, 5.5vw, 56px)" }}
          >
            <span>{displayText}{"\u00A0"}</span>
            <span
              className="ml-1 inline-block shrink-0 rounded-sm"
              style={{ width: "4px", height: "0.85em", backgroundColor: "var(--color-primary)", animation: "blink 0.75s step-end infinite" }}
            />
          </h1>
          <p className="mx-auto mt-3 max-w-md text-[16px] leading-relaxed text-[--color-gray-500]">
            Describe your shipment in plain language. Our AI analyzes routes, pricing, and brokers in seconds.
          </p>

          <div className="mx-auto mt-12 w-full max-w-xl">

            {/* Mode Segmented Control */}
            <div className="relative mb-6 flex">
              <div
                className="pointer-events-none absolute inset-y-0 rounded-xl"
                style={{
                  width: `${100 / TABS.length}%`,
                  transform: `translateX(${activeIndex * 100}%)`,
                  transition: "transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  background: "#ffffff",
                  boxShadow: "0 2px 12px rgba(249,115,22,0.18), 0 1px 4px rgba(0,0,0,0.1)",
                }}
              />
              {TABS.map(({ id, label, disabled }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => !disabled && handleModeChange(id)}
                  disabled={disabled}
                  title={disabled ? "Coming soon" : undefined}
                  className="relative z-10 flex-1 py-2.5 text-[13px] font-semibold"
                  style={{
                    color: activeMode === id ? "#F97316" : disabled ? "#CBD5E1" : "#64748B",
                    transition: "color 0.25s ease",
                    cursor: disabled ? "not-allowed" : "pointer",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Hidden file inputs */}
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageSelect} className="hidden" />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleImageSelect} className="hidden" />

            {!loading ? (
              <>
                <div
                  className={`glass-card p-2.5 transition-all duration-300 ${isDragOver ? "ring-2 ring-[--color-primary] ring-offset-2 bg-[rgba(249,115,22,0.04)]" : ""}`}
                  onDragOver={activeMode === "shipment" ? handleDragOver : undefined}
                  onDragLeave={activeMode === "shipment" ? handleDragLeave : undefined}
                  onDrop={activeMode === "shipment" ? handleDrop : undefined}
                >
                  {isDragOver && (
                    <div className="flex items-center justify-center gap-2 py-4 text-[14px] font-medium text-[--color-primary]">
                      <ImagePlus className="h-5 w-5" />
                      Drop cargo image here
                    </div>
                  )}
                  <textarea
                    ref={textareaRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSearch(); } }}
                    placeholder={getPlaceholder()}
                    rows={3}

                    aria-label={activeMode === "policy" ? "Policy question" : "Shipment description"}
                    className="w-full resize-none rounded-2xl border-0 bg-transparent px-5 py-4 text-[15px] leading-relaxed text-[--color-navy] placeholder-[#CBD5E1] outline-none disabled:opacity-50"
                  />
                  <div className="flex items-center justify-between px-3 pb-1.5">
                    <div className="flex items-center gap-1">
                      {activeMode === "shipment" && (
                        <>
                          <button type="button" onClick={() => fileInputRef.current?.click()} className="flex h-11 w-11 items-center justify-center rounded-2xl text-[--color-gray-500] transition-all duration-200 hover:bg-[rgba(249,115,22,0.08)] hover:text-[--color-primary]" title="Upload cargo image">
                            <ImagePlus className="h-5 w-5" strokeWidth={1.5} />
                          </button>
                          <button type="button" onClick={() => cameraInputRef.current?.click()} className="flex h-11 w-11 items-center justify-center rounded-2xl text-[--color-gray-500] transition-all duration-200 hover:bg-[rgba(249,115,22,0.08)] hover:text-[--color-primary] sm:hidden" title="Take photo">
                            <Camera className="h-5 w-5" strokeWidth={1.5} />
                          </button>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSearch()}
                      disabled={isSubmitDisabled}
                      className="abstract-art-bg flex h-11 items-center gap-2.5 rounded-2xl px-8 text-[14px] font-semibold text-white shadow-[0_4px_20px_rgba(249,115,22,0.35)] transition-all duration-200 hover:shadow-[0_6px_28px_rgba(249,115,22,0.45)] hover:brightness-110 active:scale-[0.97] disabled:opacity-35 disabled:shadow-none"
                    >
                      {activeMode === "policy" ? (
                        <><Sparkles className="h-4 w-4" />Ask</>
                      ) : activeMode === "hs-code" ? (
                        <><Cpu className="h-4 w-4" />Match</>
                      ) : (
                        <><Search className="h-4 w-4" />Search</>
                      )}
                    </button>
                  </div>
                </div>

                {/* Smart Suggestions — policy mode (hidden) */}
                {false && activeMode === "policy" && suggestions.length > 0 && !policyLoading && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleChipClick(s)}
                        className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-500 shadow-sm transition-all duration-200 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}

                {/* Thumbnail strip — shipment mode only */}
                {activeMode === "shipment" && imagePreview && (
                  <div className="mt-3 flex items-center gap-3">
                    <div className="relative">
                      <img src={imagePreview} alt="Cargo preview" className="h-16 w-16 rounded-xl object-cover" />
                      <button type="button" onClick={removeImage} className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#EF4444] text-white shadow-sm transition-transform hover:scale-110">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="text-[13px] font-medium text-[--color-gray-500]">Cargo image attached</span>
                  </div>
                )}
              </>
            ) : (
              <div className="glass-card flex flex-col items-center gap-7 px-8 py-14">
                <div className="relative flex h-16 w-16 items-center justify-center">
                  <div className="absolute inset-0 animate-spin rounded-full border-[2.5px] border-[#FED7AA] border-t-[--color-primary]" />
                  <Loader2 className="h-5 w-5 animate-spin text-[--color-primary]" />
                </div>
                <div className="h-6" aria-live="polite">
                  <p key={msgIndex} className="text-[15px] font-medium text-[--color-gray-500]" style={{ animation: "fadeUp 0.8s ease-in-out" }}>
                    {LOADING_MESSAGES[msgIndex]}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {LOADING_MESSAGES.map((_, i) => (
                    <div key={i} className={`h-1.5 rounded-full transition-all duration-500 ${i <= msgIndex ? "abstract-art-bg w-7" : "w-1.5 bg-[#E2E8F0]"}`} />
                  ))}
                </div>
              </div>
            )}

            {/* Error Alert */}
            {error && (
              <div role="alert" className="glass-card mt-6 flex items-start gap-4 p-6">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[rgba(239,68,68,0.08)]">
                  <AlertTriangle className="h-5 w-5 text-[#EF4444]" />
                </div>
                <div className="flex-1 text-left">
                  <p className="text-[14px] font-semibold text-[--color-navy]">Something went wrong</p>
                  <p className="mt-1 text-[13px] text-[--color-gray-500]">{error}</p>
                  <button type="button" onClick={() => setError(null)} className="mt-3 text-[13px] font-semibold text-[#F97316] transition-colors hover:text-[#EA580C]">Dismiss</button>
                </div>
              </div>
            )}

            {/* Policy Advisor — Loading */}
            {activeMode === "policy" && policyLoading && (
              <div ref={policyResultRef} className="mt-6 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur-md">
                <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[--color-primary]" />
                <p className="text-[14px] font-medium text-slate-500">Consulting policy manuals...</p>
              </div>
            )}

            {/* Policy Advisor — Error */}
            {activeMode === "policy" && policyError && (
              <div ref={policyResultRef} role="alert" className="mt-6 flex items-start gap-4 rounded-2xl border border-red-100 bg-red-50 p-5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                <div className="flex-1 text-left">
                  <p className="text-[14px] font-semibold text-red-700">Policy service error</p>
                  <p className="mt-1 text-[13px] text-red-600">{policyError}</p>
                  <button type="button" onClick={() => setPolicyError(null)} className="mt-3 text-[13px] font-semibold text-red-500 hover:text-red-700">Dismiss</button>
                </div>
              </div>
            )}

            {/* Policy Advisor — Answer */}
            {activeMode === "policy" && policyAnswer && !policyLoading && (
              <div ref={policyResultRef} className="mt-6 rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur-md text-left">
                {/* Header row */}
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[--color-primary]" />
                    <span className="text-[13px] font-semibold text-[--color-primary]">Policy Advisor</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {/* Copy button */}
                    <button
                      type="button"
                      onClick={handleCopy}
                      title="Copy answer"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-slate-600"
                    >
                      {copied
                        ? <Check className="h-4 w-4 text-green-500" />
                        : <Clipboard className="h-4 w-4" />
                      }
                    </button>
                    {/* Clear button */}
                    <button
                      type="button"
                      onClick={handleClearPolicy}
                      title="Clear answer"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Answer text */}
                <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-slate-800">
                  {policyAnswer}
                </p>

                {/* Sources */}
                {policySources.length > 0 && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-slate-400">Sources</p>
                    <div className="flex flex-wrap gap-2">
                      {policySources.map((source) => (
                        <button
                          key={source}
                          type="button"
                          onClick={() => setSourceModal(source)}
                          className="rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-medium text-slate-600 transition-all duration-150 hover:bg-slate-200 hover:text-slate-800 cursor-pointer"
                        >
                          {source}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* HS Code Matcher — Loading */}
            {activeMode === "hs-code" && hsLoading && (
              <div ref={hsResultRef} className="mt-6 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur-md">
                <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[--color-primary]" />
                <p className="text-[14px] font-medium text-slate-500">Running ML inference...</p>
              </div>
            )}

            {/* HS Code Matcher — Error */}
            {activeMode === "hs-code" && hsError && (
              <div ref={hsResultRef} role="alert" className="mt-6 flex items-start gap-4 rounded-2xl border border-red-100 bg-red-50 p-5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                <div className="flex-1 text-left">
                  <p className="text-[14px] font-semibold text-red-700">HS Matcher error</p>
                  <p className="mt-1 text-[13px] text-red-600">{hsError}</p>
                  <button type="button" onClick={() => setHsError(null)} className="mt-3 text-[13px] font-semibold text-red-500 hover:text-red-700">Dismiss</button>
                </div>
              </div>
            )}

            {/* HS Code Matcher — Result */}
            {activeMode === "hs-code" && hsResult && !hsLoading && (
              <div ref={hsResultRef} className="mt-6 rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur-md text-left">
                {/* Header */}
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-[--color-primary]" />
                    <span className="text-[13px] font-semibold text-[--color-primary]">HS Code Matcher</span>
                  </div>
                  <button type="button" onClick={() => setHsResult(null)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-slate-600">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Main prediction */}
                <div className="flex items-center gap-3">
                  <span className="rounded-xl bg-slate-900 px-4 py-2 font-mono text-[22px] font-bold tracking-widest text-white">
                    {hsResult.prediction}
                  </span>
                </div>

                {/* Alternatives */}
                {hsResult.low_confidence && hsResult.alternatives.length > 0 && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowHsAlternatives((v) => !v)}
                      className="flex items-center gap-1.5 text-[12px] font-medium text-amber-600 hover:text-amber-700"
                    >
                      Not quite right? Try these alternatives
                      <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showHsAlternatives ? "rotate-180" : ""}`} />
                    </button>
                    {showHsAlternatives && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {hsResult.alternatives.map((alt) => (
                          <button
                            key={alt.hs_code}
                            type="button"
                            onClick={() => setQuery(alt.hs_code)}
                            className="rounded-full bg-slate-100 px-3 py-1.5 font-mono text-[12px] font-semibold text-slate-700 transition-colors hover:bg-[--color-primary] hover:text-white"
                          >
                            {alt.hs_code} <span className="font-normal opacity-60">({alt.percent})</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Recent Quotes — shipment mode */}
            {!loading && recentQuotes.length > 0 && activeMode === "shipment" && (
              <div className="mt-6 text-left">
                <p className="mb-2 text-[12px] font-medium text-[--color-gray-500]">Recent</p>
                <div className="flex flex-wrap gap-2">
                  {recentQuotes.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => router.push(`/dashboard/${q.id}`)}
                      className="glass-card flex items-center gap-2 px-3 py-2 text-[12px] font-medium text-[--color-gray-500] transition-all duration-200 hover:text-[--color-primary]"
                      style={{ borderRadius: "0.75rem" }}
                    >
                      <Plane className="h-3 w-3" strokeWidth={1.2} />
                      {q.origin} &rarr; {q.destination}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="pb-8 text-center">
        <p className="text-[12px] text-[#CBD5E1]">
          &copy; 2026 Logistify. AI Logistics Platform | Yerevan, Armenia.
        </p>
      </footer>

      {/* Source Preview Modal */}
      {sourceModal && (() => {
        const { filename, page } = parseSource(sourceModal);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
            onClick={() => setSourceModal(null)}
          >
            <div
              className="mx-4 w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="text-[13px] font-semibold text-slate-500 uppercase tracking-wide">Source Preview</span>
                <button
                  type="button"
                  onClick={() => setSourceModal(null)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-col items-center gap-4 py-4 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: "rgba(249,115,22,0.08)" }}>
                  <FileText className="h-7 w-7 text-[--color-primary]" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="text-[15px] font-semibold text-[--color-navy]">{filename}</p>
                  <p className="mt-1 text-[13px] text-slate-500">
                    Opening at <span className="font-semibold text-[--color-primary]">page {page}</span>
                  </p>
                </div>
                <p className="text-[12px] text-slate-400">
                  Full PDF viewer coming soon.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSourceModal(null)}
                className="mt-2 w-full rounded-xl py-2.5 text-[13px] font-semibold text-slate-500 transition-colors hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
