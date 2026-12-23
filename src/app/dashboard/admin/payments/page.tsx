"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, CreditCard, Search } from "lucide-react";
import { ExportCsvButton } from "@/components/ExportCsvButton";
import { csvDate, todayIso, type CsvValue } from "@/lib/csv";
import AdminShell from "../AdminShell";

type Payment = { _id: string; orderId: string; buyerId: string; transactionId: string; gateway: string; amount: number; status: string; validatedAt?: string; createdAt?: string };
type Meta = { total: number; page: number; totalPages: number; limit: number };

async function getToken() { try { const r = await fetch("/api/auth/token", { credentials: "include" }); const b = await r.json().catch(()=>({})); return typeof b?.token === "string" ? b.token : null; } catch { return null; } }
function fmtDate(v?: string) { if (!v) return "—"; const d = new Date(v); return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" }); }
function money(n?: number) { return `$${Number(n || 0).toFixed(2)}`; }
function StatusBadge({ status }: { status: string }) {
  const s = (status||"").toLowerCase();
  const cls = s==="success" ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-200" : s==="pending" ? "border-amber-400/25 bg-amber-500/10 text-amber-200" : "border-red-400/25 bg-red-500/10 text-red-200";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${cls}`}>{status || "unknown"}</span>;
}

export default function AdminPaymentsPage() {
  const [items, setItems] = useState<Payment[]>([]);
  const [meta, setMeta] = useState<Meta>({ total:0, page:1, totalPages:1, limit:10 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { const t = setTimeout(()=>setDebounced(search.trim()), 350); return ()=>clearTimeout(t); }, [search]);
  useEffect(() => { setPage(1); }, [debounced, status]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true); setError(null);
      try {
        const token = await getToken(); if (!token) throw new Error("Please log in again.");
        const params = new URLSearchParams({ page: String(page), limit: "10" });
        if (debounced) params.set("search", debounced);
        if (status) params.set("status", status);
        const res = await fetch(`/api/home/admin/payments?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const body = await res.json().catch(()=>({}));
        if (!res.ok) throw new Error(body?.message || "Failed to load payments.");
        if (!active) return;
        setItems(Array.isArray(body?.data) ? body.data : []);
        setMeta({ total: Number(body?.meta?.total)||0, page: Number(body?.meta?.page)||page, totalPages: Number(body?.meta?.totalPages)||1, limit: Number(body?.meta?.limit)||10 });
      } catch (e:any) { if (active) setError(e?.message || "Failed to load payments."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [page, debounced, status]);

  const pageNumbers = useMemo(() => { const pages:number[]=[]; const start=Math.max(1,meta.page-2); const end=Math.min(meta.totalPages,start+4); const rs=Math.max(1,end-4); for(let i=rs;i<=end;i++) pages.push(i); return pages; }, [meta.page, meta.totalPages]);
  const csvRows = useMemo<CsvValue[][]>(() => items.map((p) => [
    p._id,
    String(p.orderId ?? ""),
    p.buyerId,
    p.transactionId,
    p.gateway,
    Number(p.amount ?? 0).toFixed(2),
    p.status,
    csvDate(p.validatedAt || p.createdAt),
  ]), [items]);

  return (
    <AdminShell title="Payments">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}>
          <p className="text-slate-400">Track payment records and validation status.</p>
        </motion.div>
        <ExportCsvButton
          filename={`pixelmart-payments-${todayIso()}.csv`}
          headers={["Payment ID", "Order ID", "Buyer ID", "Transaction ID", "Gateway", "Amount", "Status", "Validated Date"]}
          rows={csvRows}
          disabled={loading}
        />
      </div>

      <div className="mt-6 glass-card rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search by transaction ID..." className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20" />
          </div>
          <select value={status} onChange={(e)=>setStatus(e.target.value)} className="rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white outline-none focus:border-violet-400/50">
            <option value="" className="bg-[#0b0b1a]">All statuses</option>
            <option value="pending" className="bg-[#0b0b1a]">Pending</option>
            <option value="success" className="bg-[#0b0b1a]">Success</option>
            <option value="failed" className="bg-[#0b0b1a]">Failed</option>
            <option value="cancelled" className="bg-[#0b0b1a]">Cancelled</option>
          </select>
        </div>
      </div>

      {error && <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">{error}</div>}

      <div className="mt-6 glass-card overflow-hidden rounded-3xl">
        {loading ? (
          <div className="divide-y divide-white/10">{Array.from({length:5}).map((_,i)=>(<div key={i} className="p-5"><div className="h-4 w-64 animate-pulse rounded bg-white/10" /><div className="mt-2 h-3 w-40 animate-pulse rounded bg-white/10" /></div>))}</div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center"><div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20"><CreditCard className="h-7 w-7" /></div><h3 className="mt-5 text-lg font-bold text-white">No payments found</h3><p className="mt-2 text-sm text-slate-400">Try adjusting your search or filter.</p></div>
        ) : (
          <>
            <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_90px_100px_110px_130px] gap-4 border-b border-white/10 px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 lg:grid">
              <span>Transaction</span><span>Order ID</span><span>Buyer</span><span>Gateway</span><span>Amount</span><span>Status</span><span>Validated</span>
            </div>
            <div className="divide-y divide-white/10">
              {items.map((p) => (
                <div key={p._id} className="p-5">
                  <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_90px_100px_110px_130px] lg:items-center">
                    <p className="truncate text-sm font-medium text-white" title={p.transactionId}>{p.transactionId}</p>
                    <p className="truncate text-sm text-slate-300" title={String(p.orderId)}>{String(p.orderId)}</p>
                    <p className="truncate text-sm text-slate-300" title={p.buyerId}>{p.buyerId}</p>
                    <p className="text-sm capitalize text-slate-300">{p.gateway}</p>
                    <p className="text-sm font-medium text-white">{money(p.amount)}</p>
                    <div><StatusBadge status={p.status} /></div>
                    <p className="text-sm text-slate-400">{fmtDate(p.validatedAt || p.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {!loading && meta.totalPages > 1 && (
        <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-slate-500">Page <span className="text-slate-200">{meta.page}</span> of <span className="text-slate-200">{meta.totalPages}</span> · {meta.total} payments</p>
          <div className="flex items-center gap-2">
            <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={meta.page<=1} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /><span className="hidden sm:inline">Prev</span></button>
            {pageNumbers.map((n)=>(<button key={n} onClick={()=>setPage(n)} className={`h-10 min-w-[2.5rem] rounded-xl px-3 text-sm font-semibold transition ${n===meta.page ? "gradient-cta text-white" : "glass-card text-slate-300 hover:text-white"}`}>{n}</button>))}
            <button onClick={()=>setPage(p=>Math.min(meta.totalPages,p+1))} disabled={meta.page>=meta.totalPages} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><span className="hidden sm:inline">Next</span><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
