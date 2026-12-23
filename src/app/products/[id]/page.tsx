"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Calendar,
  ChevronRight,
  Download,
  FileType2,
  HardDrive,
  Loader2,
  Package,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import { Navbar } from "@/components/Navbar";
import { ProductCard, ProductCardSkeleton } from "@/components/ProductCard";
import { WishlistButton } from "@/components/WishlistButton";
import { StaggerContainer, StaggerItem } from "@/components/SectionReveal";
import { useSession } from "@/lib/auth-client";
import { addToCart } from "@/lib/cart";
import type { ProductView } from "@/lib/home-api";

function getProductPrice(product: { regularPrice: number; discountPrice?: number | null }) {
  return typeof product.discountPrice === "number" && product.discountPrice < product.regularPrice
    ? product.discountPrice
    : product.regularPrice;
}

interface ProductDetail {
  _id: string;
  name: string;
  slug: string;
  category?: { _id?: string; name?: string; slug?: string } | string | null;
  shortDescription?: string;
  fullDescription?: string;
  thumbnail: string;
  previewImages?: string[];
  fileType?: string;
  fileSize?: number;
  regularPrice: number;
  discountPrice?: number | null;
  averageRating?: number;
  ratingCount?: number;
  totalSales?: number;
  tags?: string[];
  updatedAt?: string;
  createdAt?: string;
  seller?: { id?: string; name?: string | null };
  sellerId?: string;
}

interface ReviewItem {
  _id: string;
  buyerId: string;
  reviewerName?: string;
  rating: number;
  comment: string;
  createdAt?: string;
  date?: string;
}

function apiUrl(path: string) {
  return `/api/home/${path.replace(/^\/+/, "")}`;
}

