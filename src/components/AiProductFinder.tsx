"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Search, Sparkles, Wand2 } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { StaggerContainer, StaggerItem } from "@/components/SectionReveal";
import type { ProductView } from "@/lib/home-api";

interface AiRecommendation extends ProductView {
  reason?: string;
}

interface Props {
  className?: string;
}

const EXAMPLE_PROMPTS = [
  "UI kit for a finance app",
  "Presentation template for pitch",
  "Next.js SaaS starter code",
  "E-book about freelancing",
];

function prettySellerName(sellerId?: string): string {
  if (!sellerId) return "PixelMart Creator";
  const cleaned = sellerId.replace(/^demo-seller-/, "").replace(/[-_]+/g, " ");
  return (
    cleaned
      .split(" ")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ") || "PixelMart Creator"
  );
}

function normalizeAiProduct(raw: any): AiRecommendation | null {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.productId || raw._id || "");
  if (!id) return null;
  const cat = raw.category;
  const categoryName =
    typeof cat === "object" && cat?.name
      ? String(cat.name)
      : typeof raw.categoryName === "string"
        ? raw.categoryName
        : "Digital Asset";
  const categorySlug =
    typeof cat === "object" && cat?.slug
      ? String(cat.slug)
      : typeof raw.categorySlug === "string"
        ? raw.categorySlug
        : undefined;
  const categoryId =
    typeof cat === "string"
      ? cat
      : typeof cat === "object" && cat
        ? String(cat.id || cat._id || "")
        : "";

  return {
    _id: id,
    name: String(raw.name || "Untitled"),
    slug: String(raw.slug || ""),
    category: categoryId,
    categoryName,
    categorySlug,
    shortDescription: typeof raw.shortDescription === "string" ? raw.shortDescription : "",
    thumbnail: typeof raw.thumbnail === "string" ? raw.thumbnail : "",
    regularPrice: Number(raw.regularPrice || 0),
    discountPrice: typeof raw.discountPrice === "number" ? raw.discountPrice : null,
    averageRating: Number(raw.averageRating || 0),
    ratingCount: Number(raw.ratingCount || 0),
    totalSales: Number(raw.totalSales || 0),
    fileType: typeof raw.fileType === "string" ? raw.fileType : "",
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    sellerId: typeof raw.sellerId === "string" ? raw.sellerId : "",
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : undefined,
    sellerName:
      (raw.seller && typeof raw.seller.name === "string" && raw.seller.name) ||
      prettySellerName(typeof raw.sellerId === "string" ? raw.sellerId : undefined),
    reason: typeof raw.reason === "string" && raw.reason.trim() ? raw.reason.trim() : undefined,
  };
}

async function fetchFallbackProducts(): Promise<AiRecommendation[]> {
  try {
    const res = await fetch("/api/home/products?sort=best-selling&limit=6", { cache: "no-store" });
    const body = await res.json().catch(() => ({}));
    const list = Array.isArray(body?.data) ? body.data : [];
    return list
      .map((p: any) => normalizeAiProduct({ ...p, productId: p._id }))
      .filter(Boolean) as AiRecommendation[];
  } catch {
    return [];
  }
}

