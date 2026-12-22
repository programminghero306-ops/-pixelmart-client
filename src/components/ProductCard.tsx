"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Star, ArrowUpRight } from "lucide-react";
import type { ProductView } from "@/lib/home-api";

interface ProductCardProps {
  product: ProductView;
  badge?: string;
  showSales?: boolean;
}

export function formatPrice(value?: number | null): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return "$0";
  return `$${value % 1 === 0 ? value.toFixed(0) : value.toFixed(2)}`;
}

export function ProductCard({ product, badge, showSales = false }: ProductCardProps) {
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice < product.regularPrice;
  const displayPrice = hasDiscount ? product.discountPrice! : product.regularPrice;
  const discountPercent = hasDiscount
    ? Math.round(((product.regularPrice - product.discountPrice!) / product.regularPrice) * 100)
    : 0;
  const rating = Number(product.averageRating || 0);
  const detailsHref = `/products/${product._id}`;

  return (
    <motion.article
      whileHover={{ y: -5 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
        <img
          src={product.thumbnail}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {badge && (
            <span className="rounded-full bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              {badge}
            </span>
          )}
          {hasDiscount && (
            <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              -{discountPercent}%
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
          <span className="truncate font-medium uppercase tracking-wide text-indigo-600">
            {product.categoryName}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-amber-500">
            <Star className="h-3.5 w-3.5 fill-amber-400" />
            <span className="font-semibold text-gray-800">{rating.toFixed(1)}</span>
            {typeof product.ratingCount === "number" && (
              <span className="text-gray-400">({product.ratingCount})</span>
            )}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-2 text-base font-semibold text-gray-900">
          {product.name}
        </h3>

        <p className="mt-1 text-xs text-gray-500">
          by <span className="font-medium text-gray-700">{product.sellerName}</span>
        </p>

        {showSales && typeof product.totalSales === "number" && (
          <p className="mt-1 text-xs text-gray-500">{product.totalSales} sales</p>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-lg font-bold text-gray-900">{formatPrice(displayPrice)}</span>
            {hasDiscount && (
              <span className="text-sm text-gray-400 line-through">
                {formatPrice(product.regularPrice)}
              </span>
            )}
          </div>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Link
              href={detailsHref}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              View Details
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </motion.div>
        </div>
      </div>
    </motion.article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="aspect-[4/3] animate-pulse bg-gray-200" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-24 animate-pulse rounded bg-gray-200" />
        <div className="h-5 w-full animate-pulse rounded bg-gray-200" />
        <div className="h-3 w-32 animate-pulse rounded bg-gray-200" />
        <div className="flex justify-between pt-3">
          <div className="h-6 w-16 animate-pulse rounded bg-gray-200" />
          <div className="h-7 w-24 animate-pulse rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );
}
