"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Loader2, Pencil, Star, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import BuyerShell from "../BuyerShell";

type Review = {
  _id: string;
  rating: number;
  comment: string;
  createdAt: string;
  productId?: { _id?: string; name?: string } | string;
};

async function getToken() {
  try {
    const res = await fetch("/api/auth/token", { credentials: "include" });
    const body = await res.json().catch(() => ({}));
    return typeof body?.token === "string" ? body.token : null;
  } catch { return null; }
}

function productIdOf(r: Review) { return typeof r.productId === "object" ? r.productId?._id || "" : r.productId || ""; }
function productNameOf(r: Review) { return typeof r.productId === "object" ? r.productId?.name || "Product" : "Product"; }
function fmtDate(v?: string) { const d = v ? new Date(v) : null; return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "N/A"; }

function Stars({ value, onChange }: { value: number; onChange?: (n: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      {[1,2,3,4,5].map((n) => (
        <button key={n} type="button" disabled={!onChange} onClick={() => onChange?.(n)} className={onChange ? "p-0.5" : "cursor-default"}>
          <Star className={`h-4 w-4 ${n <= value ? "fill-amber-400 text-amber-400" : "text-slate-600"}`} />
        </button>
      ))}
    </div>
  );
}

export default function BuyerReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Review | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Review | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch("/api/home/reviews/my", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const body = await res.json().catch(() => ({}));
      const list: Review[] = Array.isArray(body.data) ? body.data : [];
      setReviews(list);
      const ids = Array.from(new Set(list.map(productIdOf).filter(Boolean)));
      const entries = await Promise.all(ids.map(async (id) => {
        try { const r = await fetch(`/api/home/products/${id}`, { cache: "no-store" }); const b = await r.json().catch(()=>({})); return [id, b?.data?.thumbnail || ""] as const; }
        catch { return [id, ""] as const; }
      }));
      const map: Record<string,string> = {}; for (const [id,t] of entries) if (t) map[id]=t; setThumbs(map);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openEdit = (r: Review) => { setEditing(r); setRating(r.rating); setComment(r.comment); };
  const closeEdit = () => { if (!saving) setEditing(null); };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!comment.trim()) { toast.error("Comment is required."); return; }
    setSaving(true);
    try {
      const token = await getToken();
      if (!token) { toast.error("Please log in again."); return; }
      const res = await fetch(`/api/home/reviews/${editing._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { toast.error(body?.message || "Could not update review."); return; }
      toast.success("Review updated.");
      setReviews((prev) => prev.map((r) => r._id === editing._id ? { ...r, rating, comment: comment.trim() } : r));
      setEditing(null);
    } catch { toast.error("Could not update review."); }
    finally { setSaving(false); }
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    const id = confirmDelete._id;
    setDeletingId(id);
    try {
      const token = await getToken();
      if (!token) { toast.error("Please log in again."); return; }
      const res = await fetch(`/api/home/reviews/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { toast.error(body?.message || "Could not delete review."); return; }
      toast.success("Review deleted.");
      setReviews((prev) => prev.filter((r) => r._id !== id));
      setConfirmDelete(null);
    } catch { toast.error("Could not delete review."); }
    finally { setDeletingId(null); }
  };

  return (
    <BuyerShell title="My Reviews">
      <p className="text-slate-400">Manage reviews you&apos;ve written for purchased products.</p>

      <div className="mt-8 space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => <div key={i} className="glass-card h-32 animate-pulse rounded-3xl" />)
        ) : reviews.length === 0 ? (
          <div className="glass-card flex flex-col items-center rounded-3xl px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20"><Star className="h-7 w-7" /></div>
            <h3 className="mt-5 text-lg font-bold text-white">No reviews yet</h3>
            <p className="mt-2 max-w-sm text-sm text-slate-400">Reviews you leave on purchased products will appear here.</p>
            <Link href="/explore" className="gradient-cta mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white">Explore products <ArrowRight className="h-4 w-4" /></Link>
          </div>
        ) : (
          reviews.map((r, idx) => {
            const pid = productIdOf(r);
            const thumb = thumbs[pid];
            const name = productNameOf(r);
            return (
              <motion.div key={r._id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }} className="glass-card rounded-3xl p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="h-20 w-full shrink-0 overflow-hidden rounded-2xl bg-[#14142a] sm:w-28">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt={name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-violet-300/60"><Star className="h-6 w-6" /></div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-white">{name}</p>
                        <div className="mt-1 flex items-center gap-3">
                          <Stars value={r.rating} />
                          <span className="text-xs text-slate-500">{fmtDate(r.createdAt)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(r)} className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-violet-400/30 hover:bg-violet-500/10 hover:text-white">
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button onClick={() => setConfirmDelete(r)} className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/15">
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-300">{r.comment}</p>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Edit modal */}
      <AnimatePresence>
        {editing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={closeEdit}>
            <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }} onClick={(e) => e.stopPropagation()} className="glass-card-strong w-full max-w-lg rounded-3xl p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white">Edit review</h2>
                  <p className="mt-1 text-sm text-slate-400">{productNameOf(editing)}</p>
                </div>
                <button onClick={closeEdit} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={saveEdit} className="mt-6 space-y-5">
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Rating</label>
                  <div className="flex items-center gap-2">
                    {[1,2,3,4,5].map((n) => (
                      <button key={n} type="button" onClick={() => setRating(n)} className="p-1">
                        <Star className={`h-7 w-7 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-600 hover:text-slate-400"}`} />
                      </button>
                    ))}
                    <span className="ml-2 text-sm text-slate-300">{rating}/5</span>
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Comment</label>
                  <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={5} maxLength={1000} className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20" placeholder="Share your experience..." />
                </div>
                <div className="flex items-center justify-end gap-3">
                  <button type="button" onClick={closeEdit} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/[0.08]">Cancel</button>
                  <button type="submit" disabled={saving} className="gradient-cta inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirm */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => !deletingId && setConfirmDelete(null)}>
            <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }} onClick={(e) => e.stopPropagation()} className="glass-card-strong w-full max-w-md rounded-3xl p-6">
              <h2 className="text-xl font-bold text-white">Delete review?</h2>
              <p className="mt-2 text-sm text-slate-400">This will remove your review for <span className="text-slate-200">{productNameOf(confirmDelete)}</span>. This action can&apos;t be undone.</p>
              <div className="mt-6 flex items-center justify-end gap-3">
                <button type="button" onClick={() => setConfirmDelete(null)} disabled={!!deletingId} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/[0.08] disabled:opacity-60">Cancel</button>
                <button type="button" onClick={doDelete} disabled={!!deletingId} className="inline-flex items-center gap-2 rounded-xl border border-red-400/25 bg-red-500/15 px-5 py-2.5 text-sm font-semibold text-red-200 hover:bg-red-500/20 disabled:opacity-60">
                  {deletingId && <Loader2 className="h-4 w-4 animate-spin" />} Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </BuyerShell>
  );
}