export function AiProductFinder({ className = "" }: Props) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AiRecommendation[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [source, setSource] = useState<"ai" | "fallback" | null>(null);

  const runSearch = async (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError(null);
    setMessage(null);
    setHasSearched(true);
    setSource(null);

    try {
      const res = await fetch("/api/home/ai/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });
      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg =
          typeof body?.message === "string" && body.message
            ? body.message
            : "We couldn't get AI recommendations right now.";
        setError(msg);
        setMessage(null);
        setSource("fallback");
        const fallback = await fetchFallbackProducts();
        setResults(fallback);
        return;
      }

      const data = body?.data || {};
      const recs = Array.isArray(data.recommendations) ? data.recommendations : [];
      const normalized = recs.map(normalizeAiProduct).filter(Boolean) as AiRecommendation[];
      const nextSource = data.source === "ai" ? "ai" : "fallback";
      setSource(nextSource);
      setMessage(typeof data.message === "string" ? data.message : null);

      if (normalized.length === 0) {
        // No matches from AI - show fallback products with a friendly note
        const fallback = await fetchFallbackProducts();
        setResults(fallback);
        if (!data.message) {
          setMessage("No close matches found. Here are some popular products you might like.");
        }
        if (nextSource === "ai") setSource("fallback");
      } else {
        setResults(normalized);
      }
    } catch {
      setError("Something went wrong while reaching the AI recommender.");
      setSource("fallback");
      const fallback = await fetchFallbackProducts();
      setResults(fallback);
      setMessage(fallback.length > 0 ? "Here are some popular products instead." : null);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  return (
    <div className={className}>
      <div className="glass-card-strong relative overflow-hidden rounded-3xl p-6 sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-10 h-48 w-48 rounded-full bg-cyan-500/15 blur-3xl" />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-200">
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            AI-powered
          </span>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            AI Product <span className="text-gradient">Finder</span>
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            Describe what you need and we&apos;ll recommend the best matching digital products from PixelMart.
          </p>

          <form onSubmit={onSubmit} className="mt-7">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Wand2 className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-300/70" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Describe what you need..."
                  maxLength={1000}
                  className="w-full rounded-2xl border border-white/10 bg-white/[0.05] py-3.5 pl-11 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
                />
              </div>
              <motion.button
                type="submit"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={loading || !query.trim()}
                className="gradient-cta inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                {loading ? "Finding..." : "Find products"}
              </motion.button>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">Try:</span>
            {EXAMPLE_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setQuery(prompt);
                  void runSearch(prompt);
                }}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 transition hover:border-violet-400/40 hover:bg-violet-500/10 hover:text-white"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-8 rounded-2xl border border-violet-400/15 bg-white/[0.03] px-6 py-8"
            >
              <div className="flex items-center gap-4">
                <div className="relative flex h-12 w-12 items-center justify-center">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-500/30" />
                  <span className="relative inline-flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/40 to-cyan-400/30 ring-1 ring-violet-400/30">
                    <Sparkles className="h-5 w-5 text-violet-200" />
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-white">Finding the best matches for you</p>
                  <p className="mt-1 text-sm text-slate-400">Scanning the catalog and ranking recommendations...</p>
                </div>
              </div>
              <div className="mt-6 flex items-center gap-2">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-2.5 w-2.5 rounded-full bg-gradient-to-r from-violet-400 to-cyan-400"
                    style={{ animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite` }}
                  />
                ))}
                <div className="ml-3 h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className="h-full w-1/3 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400"
                    animate={{ x: ["-100%", "320%"] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {error && !loading && (
          <div className="mt-6 rounded-2xl border border-amber-400/25 bg-amber-500/10 px-5 py-4 text-sm text-amber-100">
            <span className="font-semibold">Couldn&apos;t get AI picks right now.</span>{" "}
            <span className="text-amber-200/90">{error}</span>
          </div>
        )}

        {message && !loading && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            <p className="text-sm text-slate-300">{message}</p>
          </div>
        )}

        {!loading && results.length > 0 && (
          <div className="mt-8">
            {source === "fallback" && hasSearched && !error && (
              <p className="mb-4 text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
                Popular picks from the catalog
              </p>
            )}
            <StaggerContainer className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((product) => (
                <StaggerItem key={product._id} className="h-full">
                  <div className="flex h-full flex-col">
                    <ProductCard product={product} className="flex-1" />
                    {product.reason && (
                      <div className="mt-3 rounded-2xl border border-violet-400/20 bg-violet-500/10 px-4 py-3 backdrop-blur-md">
                        <p className="flex items-start gap-2 text-xs leading-relaxed text-violet-100/90">
                          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
                          <span>
                            <span className="font-semibold text-violet-200">Why this pick: </span>
                            {product.reason}
                          </span>
                        </p>
                      </div>
                    )}
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        )}

        {!loading && hasSearched && results.length === 0 && !error && (
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-10 text-center">
            <p className="text-sm text-slate-400">No recommendations to show right now. Try a different prompt.</p>
          </div>
        )}
      </div>
    </div>
  );
}
