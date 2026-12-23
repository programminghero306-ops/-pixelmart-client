"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Filter, Star } from "lucide-react";
import SellerShell from "../SellerShell";

type Review = {
  _id: string;
  productId: string;
  productName: string;
  buyerId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
};
type ProductOpt = { _id: string; name: string; thumbnail?: string };
type Meta = { total: number; page: number; totalPages: number; limit: number };

async function getToken() {
  try {
    const res = await fetch("/api/auth/token", { credentials: "include" });
    const body = await res.json().catch(() => ({}));
    return typeof body?.token === "string" ? body.token : null;
  } catch {
    return null;
  }
}
function fmtDate(v?: string) {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "N/A";
}
function Stars({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`h-4 w-4 ${n <= value ? "fill-amber-400 text-amber-400" : "text-slate-600"}`} />
      ))}
    </div>
  );
}

export default function SellerReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<ProductOpt[]>([]);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, totalPages: 1, limit: 10 });
  const [page, setPage] = useState(1);
  const [productFilter, setProductFilter] = useState("");
  const [ratingFilter, setRatingFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load seller products for filter + thumbnails
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await fetch("/api/home/products/my", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const body = await res.json().catch(() => ({}));
        if (!active || !Array.isArray(body?.data)) return;
        const list: ProductOpt[] = body.data.map((p: any) => ({ _id: p._id, name: p.name, thumbnail: p.thumbnail }));
        setProducts(list);
        const map: Record<string, string> = {};
        for (const p of list) if (p.thumbnail) map[p._id] = p.thumbnail;
        setThumbs(map);
      } catch {
        /* ignore */
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const token = await getToken();
        if (!token) throw new Error("Please log in again.");
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("limit", "10");
        if (productFilter) params.set("product", productFilter);
        if (ratingFilter) params.set("rating", ratingFilter);
        const res = await fetch(`/api/home/reviews/seller?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body?.message || "Failed to load reviews.");
        if (!active) return;
        const list: Review[] = Array.isArray(body?.data) ? body.data : [];
        setReviews(list);
        setMeta({
          total: Number(body?.meta?.total) || 0,
          page: Number(body?.meta?.page) || page,
          totalPages: Number(body?.meta?.totalPages) || 1,
          limit: Number(body?.meta?.limit) || 10,
        });

        // fetch thumbnails for any review product not already known
        const missing = Array.from(new Set(list.map((r) => r.productId).filter((id) => id && !thumbs[id])));
        if (missing.length) {
          const entries = await Promise.all(missing.map(async (id) => {
            try { const r = await fetch(`/api/home/products/${id}`, { cache: "no-store" }); const b = await r.json().catch(()=>({})); return [id, b?.data?.thumbnail || ""] as const; }
            catch { return [id, ""] as const; }
          }));
          if (active) setThumbs((prev) => { const next = { ...prev }; for (const [id,t] of entries) if (t) next[id]=t; return next; });
        }
      } catch (e: any) {
        if (active) setError(e?.message || "Failed to load reviews.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, productFilter, ratingFilter]);

  // reset page when filters change
  const onProductChange = (v: string) => { setProductFilter(v); setPage(1); };
  const onRatingChange = (v: string) => { setRatingFilter(v); setPage(1); };

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, meta.page - 2);
    const end = Math.min(meta.totalPages, start + 4);
    const realStart = Math.max(1, end - 4);
    for (let i = realStart; i <= end; i++) pages.push(i);
    return pages;
  }, [meta.page, meta.totalPages]);

  const selectCls = "rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-sm text-white outline-none focus:border-violet-400/50";

  return (
    <SellerShell title="Reviews">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-slate-400">See what buyers are saying about your products. Reviews are read-only.</p>
      </motion.div>

      <div className="mt-6 glass-card rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
            <Filter className="h-4 w-4 text-violet-300" /> Filters
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <select value={productFilter} onChange={(e) => onProductChange(e.target.value)} className={selectCls}>
              <option value="" className="bg-[#0b0b1a]">All products</option>
              {products.map((p) => <option key={p._id} value={p._id} className="bg-[#0b0b1a]">{p.name}</option>)}
            </select>
            <select value={ratingFilter} onChange={(e) => onRatingChange(e.target.value)} className={selectCls}>
              <option value="" className="bg-[#0b0b1a]">All ratings</option>
              {[5,4,3,2,1].map((r) => <option key={r} value={String(r)} className="bg-[#0b0b1a]">{r} star{r === 1 ? "" : "s"}</option>)}
            </select>
          </div>
        </div>
      </div>

      {error && <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">{error}</div>}

      <div className="mt-8 space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => <div key={i} className="glass-card h-32 animate-pulse rounded-3xl" />)
        ) : reviews.length === 0 ? (
          <div className="glass-card flex flex-col items-center rounded-3xl px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
              <Star className="h-7 w-7" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-white">No reviews found</h3>
            <p className="mt-2 max-w-sm text-sm text-slate-400">
              {productFilter || ratingFilter ? "Try adjusting your filters." : "Reviews on your products will appear here."}
            </p>
          </div>
        ) : (
          reviews.map((r, idx) => {
            const thumb = thumbs[r.productId];
            return (
              <motion.div key={r._id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }} className="glass-card rounded-3xl p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="h-20 w-full shrink-0 overflow-hidden rounded-2xl bg-[#14142a] sm:w-28">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt={r.productName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-violet-300/60"><Star className="h-6 w-6" /></div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-white">{r.productName || "Product"}</p>
                        <p className="mt-1 text-xs text-slate-500">By {r.reviewerName || "Anonymous"} · {fmtDate(r.createdAt)}</p>
                      </div>
                      <Stars value={r.rating} />
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-300">{r.comment}</p>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {!loading && meta.totalPages > 1 && (
        <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-slate-500">Page <span className="text-slate-200">{meta.page}</span> of <span className="text-slate-200">{meta.totalPages}</span> · {meta.total} reviews</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={meta.page <= 1} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /><span className="hidden sm:inline">Prev</span></button>
            {pageNumbers.map((n) => (
              <button key={n} onClick={() => setPage(n)} className={`h-10 min-w-[2.5rem] rounded-xl px-3 text-sm font-semibold transition ${n === meta.page ? "gradient-cta text-white" : "glass-card text-slate-300 hover:border-violet-400/40 hover:text-white"}`}>{n}</button>
            ))}
            <button onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))} disabled={meta.page >= meta.totalPages} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><span className="hidden sm:inline">Next</span><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </SellerShell>
  );
}
