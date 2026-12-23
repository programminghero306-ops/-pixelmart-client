"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Loader2, Star, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import AdminShell from "../AdminShell";

type Review = { _id: string; productId: string; productName?: string; buyerId: string; reviewerName?: string; rating: number; comment: string; createdAt?: string };
type Meta = { total: number; page: number; totalPages: number; limit: number };

async function getToken() { try { const r = await fetch("/api/auth/token", { credentials: "include" }); const b = await r.json().catch(()=>({})); return typeof b?.token === "string" ? b.token : null; } catch { return null; } }
function fmtDate(v?: string) { const d = v ? new Date(v) : null; return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" }) : "N/A"; }
function Stars({ value }: { value: number }) { return <div className="flex items-center gap-1">{[1,2,3,4,5].map((n)=>(<Star key={n} className={`h-4 w-4 ${n<=value ? "fill-amber-400 text-amber-400" : "text-slate-600"}`} />))}</div>; }

export default function AdminReviewsPage() {
  const [items, setItems] = useState<Review[]>([]);
  const [meta, setMeta] = useState<Meta>({ total:0, page:1, totalPages:1, limit:10 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<Review | null>(null);
  const [reason, setReason] = useState("");
  const [acting, setActing] = useState(false);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const token = await getToken(); if (!token) throw new Error("Please log in again.");
      const res = await fetch(`/api/home/admin/reviews?page=${page}&limit=10`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const body = await res.json().catch(()=>({}));
      if (!res.ok) throw new Error(body?.message || "Failed to load reviews.");
      setItems(Array.isArray(body?.data) ? body.data : []);
      setMeta({ total: Number(body?.meta?.total)||0, page: Number(body?.meta?.page)||page, totalPages: Number(body?.meta?.totalPages)||1, limit: Number(body?.meta?.limit)||10 });
    } catch (e:any) { setError(e?.message || "Failed to load reviews."); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [page]);

  const doDelete = async () => {
    if (!target) return;
    const moderationReason = reason.trim();
    if (!moderationReason) { toast.error("Moderation reason is required."); return; }
    setActing(true);
    try {
      const token = await getToken(); if (!token) { toast.error("Please log in again."); return; }
      const res = await fetch(`/api/home/admin/reviews/${target._id}`, { method:"DELETE", headers: { "Content-Type":"application/json", Authorization:`Bearer ${token}` }, body: JSON.stringify({ moderationReason }) });
      const body = await res.json().catch(()=>({}));
      if (!res.ok) { toast.error(body?.message || "Could not remove review."); return; }
      toast.success("Review removed.");
      setTarget(null); setReason("");
      // reload current page (may be empty now)
      await load();
    } catch { toast.error("Could not remove review."); }
    finally { setActing(false); }
  };

  const pageNumbers = useMemo(() => { const pages:number[]=[]; const start=Math.max(1,meta.page-2); const end=Math.min(meta.totalPages,start+4); const rs=Math.max(1,end-4); for(let i=rs;i<=end;i++) pages.push(i); return pages; }, [meta.page, meta.totalPages]);

  return (
    <AdminShell title="Reviews">
      <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}>
        <p className="text-slate-400">Moderate product reviews across the marketplace.</p>
      </motion.div>

      {error && <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">{error}</div>}

      <div className="mt-8 space-y-4">
        {loading ? (
          Array.from({length:4}).map((_,i)=>(<div key={i} className="glass-card h-32 animate-pulse rounded-3xl" />))
        ) : items.length === 0 ? (
          <div className="glass-card flex flex-col items-center rounded-3xl px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20"><Star className="h-7 w-7" /></div>
            <h3 className="mt-5 text-lg font-bold text-white">No reviews found</h3>
            <p className="mt-2 text-sm text-slate-400">Product reviews will appear here.</p>
          </div>
        ) : (
          items.map((r, idx) => (
            <motion.div key={r._id} initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay: idx*0.03}} className="glass-card rounded-3xl p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-semibold text-white">{r.productName || "Product"}</p>
                    <Stars value={r.rating} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">By {r.reviewerName || "Anonymous"} · {fmtDate(r.createdAt)}</p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">{r.comment}</p>
                  <p className="mt-3 text-[11px] text-slate-600">Review ID: {r._id}</p>
                </div>
                <button onClick={() => { setTarget(r); setReason(""); }} className="inline-flex items-center gap-2 self-start rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-200 hover:bg-red-500/20">
                  <Trash2 className="h-4 w-4" /> Remove
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {!loading && meta.totalPages > 1 && (
        <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-slate-500">Page <span className="text-slate-200">{meta.page}</span> of <span className="text-slate-200">{meta.totalPages}</span> · {meta.total} reviews</p>
          <div className="flex items-center gap-2">
            <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={meta.page<=1} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /><span className="hidden sm:inline">Prev</span></button>
            {pageNumbers.map((n)=>(<button key={n} onClick={()=>setPage(n)} className={`h-10 min-w-[2.5rem] rounded-xl px-3 text-sm font-semibold transition ${n===meta.page ? "gradient-cta text-white" : "glass-card text-slate-300 hover:text-white"}`}>{n}</button>))}
            <button onClick={()=>setPage(p=>Math.min(meta.totalPages,p+1))} disabled={meta.page>=meta.totalPages} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><span className="hidden sm:inline">Next</span><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      <AnimatePresence>{target && (
        <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={()=>!acting && setTarget(null)}>
          <motion.div initial={{opacity:0,y:16,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:16,scale:.98}} onClick={(e)=>e.stopPropagation()} className="glass-card-strong w-full max-w-lg rounded-3xl p-6">
            <div className="flex items-start justify-between gap-4"><h2 className="text-xl font-bold text-white">Remove review</h2><button onClick={()=>!acting && setTarget(null)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><X className="h-5 w-5" /></button></div>
            <p className="mt-2 text-sm text-slate-400">Provide a moderation reason for removing this review by <span className="text-slate-200">{target.reviewerName || "Anonymous"}</span>.</p>
            <textarea value={reason} onChange={(e)=>setReason(e.target.value)} rows={4} className="mt-5 w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-400/50" placeholder="Moderation reason..." />
            <div className="mt-5 flex items-center justify-end gap-3">
              <button type="button" onClick={()=>setTarget(null)} disabled={acting} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/[0.08] disabled:opacity-60">Cancel</button>
              <button type="button" onClick={doDelete} disabled={acting} className="inline-flex items-center gap-2 rounded-xl border border-red-400/25 bg-red-500/15 px-5 py-2.5 text-sm font-semibold text-red-200 hover:bg-red-500/20 disabled:opacity-60">{acting && <Loader2 className="h-4 w-4 animate-spin" />}Remove review</button>
            </div>
          </motion.div>
        </motion.div>
      )}</AnimatePresence>
    </AdminShell>
  );
}
