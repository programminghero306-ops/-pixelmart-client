"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Clock3,
  DollarSign,
  Package,
  ShoppingCart,
  Star,
  TrendingUp,
  XCircle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import SellerShell from "./SellerShell";

type MonthlySale = { month: string; units: number; revenue: number };
type BestProduct = { productId: string; name: string; unitsSold: number; gross: number };
type SellerStats = {
  totalProducts: number;
  approved: number;
  pending: number;
  rejected: number;
  averageRating: number;
  totalSales: number;
  gross: number;
  net: number;
  monthlySales: MonthlySale[];
  bestSellingProducts: BestProduct[];
};

async function getToken() {
  try {
    const res = await fetch("/api/auth/token", { credentials: "include" });
    const body = await res.json().catch(() => ({}));
    return typeof body?.token === "string" ? body.token : null;
  } catch {
    return null;
  }
}

async function authGet(path: string) {
  const token = await getToken();
  if (!token) throw new Error("Please log in again.");
  const res = await fetch(`/api/home/${path.replace(/^\/+/, "")}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.message || "Request failed");
  return body;
}

function money(n: number) {
  return `$${Number(n || 0).toFixed(2)}`;
}

function monthLabel(m: string) {
  // m is YYYY-MM
  const [y, mo] = m.split("-");
  const d = new Date(Number(y), Number(mo) - 1, 1);
  if (Number.isNaN(d.getTime())) return m;
  return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const p = payload[0]?.payload as MonthlySale | undefined;
  return (
    <div className="rounded-xl border border-white/10 bg-[#0f1024]/95 px-4 py-3 text-xs shadow-xl backdrop-blur-xl">
      <p className="font-semibold text-white">{monthLabel(String(label))}</p>
      <p className="mt-1 text-cyan-200">Revenue: {money(Number(p?.revenue || 0))}</p>
      <p className="mt-0.5 text-violet-200">Units sold: {Number(p?.units || 0)}</p>
    </div>
  );
}

export default function SellerDashboardPage() {
  const [stats, setStats] = useState<SellerStats | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const body = await authGet("seller/stats");
        if (!active) return;
        const d = body?.data || {};
        const next: SellerStats = {
          totalProducts: Number(d.totalProducts) || 0,
          approved: Number(d.approved) || 0,
          pending: Number(d.pending) || 0,
          rejected: Number(d.rejected) || 0,
          averageRating: Number(d.averageRating) || 0,
          totalSales: Number(d.totalSales) || 0,
          gross: Number(d.gross) || 0,
          net: Number(d.net) || 0,
          monthlySales: Array.isArray(d.monthlySales) ? d.monthlySales : [],
          bestSellingProducts: Array.isArray(d.bestSellingProducts) ? d.bestSellingProducts : [],
        };
        setStats(next);

        const ids = next.bestSellingProducts.map((p) => p.productId).filter(Boolean);
        const entries = await Promise.all(
          ids.map(async (id) => {
            try {
              const r = await fetch(`/api/home/products/${id}`, { cache: "no-store" });
              const b = await r.json().catch(() => ({}));
              return [id, b?.data?.thumbnail || ""] as const;
            } catch {
              return [id, ""] as const;
            }
          })
        );
        if (active) {
          const map: Record<string, string> = {};
          for (const [id, t] of entries) if (t) map[id] = t;
          setThumbs(map);
        }
      } catch (e: any) {
        if (active) setError(e?.message || "Failed to load seller stats.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const cards = [
    { label: "Total products", value: stats?.totalProducts ?? 0, icon: Package, accent: "from-violet-500/25 to-violet-500/5", iconColor: "text-violet-300" },
    { label: "Approved", value: stats?.approved ?? 0, icon: BadgeCheck, accent: "from-emerald-500/25 to-emerald-500/5", iconColor: "text-emerald-300" },
    { label: "Pending", value: stats?.pending ?? 0, icon: Clock3, accent: "from-amber-500/25 to-amber-500/5", iconColor: "text-amber-300" },
    { label: "Rejected", value: stats?.rejected ?? 0, icon: XCircle, accent: "from-red-500/25 to-red-500/5", iconColor: "text-red-300" },
    { label: "Total sales", value: stats?.totalSales ?? 0, icon: ShoppingCart, accent: "from-cyan-500/25 to-cyan-500/5", iconColor: "text-cyan-300" },
    { label: "Estimated earnings", value: money(stats?.net ?? 0), icon: DollarSign, accent: "from-fuchsia-500/25 to-fuchsia-500/5", iconColor: "text-fuchsia-300" },
    { label: "Average rating", value: (stats?.averageRating ?? 0).toFixed(2), icon: Star, accent: "from-orange-500/25 to-orange-500/5", iconColor: "text-orange-300" },
  ];

  const chartData = useMemo(() => (stats?.monthlySales || []).map((m) => ({ ...m })), [stats]);

  return (
    <SellerShell title="Overview">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-slate-400">Track your products, sales performance, and earnings at a glance.</p>
      </motion.div>

      {error && (
        <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">{error}</div>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="glass-card rounded-3xl p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-400">{card.label}</p>
                  {loading ? (
                    <div className="mt-3 h-8 w-20 animate-pulse rounded-lg bg-white/10" />
                  ) : (
                    <p className="mt-2 text-3xl font-extrabold text-white">{card.value}</p>
                  )}
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${card.accent} ${card.iconColor} ring-1 ring-white/10`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-10 grid gap-6 xl:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card rounded-3xl p-5 sm:p-6 xl:col-span-7"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">Monthly sales</h2>
              <p className="mt-1 text-sm text-slate-400">Revenue from your paid orders over time.</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300 ring-1 ring-cyan-400/20">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-6 h-[320px]">
            {loading ? (
              <div className="h-full w-full animate-pulse rounded-2xl bg-white/[0.05]" />
            ) : chartData.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                  <TrendingUp className="h-6 w-6" />
                </div>
                <p className="mt-4 font-semibold text-white">No sales data yet</p>
                <p className="mt-1 text-sm text-slate-400">Sales will appear here once customers purchase your products.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#7c5cff" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="revStroke" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#8b6dff" />
                      <stop offset="100%" stopColor="#22d3ee" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tickFormatter={monthLabel}
                    tick={{ fill: "#94a3b8", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#94a3b8", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `$${v}`}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: "rgba(139,109,255,0.25)", strokeWidth: 1 }} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="url(#revStroke)"
                    strokeWidth={2.5}
                    fill="url(#revFill)"
                    activeDot={{ r: 5, fill: "#22d3ee", stroke: "#0b0b1a", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14 }}
          className="glass-card rounded-3xl p-5 sm:p-6 xl:col-span-5"
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">Best-selling products</h2>
              <p className="mt-1 text-sm text-slate-400">Top performers by units sold.</p>
            </div>
            <Link href="/dashboard/seller/products" className="hidden items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-white sm:inline-flex">
              All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 space-y-3">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="h-14 w-14 animate-pulse rounded-xl bg-white/10" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-36 animate-pulse rounded bg-white/10" />
                    <div className="h-3 w-20 animate-pulse rounded bg-white/10" />
                  </div>
                </div>
              ))
            ) : (stats?.bestSellingProducts || []).length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                  <Package className="h-6 w-6" />
                </div>
                <p className="mt-4 font-semibold text-white">No product sales yet</p>
                <p className="mt-1 text-sm text-slate-400">Your best sellers will show up here after purchases.</p>
                <Link href="/dashboard/seller/products/add" className="gradient-cta mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white">
                  Add a product <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              (stats?.bestSellingProducts || []).slice(0, 5).map((p, idx) => {
                const thumb = thumbs[p.productId];
                return (
                  <div key={p.productId} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#14142a]">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumb} alt={p.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-violet-300/60">
                          <Package className="h-5 w-5" />
                        </div>
                      )}
                      <span className="absolute left-1 top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-md bg-black/60 px-1 text-[10px] font-bold text-white">
                        {idx + 1}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{p.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{p.unitsSold} sold</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-white">{money(p.gross)}</p>
                      <p className="text-[11px] text-slate-500">revenue</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </motion.div>
      </div>
    </SellerShell>
  );
}
