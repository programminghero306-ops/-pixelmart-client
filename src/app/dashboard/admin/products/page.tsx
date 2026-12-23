"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Archive, CheckCircle2, ChevronLeft, ChevronRight, Eye, Loader2, Package, Trash2, X, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import AdminShell from "../AdminShell";

type Product = {
  _id: string;
  name: string;
  thumbnail?: string;
  category?: string | { _id: string; name?: string };
  sellerId?: string;
  regularPrice?: number;
  discountPrice?: number;
  status?: string;
  rejectionReason?: string;
  createdAt?: string;
  shortDescription?: string;
  fullDescription?: string;
};
type Meta = { total: number; page: number; totalPages: number; limit: number };

const TABS = ["all", "pending", "approved", "rejected"] as const;
type Tab = (typeof TABS)[number];

async function getToken() {
  try { const r = await fetch("/api/auth/token", { credentials: "include" }); const b = await r.json().catch(()=>({})); return typeof b?.token === "string" ? b.token : null; } catch { return null; }
}
function fmtDate(v?: string) { const d = v ? new Date(v) : null; return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" }) : "N/A"; }
function money(n?: number) { return `$${Number(n || 0).toFixed(2)}`; }
function StatusBadge({ status }: { status?: string }) {
  const s = (status || "pending").toLowerCase();
  const cls = s==="approved" ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-200" : s==="pending" ? "border-amber-400/25 bg-amber-500/10 text-amber-200" : s==="rejected" ? "border-red-400/25 bg-red-500/10 text-red-200" : "border-slate-400/25 bg-slate-500/10 text-slate-200";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${cls}`}>{s}</span>;
}

export default function AdminProductsPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [meta, setMeta] = useState<Meta>({ total:0, page:1, totalPages:1, limit:10 });
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<Tab>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Product | null>(null);
  const [rejecting, setRejecting] = useState<Product | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("Please log in again.");
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (tab !== "all") params.set("status", tab);
      const res = await fetch(`/api/home/admin/products?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const body = await res.json().catch(()=>({}));
      if (!res.ok) throw new Error(body?.message || "Failed to load products.");
      setItems(Array.isArray(body?.data) ? body.data : []);
      setMeta({ total: Number(body?.meta?.total)||0, page: Number(body?.meta?.page)||page, totalPages: Number(body?.meta?.totalPages)||1, limit: Number(body?.meta?.limit)||10 });
    } catch (e:any) { setError(e?.message || "Failed to load products."); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [page, tab]);
  useEffect(() => { setPage(1); }, [tab]);

  const patchAction = async (id: string, path: string, body?: any, successMsg?: string) => {
    setActingId(id);
    try {
      const token = await getToken(); if (!token) { toast.error("Please log in again."); return; }
      const res = await fetch(`/api/home/${path.replace(/^\/+/,"")}`, { method: path.includes("DELETE:") ? "DELETE" : "PATCH", headers: { "Content-Type":"application/json", Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
      const b = await res.json().catch(()=>({}));
      if (!res.ok) { toast.error(b?.message || "Action failed."); return; }
      toast.success(successMsg || "Updated.");
      await load();
    } catch { toast.error("Action failed."); } finally { setActingId(null); }
  };

  const approve = (p: Product) => patchAction(p._id, `products/${p._id}/approve`, undefined, "Product approved.");
  const archive = (p: Product) => patchAction(p._id, `products/${p._id}/archive`, undefined, "Product archived.");
  const doReject = async () => {
    if (!rejecting) return;
    const reason = rejectReason.trim();
    if (!reason) { toast.error("Rejection reason is required."); return; }
    setActingId(rejecting._id);
    try {
      const token = await getToken(); if (!token) { toast.error("Please log in again."); return; }
      const res = await fetch(`/api/home/products/${rejecting._id}/reject`, { method:"PATCH", headers: { "Content-Type":"application/json", Authorization:`Bearer ${token}` }, body: JSON.stringify({ rejectionReason: reason }) });
      const b = await res.json().catch(()=>({}));
      if (!res.ok) { toast.error(b?.message || "Could not reject product."); return; }
      toast.success("Product rejected."); setRejecting(null); setRejectReason(""); await load();
    } catch { toast.error("Could not reject product."); } finally { setActingId(null); }
  };
  const doDelete = async () => {
    if (!confirmDelete) return;
    setActingId(confirmDelete._id);
    try {
      const token = await getToken(); if (!token) { toast.error("Please log in again."); return; }
      const res = await fetch(`/api/home/products/${confirmDelete._id}`, { method:"DELETE", headers: { Authorization:`Bearer ${token}` } });
      const b = await res.json().catch(()=>({}));
      if (!res.ok) { toast.error(b?.message || "Could not delete product."); return; }
      toast.success("Product deleted."); setConfirmDelete(null); await load();
    } catch { toast.error("Could not delete product."); } finally { setActingId(null); }
  };

  const pageNumbers = useMemo(() => { const pages:number[]=[]; const start=Math.max(1,meta.page-2); const end=Math.min(meta.totalPages,start+4); const rs=Math.max(1,end-4); for(let i=rs;i<=end;i++) pages.push(i); return pages; }, [meta.page, meta.totalPages]);

  return (
    <AdminShell title="Products">
      <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}>
        <p className="text-slate-400">Review, moderate, and manage all marketplace products.</p>
      </motion.div>

      <div className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-xl px-4 py-2.5 text-sm font-semibold capitalize transition ${tab===t ? "gradient-cta text-white" : "glass-card text-slate-300 hover:text-white"}`}>{t}</button>
        ))}
      </div>

      {error && <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">{error}</div>}

      <div className="mt-6 glass-card overflow-hidden rounded-3xl">
        {loading ? (
          <div className="divide-y divide-white/10">{Array.from({length:5}).map((_,i)=>(<div key={i} className="flex items-center gap-4 p-5"><div className="h-14 w-20 animate-pulse rounded-xl bg-white/10" /><div className="flex-1 space-y-2"><div className="h-4 w-48 animate-pulse rounded bg-white/10" /><div className="h-3 w-28 animate-pulse rounded bg-white/10" /></div></div>))}</div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center"><div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20"><Package className="h-7 w-7" /></div><h3 className="mt-5 text-lg font-bold text-white">No products found</h3><p className="mt-2 text-sm text-slate-400">No products match this filter.</p></div>
        ) : (
          <div className="divide-y divide-white/10">
            {items.map((p) => (
              <div key={p._id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-[#14142a]">
                  {p.thumbnail ? <img src={p.thumbnail} alt={p.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-violet-300/60"><Package className="h-5 w-5" /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-semibold text-white">{p.name}</p>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">Seller: {p.sellerId || "—"} · {fmtDate(p.createdAt)} · {money(p.discountPrice ?? p.regularPrice)}</p>
                  {p.status === "rejected" && p.rejectionReason && <p className="mt-2 text-xs text-red-200">Reason: {p.rejectionReason}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button onClick={()=>setViewing(p)} className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]" aria-label="View"><Eye className="h-4 w-4" /></button>
                  <button onClick={()=>approve(p)} disabled={actingId===p._id || p.status==="approved"} className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-40"><CheckCircle2 className="h-3.5 w-3.5" />Approve</button>
                  <button onClick={()=>{setRejecting(p); setRejectReason("");}} disabled={actingId===p._id || p.status==="rejected"} className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/20 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 disabled:opacity-40"><XCircle className="h-3.5 w-3.5" />Reject</button>
                  <button onClick={()=>archive(p)} disabled={actingId===p._id || p.status==="archived"} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/20 bg-slate-500/10 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-500/20 disabled:opacity-40"><Archive className="h-3.5 w-3.5" />Archive</button>
                  <button onClick={()=>setConfirmDelete(p)} disabled={actingId===p._id} className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/20 disabled:opacity-40"><Trash2 className="h-3.5 w-3.5" />Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {!loading && meta.totalPages > 1 && (
        <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-slate-500">Page <span className="text-slate-200">{meta.page}</span> of <span className="text-slate-200">{meta.totalPages}</span> · {meta.total} products</p>
          <div className="flex items-center gap-2">
            <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={meta.page<=1} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /><span className="hidden sm:inline">Prev</span></button>
            {pageNumbers.map((n)=>(<button key={n} onClick={()=>setPage(n)} className={`h-10 min-w-[2.5rem] rounded-xl px-3 text-sm font-semibold transition ${n===meta.page ? "gradient-cta text-white" : "glass-card text-slate-300 hover:text-white"}`}>{n}</button>))}
            <button onClick={()=>setPage(p=>Math.min(meta.totalPages,p+1))} disabled={meta.page>=meta.totalPages} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><span className="hidden sm:inline">Next</span><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      <AnimatePresence>{viewing && (
        <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={()=>setViewing(null)}>
          <motion.div initial={{opacity:0,y:16,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:16,scale:.98}} onClick={(e)=>e.stopPropagation()} className="glass-card-strong max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6">
            <div className="flex items-start justify-between gap-4"><div><h2 className="text-xl font-bold text-white">{viewing.name}</h2><p className="mt-1 text-sm text-slate-400">Seller: {viewing.sellerId || "—"} · {fmtDate(viewing.createdAt)}</p></div><button onClick={()=>setViewing(null)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><X className="h-5 w-5" /></button></div>
            {viewing.thumbnail && <img src={viewing.thumbnail} alt={viewing.name} className="mt-5 h-56 w-full rounded-2xl object-cover" />}
            <div className="mt-4 flex flex-wrap gap-2"><StatusBadge status={viewing.status} /><span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300">{money(viewing.discountPrice ?? viewing.regularPrice)}</span></div>
            {viewing.rejectionReason && <div className="mt-4 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-200"><span className="font-semibold">Rejection reason:</span> {viewing.rejectionReason}</div>}
            <p className="mt-5 text-sm text-slate-300">{viewing.shortDescription}</p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-400">{viewing.fullDescription}</p>
          </motion.div>
        </motion.div>
      )}</AnimatePresence>

      <AnimatePresence>{rejecting && (
        <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={()=>!actingId && setRejecting(null)}>
          <motion.div initial={{opacity:0,y:16,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:16,scale:.98}} onClick={(e)=>e.stopPropagation()} className="glass-card-strong w-full max-w-lg rounded-3xl p-6">
            <h2 className="text-xl font-bold text-white">Reject product</h2>
            <p className="mt-2 text-sm text-slate-400">Provide a reason for rejecting <span className="text-slate-200">{rejecting.name}</span>.</p>
            <textarea value={rejectReason} onChange={(e)=>setRejectReason(e.target.value)} rows={4} className="mt-5 w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-400/50" placeholder="Reason for rejection..." />
            <div className="mt-5 flex items-center justify-end gap-3">
              <button type="button" onClick={()=>setRejecting(null)} disabled={!!actingId} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/[0.08] disabled:opacity-60">Cancel</button>
              <button type="button" onClick={doReject} disabled={!!actingId} className="inline-flex items-center gap-2 rounded-xl border border-red-400/25 bg-red-500/15 px-5 py-2.5 text-sm font-semibold text-red-200 hover:bg-red-500/20 disabled:opacity-60">{actingId && <Loader2 className="h-4 w-4 animate-spin" />}Reject product</button>
            </div>
          </motion.div>
        </motion.div>
      )}</AnimatePresence>

      <AnimatePresence>{confirmDelete && (
        <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={()=>!actingId && setConfirmDelete(null)}>
          <motion.div initial={{opacity:0,y:16,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:16,scale:.98}} onClick={(e)=>e.stopPropagation()} className="glass-card-strong w-full max-w-md rounded-3xl p-6">
            <h2 className="text-xl font-bold text-white">Delete product?</h2>
            <p className="mt-2 text-sm text-slate-400">This will permanently delete <span className="text-slate-200">{confirmDelete.name}</span>.</p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button type="button" onClick={()=>setConfirmDelete(null)} disabled={!!actingId} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/[0.08] disabled:opacity-60">Cancel</button>
              <button type="button" onClick={doDelete} disabled={!!actingId} className="inline-flex items-center gap-2 rounded-xl border border-red-400/25 bg-red-500/15 px-5 py-2.5 text-sm font-semibold text-red-200 hover:bg-red-500/20 disabled:opacity-60">{actingId && <Loader2 className="h-4 w-4 animate-spin" />}Delete</button>
            </div>
          </motion.div>
        </motion.div>
      )}</AnimatePresence>
    </AdminShell>
  );
}
