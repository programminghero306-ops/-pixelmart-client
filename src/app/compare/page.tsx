"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  GitCompareArrows,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { Navbar } from "@/components/Navbar";
import { addToCart } from "@/lib/cart";
import { useCompare, type CompareItem } from "@/lib/compare";
import { formatPrice } from "@/components/ProductCard";

interface DetailResponse {
  _id: string;
  name?: string;
  slug?: string;
  thumbnail?: string;
  regularPrice?: number;
  discountPrice?: number | null;
  averageRating?: number;
  ratingCount?: number;
  totalSales?: number;
  fileType?: string;
  fileSize?: number;
  tags?: string[];
  category?: string | { _id?: string; name?: string; slug?: string } | null;
  seller?: { id?: string; name?: string | null };
  sellerId?: string;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "N/A";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i += 1;
  }
  return `${value >= 10 || i === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[i]}`;
}

function effectivePrice(item: CompareItem): number {
  return typeof item.discountPrice === "number" && item.discountPrice < item.regularPrice
    ? item.discountPrice
    : item.regularPrice;
}

function BestBadge() {
  return (
    <span className="gradient-cta inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
      <Sparkles className="h-2.5 w-2.5" /> Best
    </span>
  );
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3 w-3 ${i < Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-slate-600"}`}
        />
      ))}
    </div>
  );
}

