"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Star } from "lucide-react";
import { useCompare } from "@/lib/compare";
import type { ProductView } from "@/lib/home-api";
import { CompareButton } from "./CompareButton";
import { WishlistButton } from "./WishlistButton";

export type ProductCardVariant = "default" | "spotlight" | "wide" | "compact";

interface ProductCardProps {
  product: ProductView;
  badge?: string;
  showSales?: boolean;
  variant?: ProductCardVariant;
  className?: string;
}

export function formatPrice(value?: number | null): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return "$0";
  return `$${value % 1 === 0 ? value.toFixed(0) : value.toFixed(2)}`;
}

function RatingStars({ rating, count, compact = false }: { rating: number; count?: number; compact?: boolean }) {
  return (
    <div className="flex shrink-0 items-center gap-1.5" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={`${compact ? "h-3 w-3" : "h-3.5 w-3.5"} ${
              i < Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-slate-600"
            }`}
          />
        ))}
      </div>
      <span className="text-xs font-semibold text-amber-200">{rating.toFixed(1)}</span>
      {typeof count === "number" && !compact && (
        <span className="text-[11px] text-slate-500">({count})</span>
      )}
    </div>
  );
}

export function ProductCard({
  product,
  badge,
  showSales = false,
  variant = "default",
  className = "",
}: ProductCardProps) {
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice < product.regularPrice;
  const displayPrice = hasDiscount ? product.discountPrice! : product.regularPrice;
  const discountPercent = hasDiscount
    ? Math.round(((product.regularPrice - product.discountPrice!) / product.regularPrice) * 100)
    : 0;
  const rating = Number(product.averageRating || 0);
  const detailsHref = `/products/${product._id}`;
  const isSpotlight = variant === "spotlight";
  const isWide = variant === "wide";
  const isCompact = variant === "compact";
  const { isSelected } = useCompare();
  const comparing = isSelected(product._id);

  return (
    <motion.article
      layout
      whileHover={{ y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={`glass-card glass-glow group relative flex h-full overflow-hidden rounded-3xl ${
        isWide ? "flex-col lg:flex-row" : "flex-col"
      } ${
        comparing
          ? "ring-2 ring-violet-400/60 shadow-[0_0_42px_-12px_rgba(139,92,246,0.85),0_0_28px_-14px_rgba(34,211,238,0.65)]"
          : ""
      } ${className}`}
    >
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-violet-500/20 via-fuchsia-500/10 to-cyan-500/20 ${
          isWide
            ? "aspect-[16/10] lg:aspect-auto lg:w-[44%] lg:shrink-0"
            : isSpotlight
              ? "aspect-[16/10] lg:aspect-auto lg:flex-1 lg:min-h-[240px]"
              : isCompact
                ? "aspect-[16/11]"
                : "aspect-[4/3]"
        }`}
      >
        <img
          src={product.thumbnail}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070716]/85 via-[#070716]/10 to-transparent" />

        <WishlistButton productId={product._id} />

        <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5 sm:left-4 sm:top-4">
          <span className="rounded-full border border-white/15 bg-[#0a0a1c]/65 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-violet-200 backdrop-blur-md">
            {product.categoryName}
          </span>
          {badge && (
            <span className="gradient-cta rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
              {badge}
            </span>
          )}
          {hasDiscount && (
            <span className="rounded-full border border-cyan-300/30 bg-cyan-400/15 px-2.5 py-1 text-[10px] font-bold text-cyan-200 backdrop-blur-md">
              -{discountPercent}%
            </span>
          )}
        </div>

        {isSpotlight && (
          <div className="absolute bottom-4 left-4 right-4 hidden lg:block">
            <p className="line-clamp-2 text-2xl font-extrabold leading-tight text-white drop-shadow-lg">
              {product.name}
            </p>
          </div>
        )}
      </div>

      <div
        className={`flex flex-1 flex-col ${
          isSpotlight ? "p-5 sm:p-7" : isCompact ? "p-4" : "p-5"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <RatingStars rating={rating} count={product.ratingCount} compact={isCompact} />
          {showSales && typeof product.totalSales === "number" && (
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
              {product.totalSales} sales
            </span>
          )}
        </div>

        <h3
          className={`mt-3 line-clamp-2 font-bold tracking-tight text-white ${
            isSpotlight
              ? "text-xl lg:hidden"
              : isCompact
                ? "text-base"
                : isWide
                  ? "text-xl sm:text-2xl"
                  : "text-lg"
          }`}
        >
          {product.name}
        </h3>

        <p className="mt-1.5 text-xs text-slate-400">
          by <span className="font-medium text-slate-200">{product.sellerName}</span>
        </p>

        {(isSpotlight || isWide) && product.shortDescription && (
          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-400">
            {product.shortDescription}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
          <div className="flex items-baseline gap-2">
            <span
              className={`font-extrabold text-white ${
                isSpotlight || isWide ? "text-2xl" : "text-xl"
              }`}
            >
              {formatPrice(displayPrice)}
            </span>
            {hasDiscount && (
              <span className="text-sm text-slate-500 line-through">
                {formatPrice(product.regularPrice)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <CompareButton product={product} />
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              <Link
                href={detailsHref}
                className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/35 bg-violet-500/15 px-3.5 py-2 text-xs font-semibold text-violet-100 transition-colors hover:border-cyan-300/45 hover:bg-violet-500/25"
              >
                View Details
                <ArrowUpRight className="h-3.5 w-3.5 text-cyan-300" />
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function ProductCardSkeleton({ variant = "default" }: { variant?: ProductCardVariant }) {
  const isWide = variant === "wide";
  return (
    <div
      className={`glass-card flex h-full overflow-hidden rounded-3xl ${
        isWide ? "flex-col lg:flex-row" : "flex-col"
      }`}
    >
      <div
        className={`animate-pulse bg-white/[0.06] ${
          isWide ? "aspect-[16/10] lg:aspect-auto lg:w-[44%]" : "aspect-[4/3]"
        }`}
      />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="h-3 w-28 animate-pulse rounded-full bg-white/10" />
        <div className="h-5 w-4/5 animate-pulse rounded-lg bg-white/10" />
        <div className="h-3 w-32 animate-pulse rounded-full bg-white/[0.07]" />
        <div className="mt-auto flex items-center justify-between pt-5">
          <div className="h-7 w-16 animate-pulse rounded-lg bg-white/10" />
          <div className="h-9 w-28 animate-pulse rounded-xl bg-white/10" />
        </div>
      </div>
    </div>
  );
}
