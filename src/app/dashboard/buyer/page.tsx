"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Download, Package, ShoppingBag, Star, Wallet } from "lucide-react";
import BuyerShell from "./BuyerShell";

type BuyerStats = {
  totalPurchases: number;
  totalSpent: number;
  downloadableProductCount: number;
  totalReviews: number;
};

type OrderItem = { productId: string; name: string; price: number; quantity: number };
type Order = {
  _id: string;
  items: OrderItem[];
  totalAmount: number;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
};

async function getToken() {
  try {
    const res = await fetch("/api/auth/token", { credentials: "include" });
    const body = await res.json().catch(() => ({}));
    return typeof body?.token === "string" ? body.token : null;
  } catch { return null; }
}

async function authGet(path: string) {
  const token = await getToken();
  if (!token) throw new Error("No auth token");
  const res = await fetch(`/api/home/${path.replace(/^\/+/, "")}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.message || "Request failed");
  return body;
}

function formatDate(value?: string) {
  if (!value) return "N/A";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "N/A";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function StatusBadge({ status }: { status: string }) {
  const s = status?.toLowerCase();
  const styles =
    s === "paid" || s === "completed" || s === "success"
      ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-200"
      : s === "pending"
      ? "border-amber-400/25 bg-amber-500/10 text-amber-200"
      : "border-red-400/25 bg-red-500/10 text-red-200";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${styles}`}>{status || "unknown"}</span>;
}

export default function BuyerDashboardPage() {
  const [stats, setStats] = useState<BuyerStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [statsBody, ordersBody] = await Promise.all([
          authGet("buyer/stats"),
          authGet("orders/my?limit=5&page=1"),
        ]);
        if (!active) return;
        const s = statsBody?.data || {};
        setStats({
          totalPurchases: Number(s.totalPurchases) || 0,
          totalSpent: Number(s.totalSpent) || 0,
          downloadableProductCount: Number(s.downloadableProductCount) || 0,
          totalReviews: Number(s.totalReviews) || 0,
        });
        const list: Order[] = Array.isArray(ordersBody?.data) ? ordersBody.data : [];
        setOrders(list);

        // Fetch thumbnails for first product in each order (best-effort)
        const ids = Array.from(new Set(list.map((o) => o.items?.[0]?.productId).filter(Boolean)));
        const entries = await Promise.all(
          ids.map(async (id) => {
            try {
              const res = await fetch(`/api/home/products/${id}`, { cache: "no-store" });
              const body = await res.json().catch(() => ({}));
              const thumb = body?.data?.thumbnail;
              return [id, typeof thumb === "string" ? thumb : ""] as const;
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
        if (active) setError(e?.message || "Failed to load dashboard data.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const statCards = [
    { label: "Total purchases", value: stats?.totalPurchases ?? 0, icon: ShoppingBag, accent: "from-violet-500/25 to-violet-500/5", iconColor: "text-violet-300" },
    { label: "Total spent", value: `$${(stats?.totalSpent ?? 0).toFixed(2)}`, icon: Wallet, accent: "from-cyan-500/25 to-cyan-500/5", iconColor: "text-cyan-300" },
    { label: "Downloadable products", value: stats?.downloadableProductCount ?? 0, icon: Download, accent: "from-emerald-500/25 to-emerald-500/5", iconColor: "text-emerald-300" },
    { label: "Total reviews", value: stats?.totalReviews ?? 0, icon: Star, accent: "from-fuchsia-500/25 to-fuchsia-500/5", iconColor: "text-fuchsia-300" },
  ];

  return (
    <BuyerShell title="Overview">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-slate-400">Welcome back. Here&apos;s what&apos;s happening with your account.</p>
      </motion.div>

      {error && (
        <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">
          {error}
        </div>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card rounded-3xl p-5">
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

      <div className="mt-10">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Recent purchases</h2>
            <p className="mt-1 text-sm text-slate-400">Your latest orders from PixelMart.</p>
          </div>
          <Link href="/explore" className="hidden items-center gap-2 text-sm font-semibold text-slate-300 hover:text-white sm:inline-flex">
            Explore more <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="glass-card overflow-hidden rounded-3xl">
          {loading ? (
            <div className="divide-y divide-white/10">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-5">
                  <div className="h-14 w-20 animate-pulse rounded-xl bg-white/10" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-48 animate-pulse rounded bg-white/10" />
                    <div className="h-3 w-28 animate-pulse rounded bg-white/10" />
                  </div>
                  <div className="h-5 w-16 animate-pulse rounded bg-white/10" />
                </div>
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
                <Package className="h-7 w-7" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-white">No purchases yet</h3>
              <p className="mt-2 max-w-sm text-sm text-slate-400">When you buy a product, your orders and downloads will appear here.</p>
              <Link href="/explore" className="gradient-cta mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white">
                Explore products <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {orders.map((order) => {
                const first = order.items?.[0];
                const thumb = first ? thumbs[first.productId] : undefined;
                const extra = (order.items?.length || 0) - 1;
                const name = first?.name ? (extra > 0 ? `${first.name} +${extra} more` : first.name) : "Order";
                return (
                  <div key={order._id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                    <div className="h-16 w-full overflow-hidden rounded-xl bg-[#14142a] sm:w-24 shrink-0">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumb} alt={name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-violet-300/60">
                          <Package className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-white">{name}</p>
                      <p className="mt-1 text-xs text-slate-500">{formatDate(order.createdAt)} · {order.items?.length || 0} item(s)</p>
                    </div>
                    <div className="flex items-center gap-4 sm:text-right">
                      <div>
                        <p className="font-semibold text-white">${Number(order.totalAmount || 0).toFixed(2)}</p>
                        <p className="mt-1 text-xs text-slate-500 capitalize">{order.orderStatus}</p>
                      </div>
                      <StatusBadge status={order.paymentStatus || order.orderStatus} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </BuyerShell>
  );
}