export default function ComparePage() {
  const { items, ready, remove, clear } = useCompare();
  const [details, setDetails] = useState<Record<string, CompareItem>>({});
  const [loading, setLoading] = useState(false);

  const idsKey = items.map((item) => item._id).join(",");

  useEffect(() => {
    if (!ready || items.length === 0) {
      setDetails({});
      return;
    }
    let active = true;
    setLoading(true);
    Promise.all(
      items.map(async (item) => {
        try {
          const res = await fetch(`/api/home/products/${encodeURIComponent(item._id)}`, {
            cache: "no-store",
          });
          if (!res.ok) return [item._id, null] as const;
          const body = await res.json();
          const d = body?.data as DetailResponse | undefined;
          if (!d) return [item._id, null] as const;
          const categoryName =
            typeof d.category === "object" ? d.category?.name : undefined;
          return [
            item._id,
            {
              ...item,
              name: d.name || item.name,
              slug: d.slug ?? item.slug,
              thumbnail: d.thumbnail || item.thumbnail,
              regularPrice: typeof d.regularPrice === "number" ? d.regularPrice : item.regularPrice,
              discountPrice: d.discountPrice !== undefined ? d.discountPrice : item.discountPrice,
              averageRating: d.averageRating ?? item.averageRating,
              ratingCount: d.ratingCount ?? item.ratingCount,
              totalSales: d.totalSales ?? item.totalSales,
              fileType: d.fileType || item.fileType,
              fileSize: d.fileSize ?? item.fileSize,
              tags: d.tags ?? item.tags,
              categoryName: categoryName || item.categoryName,
              sellerName: d.seller?.name || item.sellerName,
            } satisfies CompareItem,
          ] as const;
        } catch {
          return [item._id, null] as const;
        }
      }),
    )
      .then((entries) => {
        if (!active) return;
        const nextDetails: Record<string, CompareItem> = {};
        for (const [id, detail] of entries) {
          if (detail) nextDetails[id] = detail;
        }
        setDetails(nextDetails);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey, ready]);

  const products = useMemo(
    () => items.map((item) => details[item._id] || item),
    [items, details],
  );

  const { bestPrice, bestRating } = useMemo(() => {
    const prices = products.map(effectivePrice).filter((p) => Number.isFinite(p) && p > 0);
    const ratings = products
      .map((p) => Number(p.averageRating || 0))
      .filter((r) => Number.isFinite(r) && r > 0);
    return {
      bestPrice: prices.length > 1 ? Math.min(...prices) : null,
      bestRating: ratings.length > 1 ? Math.max(...ratings) : null,
    };
  }, [products]);

  const handleAddToCart = useCallback((product: CompareItem) => {
    const { added } = addToCart({
      productId: product._id,
      name: product.name,
      slug: product.slug || "",
      thumbnail: product.thumbnail,
      price: effectivePrice(product),
      regularPrice: product.regularPrice,
      sellerName: product.sellerName,
      fileType: product.fileType,
    });
    toast.success(added ? "Added to cart" : "Already in your cart");
  }, []);

  const rows: { label: string; render: (product: CompareItem) => ReactNode }[] = [
    {
      label: "Price",
      render: (p) => {
        const price = effectivePrice(p);
        const isBest = bestPrice !== null && price === bestPrice;
        const discounted =
          typeof p.discountPrice === "number" && p.discountPrice < p.regularPrice;
        return (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-extrabold text-white">{formatPrice(price)}</span>
            {discounted && (
              <span className="text-xs text-slate-500 line-through">
                {formatPrice(p.regularPrice)}
              </span>
            )}
            {isBest && <BestBadge />}
          </div>
        );
      },
    },
    {
      label: "Discount price",
      render: (p) =>
        typeof p.discountPrice === "number" ? (
          <span className="font-semibold text-cyan-200">{formatPrice(p.discountPrice)}</span>
        ) : (
          <span className="text-slate-600">—</span>
        ),
    },
    {
      label: "Regular price",
      render: (p) => <span className="text-slate-200">{formatPrice(p.regularPrice)}</span>,
    },
    {
      label: "Rating",
      render: (p) => {
        const rating = Number(p.averageRating || 0);
        const isBest = bestRating !== null && rating === bestRating && rating > 0;
        return (
          <div className="flex flex-wrap items-center gap-2">
            <RatingStars rating={rating} />
            <span className="text-sm font-semibold text-amber-200">{rating.toFixed(1)}</span>
            {typeof p.ratingCount === "number" && (
              <span className="text-xs text-slate-500">({p.ratingCount})</span>
            )}
            {isBest && <BestBadge />}
          </div>
        );
      },
    },
    {
      label: "Total sales",
      render: (p) => <span className="text-slate-200">{p.totalSales ?? 0}</span>,
    },
    {
      label: "Category",
      render: (p) => <span className="text-slate-200">{p.categoryName || "Digital Asset"}</span>,
    },
    {
      label: "File type",
      render: (p) => (
        <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-slate-200">
          {p.fileType || "N/A"}
        </span>
      ),
    },
    {
      label: "File size",
      render: (p) => <span className="text-slate-200">{formatBytes(p.fileSize)}</span>,
    },
    {
      label: "Seller",
      render: (p) => <span className="text-slate-200">{p.sellerName || "PixelMart Creator"}</span>,
    },
    {
      label: "Tags",
      render: (p) =>
        p.tags && p.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {p.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-violet-400/20 bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-medium text-violet-200"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-slate-600">—</span>
        ),
    },
  ];

  const gridColumns = `170px repeat(${Math.max(products.length, 1)}, minmax(200px, 1fr))`;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-60" />
        <div className="absolute -left-40 top-0 h-[480px] w-[480px] rounded-full bg-violet-700/20 blur-[130px]" />
        <div className="absolute right-[-120px] top-[200px] h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-[130px]" />
      </div>
      <Navbar />

      <main className="relative mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">
              Side by side
            </p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Compare <span className="text-gradient">Products</span>
            </h1>
            <p className="mt-3 text-slate-400">
              Pick up to 3 digital assets to compare pricing, ratings, and details.
            </p>
          </div>
          {ready && products.length > 0 && (
            <button
              type="button"
              onClick={clear}
              className="inline-flex w-fit items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-rose-400/35 hover:bg-rose-500/10 hover:text-rose-200"
            >
              <Trash2 className="h-4 w-4" /> Clear All
            </button>
          )}
        </motion.div>

        {!ready ? (
          <div className="glass-card mt-10 h-96 animate-pulse rounded-3xl" />
        ) : products.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card mx-auto mt-14 flex max-w-lg flex-col items-center rounded-3xl px-8 py-16 text-center"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
              <GitCompareArrows className="h-7 w-7" />
            </div>
            <h2 className="mt-6 text-xl font-bold text-white">Nothing to compare yet</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Tap Compare on any product cards to add them here, then see how they stack up side by side.
            </p>
            <Link
              href="/explore"
              className="gradient-cta mt-7 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white"
            >
              Explore Products <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card-strong mt-10 overflow-hidden rounded-3xl"
          >
            {loading && (
              <div className="border-b border-white/10 bg-violet-500/10 px-5 py-2 text-xs font-medium text-violet-200">
                Refreshing latest product details…
              </div>
            )}
            <div className="overflow-x-auto">
              <div className="min-w-max">
                {/* Header */}
                <div className="grid" style={{ gridTemplateColumns: gridColumns }}>
                  <div className="sticky left-0 z-10 flex items-end border-r border-white/10 bg-[#0b0b1e]/95 p-5 backdrop-blur-md">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-violet-300">
                        {products.length} selected
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Feature comparison</p>
                    </div>
                  </div>
                  {products.map((product) => (
                    <div
                      key={product._id}
                      className="relative border-r border-white/10 p-5 last:border-r-0"
                    >
                      <button
                        type="button"
                        onClick={() => remove(product._id)}
                        aria-label={`Remove ${product.name}`}
                        title="Remove from comparison"
                        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-400 transition hover:border-rose-400/35 hover:bg-rose-500/10 hover:text-rose-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <Link href={`/products/${product._id}`} className="block pr-8">
                        <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-violet-500/20 via-fuchsia-500/10 to-cyan-500/20">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={product.thumbnail}
                            alt={product.name}
                            className="h-full w-full object-cover transition duration-500 hover:scale-105"
                          />
                        </div>
                        <h2 className="mt-3 line-clamp-2 text-base font-bold text-white hover:text-violet-200">
                          {product.name}
                        </h2>
                      </Link>
                    </div>
                  ))}
                </div>

                {/* Spec rows */}
                {rows.map((row) => (
                  <div
                    key={row.label}
                    className="grid border-t border-white/10 transition-colors hover:bg-white/[0.025]"
                    style={{ gridTemplateColumns: gridColumns }}
                  >
                    <div className="sticky left-0 z-10 flex items-center border-r border-white/10 bg-[#0b0b1e]/95 px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-400 backdrop-blur-md">
                      {row.label}
                    </div>
                    {products.map((product) => (
                      <div
                        key={product._id}
                        className="flex items-center border-r border-white/10 px-5 py-4 text-sm last:border-r-0"
                      >
                        {row.render(product)}
                      </div>
                    ))}
                  </div>
                ))}

                {/* Actions */}
                <div
                  className="grid border-t border-white/10 bg-white/[0.02]"
                  style={{ gridTemplateColumns: gridColumns }}
                >
                  <div className="sticky left-0 z-10 flex items-center border-r border-white/10 bg-[#0b0b1e]/95 px-5 py-5 text-xs font-semibold uppercase tracking-wider text-slate-400 backdrop-blur-md">
                    Actions
                  </div>
                  {products.map((product) => (
                    <div
                      key={product._id}
                      className="flex flex-col gap-2 border-r border-white/10 p-5 last:border-r-0"
                    >
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleAddToCart(product)}
                        className="gradient-cta inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold text-white"
                      >
                        <ShoppingBag className="h-4 w-4" /> Add to Cart
                      </motion.button>
                      <Link
                        href={`/products/${product._id}`}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-violet-400/35 hover:text-white"
                      >
                        View Details <ArrowRight className="h-3.5 w-3.5 text-violet-300" />
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