function formatBytes(bytes?: number) {
  if (!bytes || bytes <= 0) return "N/A";
  const units = ["B", "KB", "MB", "GB"];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v >= 10 || i === 0 ? v.toFixed(0) : v.toFixed(1)} ${units[i]}`;
}

function formatDate(value?: string) {
  if (!value) return "N/A";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "N/A";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function Stars({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) {
  const cls = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => {
        const filled = i + 1 <= Math.round(rating);
        return <Star key={i} className={`${cls} ${filled ? "fill-amber-400 text-amber-400" : "fill-transparent text-slate-600"}`} />;
      })}
    </div>
  );
}

function AmbientBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="ambient-grid absolute inset-0 opacity-60" />
      <div className="absolute -left-40 top-0 h-[480px] w-[480px] rounded-full bg-violet-700/20 blur-[130px]" />
      <div className="absolute right-[-120px] top-[260px] h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-[130px]" />
    </div>
  );
}

export default function ProductDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();
  const { data: session } = useSession();
  const sessionUser = session?.user as { id?: string; role?: string; name?: string } | undefined;

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [related, setRelated] = useState<ProductView[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewsMeta, setReviewsMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [myReviewId, setMyReviewId] = useState<string | null>(null);

  const fetchReviews = async (productId: string) => {
    try {
      const res = await fetch(apiUrl(`reviews/product/${productId}?limit=20`), { cache: "no-store" });
      const body = await res.json();
      const list = Array.isArray(body.data) ? (body.data as ReviewItem[]) : [];
      setReviews(list);
      setReviewsMeta({
        total: Number(body.meta?.total) || list.length,
        page: Number(body.meta?.page) || 1,
        totalPages: Number(body.meta?.totalPages) || 1,
      });
      if (sessionUser?.id) {
        const mine = list.find((r) => r.buyerId === sessionUser.id);
        if (mine) {
          setMyReviewId(mine._id);
          setRating(mine.rating);
          setComment(mine.comment);
        } else {
          setMyReviewId(null);
        }
      }
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(apiUrl(`products/${id}`), { cache: "no-store" });
        const body = await res.json();
        if (!res.ok || !body?.data) {
          throw new Error(body?.message || "Product not found");
        }
        if (!active) return;
        const p = body.data as ProductDetail;
        setProduct(p);
        setActiveImage(0);

        // related by same category
        const catId = typeof p.category === "object" ? p.category?._id : p.category;
        if (catId) {
          const relRes = await fetch(apiUrl(`products?category=${catId}&limit=4`), { cache: "no-store" });
          const relBody = await relRes.json();
          const rel = Array.isArray(relBody.data) ? (relBody.data as ProductDetail[]) : [];
          if (active) {
            setRelated(
              rel
                .filter((r) => r._id !== p._id)
                .slice(0, 4)
                .map((r) => ({
                  ...(r as unknown as ProductView),
                  categoryName:
                    (typeof r.category === "object" ? r.category?.name : undefined) || "Digital Asset",
                  categorySlug: typeof r.category === "object" ? r.category?.slug : undefined,
                  sellerName: r.seller?.name || "PixelMart Creator",
                })),
            );
          }
        }

        await fetchReviews(p._id);
      } catch (e: unknown) {
        if (active) setError(e instanceof Error ? e.message : "Failed to load product");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const images = useMemo(() => {
    if (!product) return [];
    const all = [product.thumbnail, ...(product.previewImages || [])].filter(Boolean) as string[];
    return Array.from(new Set(all));
  }, [product]);

  const categoryName = typeof product?.category === "object" ? product?.category?.name : "Digital Asset";
  const categorySlug = typeof product?.category === "object" ? product?.category?.slug : undefined;
  const sellerName = product?.seller?.name || "PixelMart Creator";
  const effectivePrice = product ? getProductPrice(product as unknown as ProductView) : 0;
  const hasDiscount = !!(product && typeof product.discountPrice === "number" && product.discountPrice < product.regularPrice);
  const discountPct = hasDiscount && product ? Math.round(((product.regularPrice - (product.discountPrice as number)) / product.regularPrice) * 100) : 0;

  const ensureAuth = (action: "cart" | "buy") => {
    if (!sessionUser) {
      const callback = `/products/${id}${action === "buy" ? "?buy=1" : ""}`;
      router.push(`/login?callbackUrl=${encodeURIComponent(callback)}`);
      return false;
    }
    return true;
  };

  const handleAddToCart = () => {
    if (!product) return;
    const { added } = addToCart({
      productId: product._id,
      name: product.name,
      slug: product.slug,
      thumbnail: product.thumbnail,
      price: effectivePrice,
      regularPrice: product.regularPrice,
      sellerName,
      fileType: product.fileType,
    });
    toast.success(added ? "Added to cart" : "Already in your cart");
  };

  const handleBuyNow = () => {
    if (!product) return;
    if (!ensureAuth("buy")) return;
    addToCart({
      productId: product._id,
      name: product.name,
      slug: product.slug,
      thumbnail: product.thumbnail,
      price: effectivePrice,
      regularPrice: product.regularPrice,
      sellerName,
      fileType: product.fileType,
    });
    router.push(`/checkout?product=${encodeURIComponent(product._id)}`);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!sessionUser) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/products/${product._id}`)}`);
      return;
    }
    if (!comment.trim()) { toast.error("Please write a comment"); return; }
    setSubmittingReview(true);
    try {
      const tokenRes = await fetch("/api/auth/token", { credentials: "include" });
      const tokenBody = await tokenRes.json().catch(() => ({}));
      const token = tokenBody?.token;
      if (!token) {
        toast.error("Please log in again to continue.");
        router.push(`/login?callbackUrl=${encodeURIComponent(`/products/${product._id}`)}`);
        return;
      }
      const isUpdate = !!myReviewId;
      const res = await fetch(apiUrl(isUpdate ? `reviews/${myReviewId}` : "reviews"), {
        method: isUpdate ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(isUpdate ? { rating, comment } : { productId: product._id, rating, comment }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errDetail = body?.message || body?.error || JSON.stringify(body) || `HTTP error ${res.status}`;
        console.error("Review submission error:", errDetail, "Status:", res.status);
        toast.error(errDetail);
        return;
      }
      toast.success(isUpdate ? "Review updated" : "Review submitted");
      await fetchReviews(product._id);
      // refresh product for updated rating
      const pRes = await fetch(apiUrl(`products/${product._id}`), { cache: "no-store" });
      const pBody = await pRes.json().catch(() => null);
      if (pRes.ok && pBody?.data) setProduct(pBody.data);
    } catch {
      toast.error("Could not submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async () => {
    if (!product || !myReviewId) return;
    if (!confirm("Delete your review?")) return;
    try {
      const tokenRes = await fetch("/api/auth/token", { credentials: "include" });
      const tokenBody = await tokenRes.json().catch(() => ({}));
      const token = tokenBody?.token;
      if (!token) { toast.error("Please log in again."); return; }
      const res = await fetch(apiUrl(`reviews/${myReviewId}`), {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errDetail = body?.message || body?.error || JSON.stringify(body) || `HTTP error ${res.status}`;
        console.error("Review deletion error:", errDetail, "Status:", res.status);
        toast.error(errDetail);
        return;
      }
      toast.success("Review deleted");
      setMyReviewId(null);
      setComment("");
      setRating(5);
      await fetchReviews(product._id);
      const pRes = await fetch(apiUrl(`products/${product._id}`), { cache: "no-store" });
      const pBody = await pRes.json().catch(() => null);
      if (pRes.ok && pBody?.data) setProduct(pBody.data);
    } catch {
      toast.error("Could not delete review");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050510] text-slate-100">
        <Navbar />
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="h-5 w-56 animate-pulse rounded bg-white/10" />
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <div className="aspect-[4/3] animate-pulse rounded-3xl bg-white/10" />
              <div className="grid grid-cols-4 gap-3">{Array.from({length:4}).map((_,i)=><div key={i} className="aspect-[4/3] animate-pulse rounded-2xl bg-white/10" />)}</div>
            </div>
            <div className="lg:col-span-5"><div className="glass-card h-[520px] animate-pulse rounded-3xl" /></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-[#050510] text-slate-100">
        <Navbar />
        <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center">
          <div className="glass-card rounded-3xl p-10">
            <Package className="mx-auto h-10 w-10 text-violet-300" />
            <h1 className="mt-5 text-2xl font-bold text-white">Product not found</h1>
            <p className="mt-2 text-slate-400">{error || "This product may be unavailable."}</p>
            <Link href="/explore" className="gradient-cta mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white">
              <ArrowLeft className="h-4 w-4" /> Back to Explore
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isOwnProduct = sessionUser?.id && product.seller?.id && sessionUser.id === product.seller.id;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
        <AmbientBackground />
        <Navbar />
        <main className="relative mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="mb-8 flex flex-wrap items-center gap-2 text-sm text-slate-400">
            <Link href="/" className="hover:text-white">Home</Link>
            <ChevronRight className="h-4 w-4 text-slate-600" />
            <Link href="/explore" className="hover:text-white">Explore</Link>
            {categorySlug && (<><ChevronRight className="h-4 w-4 text-slate-600" /><Link href={`/explore?category=${encodeURIComponent(categorySlug)}`} className="hover:text-white">{categoryName}</Link></>)}
            <ChevronRight className="h-4 w-4 text-slate-600" />
            <span className="truncate text-slate-200">{product.name}</span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-12">
            {/* Gallery */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="lg:col-span-7">
              <div className="glass-card overflow-hidden rounded-3xl p-2">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#0f0f24]">
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={images[activeImage] || "main"}
                      src={images[activeImage] || product.thumbnail}
                      alt={product.name}
                      initial={{ opacity: 0.4, scale: 1.01 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0.4 }}
                      transition={{ duration: 0.25 }}
                      className="h-full w-full object-cover"
                    />
                  </AnimatePresence>
                  <div className="absolute left-4 top-4">
                    <span className="rounded-full border border-violet-400/25 bg-[#0a0a1a]/70 px-3 py-1 text-[11px] font-semibold text-slate-100 backdrop-blur-md">
                      {categoryName}
                    </span>
                  </div>
                </div>
                {images.length > 1 && (
                  <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-5">
                    {images.map((img, idx) => (
                      <button
                        key={img + idx}
                        type="button"
                        onClick={() => setActiveImage(idx)}
                        className={`relative aspect-[4/3] overflow-hidden rounded-xl border transition ${idx === activeImage ? "border-violet-400/70 ring-2 ring-violet-500/30" : "border-white/10 opacity-70 hover:opacity-100"}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img} alt={`${product.name} preview ${idx + 1}`} className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Description / details */}
              <div className="glass-card mt-6 rounded-3xl p-6 sm:p-8">
                <h2 className="text-xl font-bold text-white">About this product</h2>
                <p className="mt-4 text-base leading-relaxed text-slate-300">{product.shortDescription}</p>
                {product.fullDescription && (
                  <div className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-400">
                    {product.fullDescription}
                  </div>
                )}

                <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex items-center gap-2 text-slate-400"><FileType2 className="h-4 w-4 text-cyan-300" /><span className="text-xs font-medium uppercase tracking-wider">File type</span></div>
                    <p className="mt-2 font-semibold text-white">{(product.fileType || "N/A").toUpperCase()}</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex items-center gap-2 text-slate-400"><HardDrive className="h-4 w-4 text-violet-300" /><span className="text-xs font-medium uppercase tracking-wider">File size</span></div>
                    <p className="mt-2 font-semibold text-white">{formatBytes(product.fileSize)}</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex items-center gap-2 text-slate-400"><Calendar className="h-4 w-4 text-fuchsia-300" /><span className="text-xs font-medium uppercase tracking-wider">Last updated</span></div>
                    <p className="mt-2 font-semibold text-white">{formatDate(product.updatedAt || product.createdAt)}</p>
                  </div>
                </div>

                {product.tags && product.tags.length > 0 && (
                  <div className="mt-8">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Tags</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {product.tags.map((tag) => (
                        <span key={tag} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300">
                          <Tag className="h-3 w-3 text-violet-300" /> {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Buy panel */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="lg:col-span-5">
              <div className="glass-card-strong sticky top-24 rounded-3xl p-6 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <span className="inline-flex items-center rounded-full border border-cyan-400/20 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-200">
                    {categoryName}
                  </span>
                  {hasDiscount && (
                    <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/20">
                      Save {discountPct}%
                    </span>
                  )}
                </div>

                <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{product.name}</h1>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Stars rating={product.averageRating || 0} size="md" />
                  <span className="text-sm font-medium text-slate-200">{(product.averageRating || 0).toFixed(1)}</span>
                  <span className="text-sm text-slate-500">({product.ratingCount || 0} reviews)</span>
                  <span className="text-slate-700">•</span>
                  <span className="text-sm text-slate-400">{product.totalSales || 0} sales</span>
                </div>

                {/* Seller card */}
                <div className="mt-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 text-sm font-bold text-white">
                    {sellerName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{sellerName}</p>
                    <p className="text-xs text-slate-400">Creator on PixelMart</p>
                  </div>
                  <BadgeCheck className="ml-auto h-5 w-5 text-cyan-300" />
                </div>

                <div className="mt-7 border-t border-white/10 pt-6">
                  <div className="flex items-end gap-3">
                    <span className="text-4xl font-extrabold text-white">${effectivePrice.toFixed(2)}</span>
                    {hasDiscount && (
                      <span className="mb-1 text-lg text-slate-500 line-through">${product.regularPrice.toFixed(2)}</span>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-slate-500">One-time purchase · Instant access after payment</p>
                </div>

                <div className="mt-6 space-y-3">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.015, y: -1 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={handleBuyNow}
                    className="gradient-cta flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold text-white"
                  >
                    <Zap className="h-4 w-4" /> Buy Now
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={handleAddToCart}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-semibold text-white transition hover:border-violet-400/40 hover:bg-white/[0.08]"
                  >
                    <ShoppingCart className="h-4 w-4 text-violet-300" /> Add to Cart
                  </motion.button>
                  <WishlistButton productId={product._id} variant="panel" />
                </div>

                <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
                  {[
                    { icon: Download, text: "Instant download after purchase" },
                    { icon: ShieldCheck, text: "Secure Stripe payment" },
                    { icon: BadgeCheck, text: "Verified digital product" },
                  ].map(({ icon: Icon, text }) => (
                    <div key={text} className="flex items-center gap-3 text-sm text-slate-300">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 text-violet-300 ring-1 ring-violet-400/15">
                        <Icon className="h-4 w-4" />
                      </span>
                      {text}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Related products */}
          {related.length > 0 && (
            <section className="mt-20">
              <div className="mb-8 flex items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">More like this</p>
                  <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">Related <span className="text-gradient">products</span></h2>
                </div>
                {categorySlug && (
                  <Link href={`/explore?category=${encodeURIComponent(categorySlug)}`} className="hidden items-center gap-2 text-sm font-semibold text-slate-300 hover:text-white sm:inline-flex">
                    View all <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
              <StaggerContainer className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
                {related.map((p) => (
                  <StaggerItem key={p._id}><ProductCard product={p} /></StaggerItem>
                ))}
              </StaggerContainer>
            </section>
          )}

          {/* Reviews */}
          <section className="mt-20" id="reviews">
            <div className="mb-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">Customer feedback</p>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">Product <span className="text-gradient">reviews</span></h2>
              <p className="mt-2 text-sm text-slate-400">{reviewsMeta.total} {reviewsMeta.total === 1 ? "review" : "reviews"}</p>
            </div>

            <div className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-4">
                {reviews.length === 0 ? (
                  <div className="glass-card rounded-3xl p-8 text-center">
                    <Star className="mx-auto h-8 w-8 text-violet-300" />
                    <p className="mt-4 font-semibold text-white">No reviews yet</p>
                    <p className="mt-1 text-sm text-slate-400">Be the first verified buyer to share your experience.</p>
                  </div>
                ) : (
                  reviews.map((r) => (
                    <div key={r._id} className="glass-card rounded-3xl p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/70 to-cyan-400/70 text-sm font-bold text-white">
                            {(r.reviewerName || "A").charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-white">{r.reviewerName || "Anonymous"}</p>
                            <p className="text-xs text-slate-500">{formatDate(r.createdAt || r.date)}</p>
                          </div>
                        </div>
                        <Stars rating={r.rating} />
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-slate-300">{r.comment}</p>
                      {sessionUser?.id === r.buyerId && (
                        <p className="mt-3 text-xs text-cyan-300">Your review</p>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="lg:col-span-5">
                <div className="glass-card-strong rounded-3xl p-6">
                  <h3 className="text-lg font-bold text-white">{myReviewId ? "Update your review" : "Write a review"}</h3>
                  <p className="mt-1 text-sm text-slate-400">
                    {isOwnProduct
                      ? "You can't review your own product."
                      : "Only verified buyers can submit a review."}
                  </p>

                  {!isOwnProduct && (
                    <form onSubmit={handleSubmitReview} className="mt-5 space-y-4">
                      <div>
                        <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Rating</label>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button key={n} type="button" onClick={() => setRating(n)} className="p-1">
                              <Star className={`h-6 w-6 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-600"}`} />
                            </button>
                          ))}
                          <span className="ml-2 text-sm text-slate-300">{rating}/5</span>
                        </div>
                      </div>
                      <div>
                        <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Comment</label>
                        <textarea
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          rows={4}
                          maxLength={1000}
                          placeholder="Share your experience with this product..."
                          className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
                        />
                      </div>
                      <div className="flex items-center gap-3">
                        <motion.button
                          type="submit"
                          disabled={submittingReview}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="gradient-cta inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
                        >
                          {submittingReview && <Loader2 className="h-4 w-4 animate-spin" />}
                          {myReviewId ? "Update review" : "Submit review"}
                        </motion.button>
                        {myReviewId && (
                          <button type="button" onClick={handleDeleteReview} className="inline-flex items-center gap-2 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-200 hover:bg-red-500/15">
                            <Trash2 className="h-4 w-4" /> Delete
                          </button>
                        )}
                      </div>
                      {!sessionUser && (
                        <p className="text-xs text-slate-500">You&apos;ll be asked to log in before submitting.</p>
                      )}
                    </form>
                  )}
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </MotionConfig>
  );
}
