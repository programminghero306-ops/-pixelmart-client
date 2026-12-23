"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDownRight, ChevronLeft, ChevronRight, DollarSign, Percent, Wallet } from "lucide-react";
import { ExportCsvButton } from "@/components/ExportCsvButton";
import { csvDate, todayIso, type CsvValue } from "@/lib/csv";
import SellerShell from "../SellerShell";

type SaleItem = {
  orderId: string;
  productId: string;
  name: string;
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
function money(n: number) { return `$${Number(n || 0).toFixed(2)}`; }
function fmtDate(v?: string) {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "N/A";
}

export default function SellerEarningsPage() {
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
        if (!res.ok) throw new Error(body?.message || "Failed to load earnings.");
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
        if (active) setError(e?.message || "Failed to load earnings.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [page]);

  const cards = [
    { label: "Total gross", value: money(summary.gross), icon: DollarSign, accent: "from-violet-500/25 to-violet-500/5", iconColor: "text-violet-300", note: "Before platform commission" },
    { label: "Total commission", value: money(summary.commission), icon: Percent, accent: "from-amber-500/25 to-amber-500/5", iconColor: "text-amber-300", note: `${Math.round(summary.commissionRate * 100)}% platform fee` },
    { label: "Net earnings", value: money(summary.net), icon: Wallet, accent: "from-emerald-500/25 to-emerald-500/5", iconColor: "text-emerald-300", note: "Your estimated payout" },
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
    item.name,
    item.quantity,
    Number(item.gross).toFixed(2),
    Number(item.commission).toFixed(2),
    Number(item.net).toFixed(2),
  ]), [items]);

  return (
    <SellerShell title="Earnings">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-slate-400">See your gross revenue, platform commission, and net earnings.</p>
      </motion.div>

      {error && <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">{error}</div>}

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card rounded-3xl p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-400">{card.label}</p>
                  {loading ? <div className="mt-3 h-9 w-28 animate-pulse rounded-lg bg-white/10" /> : <p className="mt-2 text-3xl font-extrabold text-white">{card.value}</p>}
                  <p className="mt-2 text-xs text-slate-500">{card.note}</p>
                </div>
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${card.accent} ${card.iconColor} ring-1 ring-white/10`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-10">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Earnings history</h2>
            <p className="mt-1 text-sm text-slate-400">Per-item earnings from paid orders.</p>
          </div>
          <ExportCsvButton
            filename={`pixelmart-earnings-${todayIso()}.csv`}
            headers={["Date", "Order ID", "Product", "Quantity", "Gross", "Commission", "Net"]}
            rows={csvRows}
            disabled={loading}
          />
        </div>
        <div className="glass-card overflow-hidden rounded-3xl">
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
                <ArrowDownRight className="h-7 w-7" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-white">No earnings yet</h3>
              <p className="mt-2 max-w-sm text-sm text-slate-400">Your earnings history will appear after paid sales.</p>
            </div>
          ) : (
            <>
              <div className="hidden grid-cols-[140px_minmax(0,1.4fr)_100px_120px_120px_120px] gap-4 border-b border-white/10 px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 lg:grid">
                <span>Date</span><span>Product</span><span>Qty</span><span>Gross</span><span>Commission</span><span>Net</span>
              </div>
              <div className="divide-y divide-white/10">
                {items.map((item, idx) => (
                  <div key={`${item.orderId}-${item.productId}-${idx}`} className="p-5">
                    <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[140px_minmax(0,1.4fr)_100px_120px_120px_120px] lg:items-center">
                      <p className="text-sm text-slate-300">{fmtDate(item.soldAt)}</p>
                      <p className="truncate font-medium text-white">{item.name}</p>
                      <p className="text-sm text-slate-300"><span className="mr-2 text-slate-500 lg:hidden">Qty:</span>{item.quantity}</p>
                      <p className="text-sm text-white"><span className="mr-2 text-slate-500 lg:hidden">Gross:</span>{money(item.gross)}</p>
                      <p className="text-sm text-amber-200"><span className="mr-2 text-slate-500 lg:hidden">Commission:</span>-{money(item.commission)}</p>
                      <p className="text-sm font-semibold text-emerald-200"><span className="mr-2 text-slate-500 lg:hidden">Net:</span>{money(item.net)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {!loading && meta.totalPages > 1 && (
        <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-slate-500">Page <span className="text-slate-200">{meta.page}</span> of <span className="text-slate-200">{meta.totalPages}</span></p>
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
