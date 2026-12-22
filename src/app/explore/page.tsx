"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  X,
  XCircle,
} from "lucide-react";
import {
  ProductCard,
  ProductCardSkeleton,
} from "@/components/ProductCard";
import { StaggerContainer, StaggerItem } from "@/components/SectionReveal";
import type { Category, ProductView } from "@/lib/home-api";

interface ProductsMeta {
  total: number;
  page: number;
  totalPages: number;
  limit: number;
}

interface ApiProductRaw {
  _id: string;
  name: string;
  slug: string;
  category?: string | { _id?: string; name?: string; slug?: string } | null;
  shortDescription?: string;
  thumbnail: string;
  fileType?: string;
  regularPrice: number;
  discountPrice?: number | null;
  averageRating?: number;
  ratingCount?: number;
  totalSales?: number;
  tags?: string[];
  sellerId?: string;
  createdAt?: string;
  seller?: { id?: string; name?: string | null };
}

const SORT_OPTIONS = [
  { value: "newest", label: "Recently added" },
  { value: "best-selling", label: "Best selling" },
  { value: "price-low", label: "Price: low to high" },
  { value: "price-high", label: "Price: high to low" },
];

const RATING_OPTIONS = [
  { value: "", label: "Any rating" },
  { value: "4", label: "4+ stars" },
  { value: "4.5", label: "4.5+ stars" },
  { value: "3", label: "3+ stars" },
];

const FILE_TYPE_OPTIONS = [
  { value: "", label: "All file types" },
  { value: "zip", label: "ZIP" },
  { value: "fig", label: "Figma (.fig)" },
  { value: "pdf", label: "PDF" },
  { value: "psd", label: "PSD" },
  { value: "ai", label: "AI" },
];

function apiUrl(path: string) {
  const clean = path.replace(/^\/+/, "");
  return `/api/home/${clean}`;
}

function isObjectId(value: string) {
  return /^[a-fA-F0-9]{24}$/.test(value);
}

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

function decorateProduct(
  product: ApiProductRaw,
  categoryNames: Map<string, string>,
  categorySlugs: Map<string, string>,
): ProductView {
  const cat = product.category;
  const inlineName = typeof cat === "object" && cat?.name ? cat.name : undefined;
  const inlineSlug = typeof cat === "object" && cat?.slug ? cat.slug : undefined;
  const key = typeof cat === "string" ? cat : cat?._id || "";
  return {
    ...product,
    categoryName: inlineName || categoryNames.get(key) || "Digital Asset",
    categorySlug: inlineSlug || categorySlugs.get(key),
    sellerName: product.seller?.name || prettySellerName(product.sellerId),
  };
}

function AmbientBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="ambient-grid absolute inset-0 opacity-60" />
      <div className="absolute -left-40 top-0 h-[480px] w-[480px] rounded-full bg-violet-700/20 blur-[130px]" />
      <div className="absolute right-[-120px] top-[200px] h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-[130px]" />
      <div className="absolute left-[35%] top-[700px] h-[500px] w-[500px] rounded-full bg-fuchsia-600/10 blur-[150px]" />
    </div>
  );
}

function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060612]/70 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-white">
          <span className="gradient-cta flex h-9 w-9 items-center justify-center rounded-xl">
            <Sparkles className="h-5 w-5 text-white" />
          </span>
          Pixel<span className="text-gradient">Mart</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex">
          <Link href="/explore" className="text-white">Explore</Link>
          <Link href="/#featured-creators" className="transition-colors hover:text-white">Creators</Link>
          <Link href="/#how-it-works" className="transition-colors hover:text-white">How It Works</Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm font-semibold text-slate-200 transition-colors hover:text-white">
            Log in
          </Link>
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
            <Link href="/register" className="gradient-cta rounded-xl px-4 py-2 text-sm font-semibold text-white">
              Get Started
            </Link>
          </motion.div>
        </div>
      </div>
    </header>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">{children}</label>;
}

function inputClass(extra = "") {
  return `w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20 ${extra}`;
}

function selectClass() {
  return "w-full appearance-none rounded-xl border border-white/10 bg-[#13132b] px-3.5 py-2.5 pr-9 text-sm text-white outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20";
}

function ExplorePageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams.toString();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<ProductView[]>([]);
  const [meta, setMeta] = useState<ProductsMeta>({ total: 0, page: 1, totalPages: 1, limit: 12 });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Local draft for text/number inputs (debounced into URL)
  const [searchDraft, setSearchDraft] = useState(searchParams.get("search") || "");
  const [minDraft, setMinDraft] = useState(searchParams.get("minPrice") || "");
  const [maxDraft, setMaxDraft] = useState(searchParams.get("maxPrice") || "");
  const debounceRef = useRef<number | null>(null);

  // Sync drafts when URL changes externally (back/forward, chip removal)
  useEffect(() => {
    const sp = new URLSearchParams(searchParamsString);
    setSearchDraft(sp.get("search") || "");
    setMinDraft(sp.get("minPrice") || "");
    setMaxDraft(sp.get("maxPrice") || "");
  }, [searchParamsString]);

  // Fetch categories once
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(apiUrl("categories"), { cache: "no-store" });
        const body = await res.json();
        if (active && Array.isArray(body.data)) {
          setCategories(body.data.filter((c: Category) => c.isActive !== false));
        }
      } catch {
        /* categories optional for grid */
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const categoryNames = useMemo(() => new Map(categories.map((c) => [c._id, c.name])), [categories]);
  const categorySlugs = useMemo(() => new Map(categories.map((c) => [c._id, c.slug])), [categories]);
  const categoryBySlug = useMemo(() => new Map(categories.map((c) => [c.slug, c])), [categories]);
  const categoryById = useMemo(() => new Map(categories.map((c) => [c._id, c])), [categories]);

  const updateParams = (updates: Record<string, string | null>, resetPage = true) => {
    const sp = new URLSearchParams(searchParamsString);
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") sp.delete(key);
      else sp.set(key, value);
    }
    if (resetPage && !("page" in updates)) sp.delete("page");
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const scheduleTextUpdate = (key: "search" | "minPrice" | "maxPrice", value: string) => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      updateParams({ [key]: value.trim() || null });
    }, 400);
  };

  // Fetch products whenever URL params or categories resolve
  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      setFetchError(false);
      const sp = new URLSearchParams(searchParamsString);

      // Resolve category slug to id for backend
      const catParam = sp.get("category") || "";
      let categoryId = "";
      if (catParam) {
        if (isObjectId(catParam)) {
          categoryId = catParam;
        } else {
          const match = categoryBySlug.get(catParam);
          if (match) categoryId = match._id;
          else if (categories.length > 0) {
            // Unknown slug - don't send invalid id to backend; show no match
            if (active) {
              setProducts([]);
              setMeta({ total: 0, page: 1, totalPages: 1, limit: 12 });
              setLoading(false);
            }
            return;
          } else {
            // Categories not loaded yet; wait for them (effect will rerun).
            return;
          }
        }
      }

      const qs = new URLSearchParams();
      const search = sp.get("search")?.trim();
      const minPrice = sp.get("minPrice")?.trim();
      const maxPrice = sp.get("maxPrice")?.trim();
      const rating = sp.get("rating")?.trim();
      const fileType = sp.get("fileType")?.trim();
      const sort = sp.get("sort")?.trim();
      const page = sp.get("page")?.trim();

      if (search) qs.set("search", search);
      if (categoryId) qs.set("category", categoryId);
      if (minPrice) qs.set("minPrice", minPrice);
      if (maxPrice) qs.set("maxPrice", maxPrice);
      if (rating) qs.set("rating", rating);
      if (fileType) qs.set("fileType", fileType);
      if (sort) qs.set("sort", sort);
      if (page) qs.set("page", page);
      qs.set("limit", "12");

      try {
        const res = await fetch(apiUrl(`products?${qs.toString()}`), { cache: "no-store" });
        const body = (await res.json()) as {
          success?: boolean;
          data?: ApiProductRaw[];
          meta?: Partial<ProductsMeta>;
          message?: string;
        };
        if (!active) return;
        if (!res.ok || !Array.isArray(body.data)) {
          setFetchError(true);
          setProducts([]);
          setMeta({ total: 0, page: 1, totalPages: 1, limit: 12 });
        } else {
          setProducts(body.data.map((p) => decorateProduct(p, categoryNames, categorySlugs)));
          setMeta({
            total: Number(body.meta?.total) || 0,
            page: Number(body.meta?.page) || 1,
            totalPages: Number(body.meta?.totalPages) || 1,
            limit: Number(body.meta?.limit) || 12,
          });
        }
      } catch {
        if (!active) return;
        setFetchError(true);
        setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    run();
    return () => {
      active = false;
    };
  }, [searchParamsString, categories, categoryBySlug, categoryNames, categorySlugs, reloadKey]);

  const activeFilters = useMemo(() => {
    const sp = new URLSearchParams(searchParamsString);
    const chips: { key: string; label: string; onRemove: () => void }[] = [];
    const search = sp.get("search");
    const category = sp.get("category");
    const minPrice = sp.get("minPrice");
    const maxPrice = sp.get("maxPrice");
    const rating = sp.get("rating");
    const fileType = sp.get("fileType");
    const sort = sp.get("sort");

    if (search) chips.push({ key: "search", label: `Search: ${search}`, onRemove: () => updateParams({ search: null }) });
    if (category) {
      const cat = isObjectId(category) ? categoryById.get(category) : categoryBySlug.get(category);
      chips.push({ key: "category", label: `Category: ${cat?.name || category}`, onRemove: () => updateParams({ category: null }) });
    }
    if (minPrice) chips.push({ key: "minPrice", label: `Min: $${minPrice}`, onRemove: () => updateParams({ minPrice: null }) });
    if (maxPrice) chips.push({ key: "maxPrice", label: `Max: $${maxPrice}`, onRemove: () => updateParams({ maxPrice: null }) });
    if (rating) chips.push({ key: "rating", label: `${rating}+ stars`, onRemove: () => updateParams({ rating: null }) });
    if (fileType) chips.push({ key: "fileType", label: `Type: ${fileType.toUpperCase()}`, onRemove: () => updateParams({ fileType: null }) });
    if (sort && sort !== "newest") {
      const opt = SORT_OPTIONS.find((o) => o.value === sort);
      chips.push({ key: "sort", label: `Sort: ${opt?.label || sort}`, onRemove: () => updateParams({ sort: null }) });
    }
    return chips;
  }, [searchParamsString, categoryById, categoryBySlug]); // eslint-disable-line react-hooks/exhaustive-deps

  const clearAll = () => router.replace(pathname, { scroll: false });

  const currentCategory = searchParams.get("category") || "";
  const currentSort = searchParams.get("sort") || "newest";
  const currentRating = searchParams.get("rating") || "";
  const currentFileType = searchParams.get("fileType") || "";

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const total = meta.totalPages;
    const current = meta.page;
    const start = Math.max(1, current - 2);
    const end = Math.min(total, start + 4);
    const realStart = Math.max(1, end - 4);
    for (let i = realStart; i <= end; i += 1) pages.push(i);
    return pages;
  }, [meta.page, meta.totalPages]);

  const goToPage = (page: number) => {
    if (page < 1 || page > meta.totalPages) return;
    updateParams({ page: String(page) }, false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
        <AmbientBackground />
        <Navbar />

        <main className="relative mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8 lg:pt-14">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-200">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#22d3ee]" />
              Marketplace
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Explore <span className="text-gradient">Products</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
              Discover premium templates, UI kits, e-books, graphics, and source code from independent creators.
            </p>
            <div className="mt-5 flex items-center gap-3 text-sm text-slate-400">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
                <Tag className="h-3.5 w-3.5 text-cyan-300" />
                <span className="font-semibold text-white">{loading ? "…" : meta.total}</span>
                {meta.total === 1 ? "product" : "products"}
              </span>
              {activeFilters.length > 0 && (
                <span className="text-slate-500">with active filters</span>
              )}
            </div>
          </motion.div>

          {/* Sticky filter bar */}
          <div className="sticky top-[73px] z-30 mt-10">
            <div className="glass-card-strong rounded-3xl p-4 shadow-2xl shadow-black/30 sm:p-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
                {/* Search */}
                <div className="xl:col-span-4">
                  <FieldLabel>Search</FieldLabel>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-300/70" />
                    <input
                      type="search"
                      value={searchDraft}
                      onChange={(e) => {
                        const v = e.target.value;
                        setSearchDraft(v);
                        scheduleTextUpdate("search", v);
                      }}
                      placeholder="Name, creator, software, asset type..."
                      className={inputClass("pl-10 pr-10")}
                    />
                    {searchDraft && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchDraft("");
                          updateParams({ search: null });
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                        aria-label="Clear search"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Category */}
                <div className="xl:col-span-2">
                  <FieldLabel>Category</FieldLabel>
                  <div className="relative">
                    <select
                      value={currentCategory}
                      onChange={(e) => updateParams({ category: e.target.value || null })}
                      className={selectClass()}
                    >
                      <option value="">All categories</option>
                      {categories.map((c) => (
                        <option key={c._id} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                {/* Price min/max */}
                <div className="xl:col-span-2">
                  <FieldLabel>Price range</FieldLabel>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={minDraft}
                      onChange={(e) => {
                        setMinDraft(e.target.value);
                        scheduleTextUpdate("minPrice", e.target.value);
                      }}
                      placeholder="Min"
                      className={inputClass()}
                    />
                    <span className="text-slate-600">–</span>
                    <input
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={maxDraft}
                      onChange={(e) => {
                        setMaxDraft(e.target.value);
                        scheduleTextUpdate("maxPrice", e.target.value);
                      }}
                      placeholder="Max"
                      className={inputClass()}
                    />
                  </div>
                </div>

                {/* Rating */}
                <div className="xl:col-span-1">
                  <FieldLabel>Rating</FieldLabel>
                  <div className="relative">
                    <select
                      value={currentRating}
                      onChange={(e) => updateParams({ rating: e.target.value || null })}
                      className={selectClass()}
                    >
                      {RATING_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                {/* File type */}
                <div className="xl:col-span-1">
                  <FieldLabel>File type</FieldLabel>
                  <div className="relative">
                    <select
                      value={currentFileType}
                      onChange={(e) => updateParams({ fileType: e.target.value || null })}
                      className={selectClass()}
                    >
                      {FILE_TYPE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                {/* Sort */}
                <div className="xl:col-span-2">
                  <FieldLabel>Sort by</FieldLabel>
                  <div className="relative">
                    <select
                      value={currentSort}
                      onChange={(e) => updateParams({ sort: e.target.value || null })}
                      className={selectClass()}
                    >
                      {SORT_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>
              </div>

              {/* Active filter chips */}
              <AnimatePresence>
                {activeFilters.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4"
                  >
                    <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Active:
                    </span>
                    {activeFilters.map((chip) => (
                      <motion.button
                        key={chip.key}
                        type="button"
                        layout
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        onClick={chip.onRemove}
                        className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-gradient-to-r from-violet-500/20 to-cyan-500/10 px-3 py-1.5 text-xs font-medium text-violet-100 transition hover:border-violet-300/50 hover:from-violet-500/30"
                      >
                        {chip.label}
                        <X className="h-3 w-3 text-cyan-300" />
                      </motion.button>
                    ))}
                    <button
                      type="button"
                      onClick={clearAll}
                      className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Clear all
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Results */}
          <div className="mt-10">
            <div className="mb-6 flex items-center justify-between gap-4">
              <p className="text-sm text-slate-400">
                {loading ? (
                  "Loading products..."
                ) : (
                  <>
                    Showing{" "}
                    <span className="font-semibold text-white">{products.length}</span> of{" "}
                    <span className="font-semibold text-white">{meta.total}</span> products
                    {meta.totalPages > 1 && (
                      <span className="text-slate-500"> · Page {meta.page} of {meta.totalPages}</span>
                    )}
                  </>
                )}
              </p>
            </div>

            {fetchError && !loading && (
              <div className="glass-card mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">
                <span>Could not load products. Please try again.</span>
                <button
                  type="button"
                  onClick={() => setReloadKey((k) => k + 1)}
                  className="rounded-xl border border-amber-300/40 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold hover:bg-amber-400/20"
                >
                  Retry
                </button>
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))}
              </div>
            ) : products.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card mx-auto flex max-w-lg flex-col items-center rounded-3xl px-8 py-16 text-center"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
                  <Filter className="h-7 w-7" />
                </div>
                <h2 className="mt-6 text-xl font-bold text-white">No products found</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  We couldn&apos;t find any products matching your filters. Try broadening your search or clearing filters.
                </p>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={clearAll}
                  className="gradient-cta mt-7 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white"
                >
                  <XCircle className="h-4 w-4" />
                  Clear filters
                </motion.button>
              </motion.div>
            ) : (
              <StaggerContainer key={searchParamsString} className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {products.map((product) => (
                  <StaggerItem key={product._id}>
                    <ProductCard product={product} />
                  </StaggerItem>
                ))}
              </StaggerContainer>
            )}

            {/* Pagination */}
            {!loading && meta.totalPages > 1 && (
              <div className="mt-12 flex flex-col items-center justify-between gap-4 sm:flex-row">
                <p className="text-sm text-slate-500">
                  Page <span className="text-slate-200">{meta.page}</span> of{" "}
                  <span className="text-slate-200">{meta.totalPages}</span>
                </p>
                <div className="flex items-center gap-2">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => goToPage(meta.page - 1)}
                    disabled={meta.page <= 1}
                    className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden sm:inline">Prev</span>
                  </motion.button>

                  {pageNumbers[0] > 1 && (
                    <>
                      <PageButton page={1} current={meta.page} onClick={goToPage} />
                      {pageNumbers[0] > 2 && <span className="px-1 text-slate-600">…</span>}
                    </>
                  )}

                  {pageNumbers.map((p) => (
                    <PageButton key={p} page={p} current={meta.page} onClick={goToPage} />
                  ))}

                  {pageNumbers[pageNumbers.length - 1] < meta.totalPages && (
                    <>
                      {pageNumbers[pageNumbers.length - 1] < meta.totalPages - 1 && (
                        <span className="px-1 text-slate-600">…</span>
                      )}
                      <PageButton page={meta.totalPages} current={meta.page} onClick={goToPage} />
                    </>
                  )}

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => goToPage(meta.page + 1)}
                    disabled={meta.page >= meta.totalPages}
                    className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </motion.button>
                </div>
              </div>
            )}
          </div>
        </main>

        <footer className="relative border-t border-white/10 bg-[#050510]/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-400 sm:flex-row sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 font-bold text-white">
              <span className="gradient-cta flex h-7 w-7 items-center justify-center rounded-lg">
                <Sparkles className="h-3.5 w-3.5 text-white" />
              </span>
              Pixel<span className="text-gradient">Mart</span>
            </div>
            <p>© {new Date().getFullYear()} PixelMart. Digital products by creators, for creators.</p>
            <div className="flex items-center gap-5">
              <Link href="/" className="transition-colors hover:text-white">Home</Link>
              <Link href="/explore" className="transition-colors hover:text-white">Explore</Link>
              <Link href="/login" className="transition-colors hover:text-white">Log in</Link>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

function PageButton({
  page,
  current,
  onClick,
}: {
  page: number;
  current: number;
  onClick: (p: number) => void;
}) {
  const active = page === current;
  return (
    <motion.button
      type="button"
      whileHover={{ scale: active ? 1 : 1.06 }}
      whileTap={{ scale: 0.96 }}
      onClick={() => onClick(page)}
      className={`h-10 min-w-[2.5rem] rounded-xl px-3 text-sm font-semibold transition ${
        active
          ? "gradient-cta text-white"
          : "glass-card text-slate-300 hover:border-violet-400/40 hover:text-white"
      }`}
      aria-current={active ? "page" : undefined}
    >
      {page}
    </motion.button>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050510] text-slate-100">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="h-10 w-64 animate-pulse rounded-xl bg-white/10" />
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="glass-card h-80 animate-pulse rounded-3xl" />
              ))}
            </div>
          </div>
        </div>
      }
    >
      <ExplorePageContent />
    </Suspense>
  );
}
