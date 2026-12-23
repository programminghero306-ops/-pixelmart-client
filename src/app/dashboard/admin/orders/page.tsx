"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Eye, Search, ShoppingCart, X } from "lucide-react";
import { ExportCsvButton } from "@/components/ExportCsvButton";
import { csvDate, todayIso, type CsvValue } from "@/lib/csv";
import AdminShell from "../AdminShell";

type OrderItem = { productId: string; name: string; price: number; quantity: number; sellerId?: string };
type Order = { _id: string; buyerId: string; items: OrderItem[]; subtotal?: number; discount?: number; totalAmount: number; paymentStatus: string; orderStatus: string; transactionId?: string; createdAt?: string };
type Meta = { total: number; page: number; totalPages: number; limit: number };

async function getToken() { try { const r = await fetch("/api/auth/token", { credentials: "include" }); const b = await r.json().catch(()=>({})); return typeof b?.token === "string" ? b.token : null; } catch { return null; } }
function fmtDate(v?: string) { const d = v ? new Date(v) : null; return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" }) : "N/A"; }
function money(n?: number) { return `$${Number(n || 0).toFixed(2)}`; }
function Badge({ value, kind }: { value: string; kind: "payment" | "order" }) {
  const s = (value||"").toLowerCase();
  const good = kind === "payment" ? (s==="paid"||s==="success") : (s==="completed");
  const warn = s === "pending";
  const cls = good ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-200" : warn ? "border-amber-400/25 bg-amber-500/10 text-amber-200" : "border-red-400/25 bg-red-500/10 text-red-200";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${cls}`}>{value || "unknown"}</span>;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [meta, setMeta] = useState<Meta>({ total:0, page:1, totalPages:1, limit:10 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Order | null>(null);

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
        const res = await fetch(`/api/home/admin/orders?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const body = await res.json().catch(()=>({}));
        if (!res.ok) throw new Error(body?.message || "Failed to load orders.");
        if (!active) return;
        setOrders(Array.isArray(body?.data) ? body.data : []);
        setMeta({ total: Number(body?.meta?.total)||0, page: Number(body?.meta?.page)||page, totalPages: Number(body?.meta?.totalPages)||1, limit: Number(body?.meta?.limit)||10 });
      } catch (e:any) { if (active) setError(e?.message || "Failed to load orders."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [page, debounced, status]);

  const pageNumbers = useMemo(() => { const pages:number[]=[]; const start=Math.max(1,meta.page-2); const end=Math.min(meta.totalPages,start+4); const rs=Math.max(1,end-4); for(let i=rs;i<=end;i++) pages.push(i); return pages; }, [meta.page, meta.totalPages]);
  const csvRows = useMemo<CsvValue[][]>(() => orders.map((o) => [
    o._id,
    o.buyerId,
    csvDate(o.createdAt),
    Number(o.subtotal ?? 0).toFixed(2),
    Number(o.discount ?? 0).toFixed(2),
    Number(o.totalAmount ?? 0).toFixed(2),
    o.paymentStatus,
    o.orderStatus,
    o.transactionId || "",
    (o.items || []).map((item) => `${item.name} x${item.quantity} (${Number(item.price).toFixed(2)})`).join("; "),
  ]), [orders]);

  return (
    <AdminShell title="Orders">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}>
          <p className="text-slate-400">View platform orders and payment verification status. Payment status is verified via Stripe (no manual override).</p>
        </motion.div>
        <ExportCsvButton
          filename={`pixelmart-orders-${todayIso()}.csv`}
          headers={["Order ID", "Buyer ID", "Date", "Subtotal", "Discount", "Total", "Payment Status", "Order Status", "Transaction ID", "Items"]}
          rows={csvRows}
          disabled={loading}
        />
      </div>

      <div className="mt-6 glass-card rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search by order ID or buyer email..." className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20" />
          </div>
          <select value={status} onChange={(e)=>setStatus(e.target.value)} className="rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white outline-none focus:border-violet-400/50">
            <option value="" className="bg-[#0b0b1a]">All statuses</option>
            <option value="pending" className="bg-[#0b0b1a]">Pending</option>
            <option value="completed" className="bg-[#0b0b1a]">Completed</option>
            <option value="cancelled" className="bg-[#0b0b1a]">Cancelled</option>
          </select>
        </div>
      </div>

      {error && <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">{error}</div>}

      <div className="mt-6 glass-card overflow-hidden rounded-3xl">
        {loading ? (
          <div className="divide-y divide-white/10">{Array.from({length:5}).map((_,i)=>(<div key={i} className="p-5"><div className="h-4 w-56 animate-pulse rounded bg-white/10" /><div className="mt-2 h-3 w-36 animate-pulse rounded bg-white/10" /></div>))}</div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center"><div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20"><ShoppingCart className="h-7 w-7" /></div><h3 className="mt-5 text-lg font-bold text-white">No orders found</h3><p className="mt-2 text-sm text-slate-400">Try adjusting your search or filter.</p></div>
        ) : (
          <>
            <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1fr)_130px_100px_130px_130px_70px] gap-4 border-b border-white/10 px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 lg:grid">
              <span>Order</span><span>Buyer</span><span>Date</span><span>Total</span><span>Payment</span><span>Order status</span><span className="text-right">View</span>
            </div>
            <div className="divide-y divide-white/10">
              {orders.map((o) => (
                <div key={o._id} className="p-5">
                  <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_130px_100px_130px_130px_70px] lg:items-center">
                    <div className="min-w-0"><p className="truncate font-semibold text-white">#{o._id.slice(-8).toUpperCase()}</p><p className="mt-1 truncate text-xs text-slate-500">{o.transactionId || "No transaction"}</p></div>
                    <p className="truncate text-sm text-slate-300">{o.buyerId}</p>
                    <p className="text-sm text-slate-300">{fmtDate(o.createdAt)}</p>
                    <p className="text-sm font-medium text-white">{money(o.totalAmount)}</p>
                    <div><Badge value={o.paymentStatus} kind="payment" /></div>
                    <div><Badge value={o.orderStatus} kind="order" /></div>
                    <div className="lg:text-right"><button onClick={()=>setViewing(o)} className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]" aria-label="View details"><Eye className="h-4 w-4" /></button></div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {!loading && meta.totalPages > 1 && (
        <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-slate-500">Page <span className="text-slate-200">{meta.page}</span> of <span className="text-slate-200">{meta.totalPages}</span> · {meta.total} orders</p>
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
            <div className="flex items-start justify-between gap-4"><div><h2 className="text-xl font-bold text-white">Order #{viewing._id.slice(-8).toUpperCase()}</h2><p className="mt-1 text-sm text-slate-400">{fmtDate(viewing.createdAt)}</p></div><button onClick={()=>setViewing(null)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><X className="h-5 w-5" /></button></div>
            <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-slate-500">Buyer</p><p className="mt-1 break-all text-slate-200">{viewing.buyerId}</p></div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-slate-500">Transaction</p><p className="mt-1 break-all text-slate-200">{viewing.transactionId || "—"}</p></div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-slate-500">Payment status</p><div className="mt-2"><Badge value={viewing.paymentStatus} kind="payment" /></div></div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-slate-500">Order status</p><div className="mt-2"><Badge value={viewing.orderStatus} kind="order" /></div></div>
            </div>
            <div className="mt-6 space-y-3">
              {viewing.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="min-w-0"><p className="truncate font-medium text-white">{item.name}</p><p className="mt-1 text-xs text-slate-500">Qty {item.quantity} · Seller {item.sellerId || "—"}</p></div>
                  <p className="text-sm font-semibold text-white">{money(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 border-t border-white/10 pt-4 text-sm">
              <div className="flex justify-between text-slate-400"><span>Subtotal</span><span>{money(viewing.subtotal)}</span></div>
              <div className="mt-2 flex justify-between text-slate-400"><span>Discount</span><span>-{money(viewing.discount)}</span></div>
              <div className="mt-2 flex justify-between font-semibold text-white"><span>Total</span><span>{money(viewing.totalAmount)}</span></div>
            </div>
            <p className="mt-5 text-xs text-slate-500">Payment status is verified via Stripe. Unverified orders must not be marked paid manually.</p>
          </motion.div>
        </motion.div>
      )}</AnimatePresence>
    </AdminShell>
  );
}
