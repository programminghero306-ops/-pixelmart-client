"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Download, Loader2, Package, Receipt } from "lucide-react";
import toast from "react-hot-toast";
import BuyerShell from "../BuyerShell";

type OrderItem = { productId: string; name: string; price: number; quantity: number };
type Order = {
  _id: string;
  transactionId?: string;
  items: OrderItem[];
  totalAmount: number;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
};
type Meta = { total: number; page: number; totalPages: number; limit: number };

async function getToken() {
  try {
    const res = await fetch("/api/auth/token", { credentials: "include" });
    const body = await res.json().catch(() => ({}));
    return typeof body?.token === "string" ? body.token : null;
  } catch { return null; }
}

function fmtDate(v?: string) {
  if (!v) return "N/A";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "N/A" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function money(n: number) { return `$${Number(n || 0).toFixed(2)}`; }

function serverFilename(disposition: string): string | null {
  const extended = disposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (extended?.[1]) {
    try { return decodeURIComponent(extended[1].replace(/^"|"$/g, "").trim()); } catch { /* fall through */ }
  }
  const plain = disposition.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i);
  const value = (plain?.[1] || plain?.[2] || "").trim();
  if (!value) return null;
  try { return decodeURIComponent(value); } catch { return value; }
}

function Badge({ value }: { value: string }) {
  const s = (value || "").toLowerCase();
  const cls =
    s === "paid" || s === "completed" || s === "success"
      ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-200"
      : s === "pending"
      ? "border-amber-400/25 bg-amber-500/10 text-amber-200"
      : "border-red-400/25 bg-red-500/10 text-red-200";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${cls}`}>{value || "unknown"}</span>;
}

export default function BuyerPurchasesPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, totalPages: 1, limit: 10 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const token = await getToken();
        if (!token) throw new Error("Please log in again.");
        const res = await fetch(`/api/home/orders/my?limit=8&page=${page}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body?.message || "Failed to load purchases.");
        if (!active) return;
        const list: Order[] = Array.isArray(body.data) ? body.data : [];
        setOrders(list);
        setMeta({
          total: Number(body.meta?.total) || 0,
          page: Number(body.meta?.page) || page,
          totalPages: Number(body.meta?.totalPages) || 1,
          limit: Number(body.meta?.limit) || 8,
        });

        const ids = Array.from(new Set(list.flatMap((o) => o.items.map((i) => i.productId)).filter(Boolean)));
        const missing = ids.filter((id) => !thumbs[id]);
        if (missing.length) {
          const entries = await Promise.all(missing.map(async (id) => {
            try {
              const r = await fetch(`/api/home/products/${id}`, { cache: "no-store" });
              const b = await r.json().catch(() => ({}));
              return [id, b?.data?.thumbnail || ""] as const;
            } catch { return [id, ""] as const; }
          }));
          if (active) setThumbs((prev) => {
            const next = { ...prev };
            for (const [id, t] of entries) if (t) next[id] = t;
            return next;
          });
        }
      } catch (e: any) {
        if (active) setError(e?.message || "Failed to load purchases.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const total = meta.totalPages;
    const current = meta.page;
    const start = Math.max(1, current - 2);
    const end = Math.min(total, start + 4);
    const realStart = Math.max(1, end - 4);
    for (let i = realStart; i <= end; i += 1) pages.push(i);
    return pages;
  }, [meta.page, meta.totalPages]);

  const handleDownload = async (productId: string, name: string) => {
    setDownloading(productId);
    try {
      const token = await getToken();
      if (!token) {
        toast.error("Please log in again.");
        return;
      }

      const res = await fetch(`/api/home/downloads/${encodeURIComponent(productId)}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      const contentType = res.headers.get("content-type") || "";

      // If the API streams a file/blob directly, download it.
      if (res.ok && !contentType.includes("application/json")) {
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const disposition = res.headers.get("content-disposition") || "";
        const fallbackExt = contentType.includes("pdf") ? ".pdf" : contentType.includes("zip") ? ".zip" : "";
        const safeName = (serverFilename(disposition) || `${name || "download"}${fallbackExt}`)
          .replace(/[\\/:*?"<>|]+/g, "_")
          .trim();
        a.href = objectUrl;
        a.download = safeName || "download";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(objectUrl);
        toast.success(`Download started: ${safeName || name}`);
        return;
      }

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(body?.message || "Could not prepare download.");
        return;
      }

      const url = body?.data?.downloadUrl;
      if (typeof url !== "string" || !url.trim()) {
        toast.error("Download URL not available.");
        return;
      }

      // Only open absolute http(s) URLs. Never navigate to relative/local file paths.
      const isAbsoluteHttpUrl = /^https?:\/\//i.test(url);
      if (!isAbsoluteHttpUrl) {
        console.error("Blocked non-absolute download URL from API:", url);
        toast.error("Download link is invalid. Please contact support.");
        return;
      }

      window.open(url, "_blank", "noopener,noreferrer");
      toast.success(`Download ready: ${name}`);
    } catch {
      toast.error("Could not prepare download.");
    } finally {
      setDownloading(null);
    }
  };

  return (
    <BuyerShell title="My Purchases">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-slate-400">View your orders, payment status, and download purchased products.</p>
      </motion.div>

      {error && <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">{error}</div>}

      <div className="mt-8 space-y-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass-card rounded-3xl p-5">
              <div className="flex items-center gap-4">
                <div className="h-14 w-20 animate-pulse rounded-xl bg-white/10" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-52 animate-pulse rounded bg-white/10" />
                  <div className="h-3 w-32 animate-pulse rounded bg-white/10" />
                </div>
                <div className="h-6 w-20 animate-pulse rounded-full bg-white/10" />
              </div>
            </div>
          ))
        ) : orders.length === 0 ? (
          <div className="glass-card flex flex-col items-center rounded-3xl px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
              <Package className="h-7 w-7" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-white">No purchases yet</h3>
            <p className="mt-2 max-w-sm text-sm text-slate-400">Your purchased products and download links will show up here.</p>
            <Link href="/explore" className="gradient-cta mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white">
              Explore Products <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          orders.map((order, idx) => {
            const isOpen = expanded === order._id;
            const first = order.items[0];
            const thumb = first ? thumbs[first.productId] : undefined;
            return (
              <motion.div key={order._id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }} className="glass-card overflow-hidden rounded-3xl">
                <button
                  type="button"
                  onClick={() => setExpanded(isOpen ? null : order._id)}
                  className="flex w-full flex-col gap-4 p-5 text-left sm:flex-row sm:items-center"
                >
                  <div className="h-16 w-full shrink-0 overflow-hidden rounded-xl bg-[#14142a] sm:w-24">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt={first?.name || "Product"} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-violet-300/60"><Receipt className="h-6 w-6" /></div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-white">Order #{order._id.slice(-8).toUpperCase()}</p>
                      <span className="text-xs text-slate-500">{fmtDate(order.createdAt)}</span>
                    </div>
                    <p className="mt-1 truncate text-sm text-slate-400">
                      {first?.name || "Product"}{order.items.length > 1 ? ` +${order.items.length - 1} more` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-lg font-bold text-white">{money(order.totalAmount)}</span>
                    <Badge value={order.paymentStatus} />
                    <Badge value={order.orderStatus} />
                    <ChevronDown className={`h-5 w-5 text-slate-400 transition ${isOpen ? "rotate-180" : ""}`} />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="border-t border-white/10">
                      <div className="p-5 sm:p-6">
                        <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400">
                          <span>Order ID: <span className="text-slate-200">{order._id}</span></span>
                          {order.transactionId && <span>Transaction: <span className="text-slate-200 break-all">{order.transactionId}</span></span>}
                        </div>

                        <div className="space-y-3">
                          {order.items.map((item) => (
                            <div key={`${order._id}-${item.productId}`} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center">
                              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-[#14142a]">
                                {thumbs[item.productId] ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={thumbs[item.productId]} alt={item.name} className="h-full w-full object-cover" />
                                ) : (
                                  <div className="flex h-full items-center justify-center text-violet-300/60"><Package className="h-5 w-5" /></div>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-white">{item.name}</p>
                                <p className="text-xs text-slate-500">Qty {item.quantity} · {money(item.price)}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDownload(item.productId, item.name)}
                                disabled={downloading === item.productId || order.paymentStatus !== "paid"}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-400/25 bg-violet-500/10 px-4 py-2.5 text-sm font-semibold text-violet-100 transition hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {downloading === item.productId ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                                {downloading === item.productId ? "Preparing..." : "Download"}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })
        )}
      </div>

      {!loading && meta.totalPages > 1 && (
        <div className="mt-10 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-slate-500">Page <span className="text-slate-200">{meta.page}</span> of <span className="text-slate-200">{meta.totalPages}</span> · {meta.total} orders</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={meta.page <= 1} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /> <span className="hidden sm:inline">Prev</span></button>
            {pageNumbers.map((p) => (
              <button key={p} onClick={() => setPage(p)} className={`h-10 min-w-[2.5rem] rounded-xl px-3 text-sm font-semibold transition ${p === meta.page ? "gradient-cta text-white" : "glass-card text-slate-300 hover:border-violet-400/40 hover:text-white"}`}>{p}</button>
            ))}
            <button onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))} disabled={meta.page >= meta.totalPages} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><span className="hidden sm:inline">Next</span> <ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </BuyerShell>
  );
}
