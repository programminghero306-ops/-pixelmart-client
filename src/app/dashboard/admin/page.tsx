"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  BarChart3,
  Calculator,
  DollarSign,
  Package,
  ShoppingCart,
  Store,
  TrendingUp,
  Users,
  UserRound,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import AdminShell from "./AdminShell";

type AdminStats = {
  totalUsers: number;
  sellers: number;
  buyers: number;
  products: number;
  pendingApprovals: number;
  totalOrders: number;
  verifiedGrossRevenue: number;
  monthlySales: { month: string; sales: number; revenue: number }[];
  registrationsByMonth: { month: string; users: number }[];
  productsByCategory: { categoryId: string; category: string; slug: string; count: number }[];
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

function monthLabel(m: string) {
  const [y, mo] = m.split("-");
  const d = new Date(Number(y), Number(mo) - 1, 1);
  if (Number.isNaN(d.getTime())) return m;
  return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}
function round2(n: number) {
  return Number((Number(n) || 0).toFixed(2));
}
function money(n: number) {
  return `$${Number(n || 0).toFixed(2)}`;
}

const CAT_COLORS = ["#8b6dff", "#22d3ee", "#a78bfa", "#34d399", "#f59e0b", "#f472b6", "#60a5fa"];

function SalesTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const p = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-white/10 bg-[#0f1024]/95 px-4 py-3 text-xs shadow-xl backdrop-blur-xl">
      <p className="font-semibold text-white">{monthLabel(String(label))}</p>
      <p className="mt-1 text-cyan-200">Revenue: {money(Number(p?.revenue || 0))}</p>
      <p className="mt-0.5 text-violet-200">Sales: {Number(p?.sales || 0)}</p>
    </div>
  );
}
function UsersTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const p = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-white/10 bg-[#0f1024]/95 px-4 py-3 text-xs shadow-xl backdrop-blur-xl">
      <p className="font-semibold text-white">{monthLabel(String(label))}</p>
      <p className="mt-1 text-cyan-200">New users: {Number(p?.users || 0)}</p>
    </div>
  );
}
function CatTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const p = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-white/10 bg-[#0f1024]/95 px-4 py-3 text-xs shadow-xl backdrop-blur-xl">
      <p className="font-semibold text-white">{p?.category || "Category"}</p>
      <p className="mt-1 text-violet-200">Products: {Number(p?.count || 0)}</p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saleInput, setSaleInput] = useState("100");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const token = await getToken();
        if (!token) throw new Error("Please log in again.");
        const res = await fetch("/api/home/admin/stats", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body?.message || "Failed to load admin stats.");
        if (!active) return;
        const d = body?.data || {};
        setStats({
          totalUsers: Number(d.totalUsers) || 0,
          sellers: Number(d.sellers) || 0,
          buyers: Number(d.buyers) || 0,
          products: Number(d.products) || 0,
          pendingApprovals: Number(d.pendingApprovals) || 0,
          totalOrders: Number(d.totalOrders) || 0,
          verifiedGrossRevenue: Number(d.verifiedGrossRevenue) || 0,
          monthlySales: Array.isArray(d.monthlySales) ? d.monthlySales : [],
          registrationsByMonth: Array.isArray(d.registrationsByMonth) ? d.registrationsByMonth : [],
          productsByCategory: Array.isArray(d.productsByCategory) ? d.productsByCategory : [],
        });
      } catch (e: any) {
        if (active) setError(e?.message || "Failed to load admin stats.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const grossRevenue = Number(stats?.verifiedGrossRevenue) || 0;
  const platformEarnings = round2(grossRevenue * 0.1);
  const sellerPayouts = round2(grossRevenue - platformEarnings);

  const cards = [
    { label: "Total users", value: stats?.totalUsers ?? 0, icon: Users, accent: "from-violet-500/25 to-violet-500/5", iconColor: "text-violet-300" },
    { label: "Sellers", value: stats?.sellers ?? 0, icon: Store, accent: "from-cyan-500/25 to-cyan-500/5", iconColor: "text-cyan-300" },
    { label: "Buyers", value: stats?.buyers ?? 0, icon: UserRound, accent: "from-blue-500/25 to-blue-500/5", iconColor: "text-blue-300" },
    { label: "Total products", value: stats?.products ?? 0, icon: Package, accent: "from-fuchsia-500/25 to-fuchsia-500/5", iconColor: "text-fuchsia-300" },
    { label: "Pending approvals", value: stats?.pendingApprovals ?? 0, icon: BadgeCheck, accent: "from-amber-500/25 to-amber-500/5", iconColor: "text-amber-300" },
    { label: "Total orders", value: stats?.totalOrders ?? 0, icon: ShoppingCart, accent: "from-emerald-500/25 to-emerald-500/5", iconColor: "text-emerald-300" },
    { label: "Verified gross revenue", value: money(grossRevenue), icon: DollarSign, accent: "from-green-500/25 to-green-500/5", iconColor: "text-green-300" },
    { label: "Platform Earnings", value: money(platformEarnings), icon: TrendingUp, accent: "from-violet-500/30 to-fuchsia-500/5", iconColor: "text-violet-300", hint: "10% commission" },
    { label: "Seller Payouts", value: money(sellerPayouts), icon: Wallet, accent: "from-cyan-500/30 to-emerald-500/5", iconColor: "text-cyan-300", hint: "90% of gross" },
  ];

  const monthlySales = useMemo(() => stats?.monthlySales || [], [stats]);
  const registrations = useMemo(() => stats?.registrationsByMonth || [], [stats]);
  const categories = useMemo(() => (stats?.productsByCategory || []).slice(0, 8), [stats]);

  const parsedSale = Number.parseFloat(saleInput);
  const saleAmount = Number.isFinite(parsedSale) && parsedSale > 0 ? round2(parsedSale) : 0;
  const sliderMax = Math.max(1000, Math.ceil(saleAmount / 500) * 500);
  const calcCommission = round2(saleAmount * 0.1);
  const calcSellerEarning = round2(saleAmount - calcCommission);
  const stripeFee = saleAmount > 0 ? round2(saleAmount * 0.029 + 0.3) : 0;
  const netAfterStripe = Math.max(0, round2(saleAmount - stripeFee));

  return (
    <AdminShell title="Overview">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-slate-400">Platform-wide performance, growth, and catalog distribution.</p>
      </motion.div>

      {error && <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">{error}</div>}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="glass-card rounded-3xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-400">{card.label}</p>
                  {loading ? <div className="mt-3 h-8 w-20 animate-pulse rounded-lg bg-white/10" /> : <p className="mt-2 text-3xl font-extrabold text-white">{card.value}</p>}
                  {"hint" in card && card.hint && <p className="mt-1 text-xs text-slate-500">{card.hint}</p>}
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${card.accent} ${card.iconColor} ring-1 ring-white/10`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="glass-card-strong mt-8 rounded-3xl p-5 shadow-2xl shadow-black/30 sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/30 to-cyan-500/15 text-violet-300 ring-1 ring-violet-400/25">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Commission Calculator</h2>
              <p className="mt-1 text-sm text-slate-400">Preview the 10% platform cut, seller payout, and Stripe fee on any sale.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {["10% Platform", "90% Seller", "2.9% + $0.30 Stripe"].map((pill) => (
              <span key={pill} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-slate-300">
                {pill}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <label htmlFor="commission-sale-amount" className="text-sm font-medium text-slate-300">Sale amount</label>
            <div className="relative mt-3">
              <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-xl font-bold text-slate-400">$</span>
              <input
                id="commission-sale-amount"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={saleInput}
                onChange={(e) => setSaleInput(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0b0b1c]/80 py-3.5 pl-9 pr-4 text-2xl font-extrabold text-white outline-none transition focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/25"
                placeholder="0.00"
              />
            </div>
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>$0</span>
                <span>${sliderMax.toLocaleString("en-US")}</span>
              </div>
              <input
                type="range"
                min="0"
                max={sliderMax}
                step="1"
                value={Math.min(saleAmount, sliderMax)}
                onChange={(e) => setSaleInput(e.target.value)}
                aria-label="Sale amount slider"
                className="mt-2 h-2 w-full cursor-pointer accent-violet-400"
              />
            </div>
            <p className="mt-5 text-xs leading-relaxed text-slate-500">
              Drag the slider or type an exact amount. Estimates update instantly; Stripe fees may vary by region and payment method.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/15 to-violet-500/[0.03] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-300/80">Platform Commission</p>
              <p className="mt-3 text-2xl font-extrabold text-gradient sm:text-3xl">{money(calcCommission)}</p>
              <p className="mt-2 text-xs text-slate-400">10% of {money(saleAmount)}</p>
            </div>
            <div className="rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-cyan-500/15 to-cyan-500/[0.03] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300/80">Seller Earning</p>
              <p className="mt-3 bg-gradient-to-r from-cyan-300 via-sky-300 to-emerald-300 bg-clip-text text-2xl font-extrabold text-transparent sm:text-3xl">{money(calcSellerEarning)}</p>
              <p className="mt-2 text-xs text-slate-400">90% of {money(saleAmount)}</p>
            </div>
            <div className="rounded-2xl border border-fuchsia-400/20 bg-gradient-to-br from-fuchsia-500/15 to-amber-500/[0.03] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-fuchsia-300/80">Net After Stripe Fee</p>
              <p className="mt-3 bg-gradient-to-r from-fuchsia-300 via-violet-300 to-amber-200 bg-clip-text text-2xl font-extrabold text-transparent sm:text-3xl">{money(netAfterStripe)}</p>
              <p className="mt-2 text-xs text-slate-400">Stripe fee: {money(stripeFee)}</p>
            </div>
          </div>
        </div>
      </motion.section>

      <div className="mt-10 grid gap-6 xl:grid-cols-2">
        <ChartCard title="Monthly sales & revenue" subtitle="Paid orders across the platform." loading={loading} empty={monthlySales.length === 0} emptyText="Sales data will appear after paid orders.">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlySales} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="adminRevFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c5cff" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="adminRevStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#8b6dff" />
                  <stop offset="100%" stopColor="#22d3ee" />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
              <Tooltip content={<SalesTooltip />} cursor={{ stroke: "rgba(139,109,255,0.25)" }} />
              <Area type="monotone" dataKey="revenue" stroke="url(#adminRevStroke)" strokeWidth={2.5} fill="url(#adminRevFill)" activeDot={{ r: 5, fill: "#22d3ee", stroke: "#0b0b1a", strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="User registrations" subtitle="New users registered per month." loading={loading} empty={registrations.length === 0} emptyText="Registration data will appear as users sign up.">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={registrations} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="userBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#7c5cff" stopOpacity={0.45} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<UsersTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <Bar dataKey="users" fill="url(#userBar)" radius={[8, 8, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mt-6">
        <ChartCard title="Category distribution" subtitle="Products per category." loading={loading} empty={categories.length === 0} emptyText="Category data will appear when products are added.">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categories} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="category" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} interval={0} />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CatTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={56}>
                {categories.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </AdminShell>
  );
}

function ChartCard({
  title,
  subtitle,
  loading,
  empty,
  emptyText,
  children,
}: {
  title: string;
  subtitle: string;
  loading: boolean;
  empty: boolean;
  emptyText: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-3xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300 ring-1 ring-violet-400/20">
          <BarChart3 className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-6 h-[320px]">
        {loading ? (
          <div className="h-full w-full animate-pulse rounded-2xl bg-white/[0.05]" />
        ) : empty ? (
          <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
              <BarChart3 className="h-6 w-6" />
            </div>
            <p className="mt-4 font-semibold text-white">No data yet</p>
            <p className="mt-1 max-w-xs text-sm text-slate-400">{emptyText}</p>
          </div>
        ) : (
          children
        )}
      </div>
    </motion.div>
  );
}
