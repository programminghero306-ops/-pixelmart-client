"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDownRight, ChevronLeft, ChevronRight, DollarSign, Percent, ReceiptText, ShoppingCart } from "lucide-react";
import { ExportCsvButton } from "@/components/ExportCsvButton";
import { csvDate, todayIso, type CsvValue } from "@/lib/csv";
import SellerShell from "../SellerShell";

type SaleItem = {
  orderId: string;
  transactionId?: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  gross: number;
  commission: number;
  net: number;
  soldAt: string;
};
type Summary = { gross: number; commissionRate: number; commission: number; net: number };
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

function money(n: number) {
  return `$${Number(n || 0).toFixed(2)}`;
}
function fmtDate(v?: string) {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "N/A";
}
function shortId(v?: string) {
  if (!v) return "—";
  return `#${v.slice(-8).toUpperCase()}`;
}

export default function SellerSalesPage() {
  const [items, setItems] = useState<SaleItem[]>([]);
  const [summary, setSummary] = useState<Summary>({ gross: 0, commissionRate: 0.1, commission: 0, net: 0 });
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, totalPages: 1, limit: 10 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const token = await getToken();
        if (!token) throw new Error("Please log in again.");
        const res = await fetch(`/api/home/seller/sales?page=${page}&limit=10`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body?.message || "Failed to load sales.");
        if (!active) return;
        setItems(Array.isArray(body?.data) ? body.data : []);
        setSummary({
          gross: Number(body?.summary?.gross) || 0,
          commissionRate: Number(body?.summary?.commissionRate) || 0.1,
          commission: Number(body?.summary?.commission) || 0,
          net: Number(body?.summary?.net) || 0,
        });
        setMeta({
          total: Number(body?.meta?.total) || 0,
          page: Number(body?.meta?.page) || page,
          totalPages: Number(body?.meta?.totalPages) || 1,
          limit: Number(body?.meta?.limit) || 10,
        });
      } catch (e: any) {
        if (active) setError(e?.message || "Failed to load sales.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [page]);

  const cards = [
    { label: "Gross sales", value: money(summary.gross), icon: DollarSign, accent: "from-violet-500/25 to-violet-500/5", iconColor: "text-violet-300" },
    { label: "Commission (10%)", value: money(summary.commission), icon: Percent, accent: "from-amber-500/25 to-amber-500/5", iconColor: "text-amber-300" },
    { label: "Net earnings", value: money(summary.net), icon: ArrowDownRight, accent: "from-emerald-500/25 to-emerald-500/5", iconColor: "text-emerald-300" },
    { label: "Paid orders", value: meta.total, icon: ShoppingCart, accent: "from-cyan-500/25 to-cyan-500/5", iconColor: "text-cyan-300" },
  ];

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, meta.page - 2);
    const end = Math.min(meta.totalPages, start + 4);
    const realStart = Math.max(1, end - 4);
    for (let i = realStart; i <= end; i++) pages.push(i);
    return pages;
  }, [meta.page, meta.totalPages]);
  const csvRows = useMemo<CsvValue[][]>(() => items.map((item) => [
    csvDate(item.soldAt),
    item.orderId,
    item.transactionId || "",
    item.name,
    item.productId,
    item.quantity,
    Number(item.price).toFixed(2),
    Number(item.gross).toFixed(2),
    Number(item.commission).toFixed(2),
    Number(item.net).toFixed(2),
  ]), [items]);

  return (
    <SellerShell title="Sales">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-slate-400">Track sold items, commissions, and your net earnings per sale.</p>
        </motion.div>
        <ExportCsvButton
          filename={`pixelmart-sales-${todayIso()}.csv`}
          headers={["Date", "Order ID", "Transaction ID", "Product", "Product ID", "Quantity", "Unit Price", "Gross", "Commission", "Net"]}
          rows={csvRows}
          disabled={loading}
        />
      </div>

      {error && <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">{error}</div>}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="glass-card rounded-3xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-400">{card.label}</p>
                  {loading ? <div className="mt-3 h-8 w-24 animate-pulse rounded-lg bg-white/10" /> : <p className="mt-2 text-3xl font-extrabold text-white">{card.value}</p>}
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${card.accent} ${card.iconColor} ring-1 ring-white/10`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-8 glass-card overflow-hidden rounded-3xl">
        {loading ? (
          <div className="divide-y divide-white/10">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-5">
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 animate-pulse rounded bg-white/10" />
                  <div className="h-3 w-28 animate-pulse rounded bg-white/10" />
                </div>
                <div className="h-5 w-16 animate-pulse rounded bg-white/10" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
              <ReceiptText className="h-7 w-7" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-white">No sales yet</h3>
            <p className="mt-2 max-w-sm text-sm text-slate-400">When customers purchase your products, sold items will appear here.</p>
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_120px_110px_120px_110px] gap-4 border-b border-white/10 px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 lg:grid">
              <span>Product</span><span>Order / Tx</span><span>Date</span><span>Gross</span><span>Commission (10%)</span><span>Net (90%)</span>
            </div>
            <div className="divide-y divide-white/10">
              {items.map((item, idx) => (
                <div key={`${item.orderId}-${item.productId}-${idx}`} className="p-5">
                  <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_120px_110px_120px_110px] lg:items-center">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">{item.name}</p>
                      <p className="mt-1 text-xs text-slate-500">Qty {item.quantity} · {money(item.price)} each</p>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm text-slate-300">{shortId(String(item.orderId))}</p>
                      <p className="mt-1 truncate text-xs text-slate-500">{item.transactionId ? shortId(item.transactionId) : "—"}</p>
                    </div>
                    <p className="text-sm text-slate-300"><span className="mr-2 text-slate-500 lg:hidden">Date:</span>{fmtDate(item.soldAt)}</p>
                    <p className="text-sm font-medium text-white"><span className="mr-2 text-slate-500 lg:hidden">Gross:</span>{money(item.gross)}</p>
                    <p className="text-sm text-amber-200"><span className="mr-2 text-slate-500 lg:hidden">Commission:</span>{money(item.commission)}</p>
                    <p className="text-sm font-semibold text-emerald-200"><span className="mr-2 text-slate-500 lg:hidden">Net:</span>{money(item.net)}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {!loading && meta.totalPages > 1 && (
        <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-slate-500">Page <span className="text-slate-200">{meta.page}</span> of <span className="text-slate-200">{meta.totalPages}</span> · {meta.total} paid orders</p>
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
