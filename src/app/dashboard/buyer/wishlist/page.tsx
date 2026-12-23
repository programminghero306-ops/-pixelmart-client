"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Heart, ShoppingCart, Star, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import BuyerShell from "../BuyerShell";
import { WishlistButton } from "@/components/WishlistButton";
import { formatPrice } from "@/components/ProductCard";
import { addToCart } from "@/lib/cart";
import { useWishlist } from "@/lib/wishlist";

type WishlistProduct = {
  _id: string;
  name: string;
  slug: string;
  thumbnail: string;
  shortDescription?: string;
  fileType?: string;
  regularPrice: number;
  discountPrice?: number | null;
  averageRating?: number;
  ratingCount?: number;
  category?: { _id?: string; name?: string; slug?: string } | string | null;
  seller?: { id?: string; name?: string | null };
};

function effectivePrice(p: WishlistProduct) {
  return typeof p.discountPrice === "number" && p.discountPrice < p.regularPrice
    ? p.discountPrice
    : p.regularPrice;
}

export default function BuyerWishlistPage() {
  const { wishlist, loading: wishlistLoading, toggle } = useWishlist();
  const [products, setProducts] = useState<WishlistProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const idsKey = wishlist.join(",");

  useEffect(() => {
    if (wishlistLoading) return;
    const ids = idsKey ? idsKey.split(",").filter(Boolean) : [];
    if (ids.length === 0) {
      setProducts([]);
      setLoading(false);
      setError(null);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const results = await Promise.all(
          ids.map(async (id) => {
            const res = await fetch(`/api/home/products/${encodeURIComponent(id)}`, { cache: "no-store" });
            const body = await res.json().catch(() => ({}));
            if (res.status === 404) return null;
            if (!res.ok) throw new Error(body?.message || "Failed to load wishlist products");
            return (body?.data || null) as WishlistProduct | null;
          }),
        );
        if (!active) return;
        setProducts(results.filter((p): p is WishlistProduct => !!p && !!p._id));
      } catch (e: unknown) {
        if (active) setError(e instanceof Error ? e.message : "Failed to load wishlist products.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => { active = false; };
  }, [idsKey, wishlistLoading]);

  const handleAddToCart = (p: WishlistProduct) => {
    const { added } = addToCart({
      productId: p._id,
      name: p.name,
      slug: p.slug,
      thumbnail: p.thumbnail,
      price: effectivePrice(p),
      regularPrice: p.regularPrice,
      sellerName: p.seller?.name || "PixelMart Creator",
      fileType: p.fileType,
    });
    toast.success(added ? "Added to cart" : "Already in your cart");
  };

  const handleRemove = async (p: WishlistProduct) => {
    const result = await toggle(p._id);
    if (result === false) {
      setProducts((prev) => prev.filter((item) => item._id !== p._id));
    }
  };

  return (
    <BuyerShell title="Wishlist">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-slate-400">Your saved digital assets, ready to pick up whenever you are.</p>
      </motion.div>

      {error && (
        <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-card overflow-hidden rounded-3xl">
              <div className="aspect-[4/3] animate-pulse bg-white/[0.06]" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-4/5 animate-pulse rounded-lg bg-white/10" />
                <div className="h-3 w-32 animate-pulse rounded-full bg-white/[0.07]" />
                <div className="h-9 w-full animate-pulse rounded-xl bg-white/10" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-8 glass-card flex flex-col items-center rounded-3xl px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-fuchsia-500/15 text-fuchsia-200 ring-1 ring-fuchsia-400/25">
            <Heart className="h-7 w-7" />
          </div>
          <h2 className="mt-5 text-xl font-bold text-white">Your wishlist is empty</h2>
          <p className="mt-2 max-w-sm text-sm text-slate-400">
            Tap the heart on any product to save it here for later.
          </p>
          <Link href="/explore" className="gradient-cta mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white">
            Explore Products <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p, i) => {
            const hasDiscount = typeof p.discountPrice === "number" && p.discountPrice < p.regularPrice;
            const categoryName = typeof p.category === "object" ? p.category?.name : undefined;
            return (
              <motion.article
                key={p._id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="glass-card glass-glow group flex h-full flex-col overflow-hidden rounded-3xl"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-violet-500/20 via-fuchsia-500/10 to-cyan-500/20">
                  <img
                    src={p.thumbnail}
                    alt={p.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070716]/80 via-transparent to-transparent" />
                  <WishlistButton productId={p._id} />
                  {categoryName && (
                    <span className="absolute left-3.5 top-3.5 rounded-full border border-white/15 bg-[#0a0a1c]/65 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-violet-200 backdrop-blur-md">
                      {categoryName}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-1.5">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span className="text-xs font-semibold text-amber-200">{(p.averageRating || 0).toFixed(1)}</span>
                    <span className="text-[11px] text-slate-500">({p.ratingCount || 0})</span>
                  </div>

                  <Link href={`/products/${p._id}`} className="mt-2 line-clamp-2 text-lg font-bold tracking-tight text-white transition hover:text-violet-200">
                    {p.name}
                  </Link>
                  <p className="mt-1 text-xs text-slate-400">
                    by <span className="font-medium text-slate-200">{p.seller?.name || "PixelMart Creator"}</span>
                  </p>
                  {p.shortDescription && (
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-400">{p.shortDescription}</p>
                  )}

                  <div className="mt-auto pt-5">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-extrabold text-white">{formatPrice(effectivePrice(p))}</span>
                      {hasDiscount && (
                        <span className="text-sm text-slate-500 line-through">{formatPrice(p.regularPrice)}</span>
                      )}
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(p)}
                        className="gradient-cta inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-white"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" /> Add to Cart
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(p)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-red-400/30 hover:bg-red-500/10 hover:text-red-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </BuyerShell>
  );
}
