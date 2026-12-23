"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, Package } from "lucide-react";
import BuyerShell from "../BuyerShell";

type Order = { _id: string; items: { productId: string; name: string; price: number }[]; totalAmount: number; paymentStatus: string; orderStatus: string; createdAt: string; transactionId?: string };

async function getToken() {
  const res = await fetch("/api/auth/token", { credentials: "include" });
  const body = await res.json().catch(() => ({}));
  return typeof body?.token === "string" ? body.token : null;
}

export default function BuyerPurchasesPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await fetch("/api/home/orders/my?limit=20&page=1", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const body = await res.json().catch(() => ({}));
        if (active && Array.isArray(body.data)) setOrders(body.data);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  return (
    <BuyerShell title="My Purchases">
      <p className="text-slate-400">Your purchase history and order details.</p>
      <div className="glass-card mt-8 overflow-hidden rounded-3xl">
        {loading ? (
          <div className="p-6 space-y-4">{Array.from({length:4}).map((_,i)=><div key={i} className="h-16 animate-pulse rounded-xl bg-white/10" />)}</div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20"><Package className="h-7 w-7" /></div>
            <h3 className="mt-5 text-lg font-bold text-white">No purchases yet</h3>
            <p className="mt-2 text-sm text-slate-400">Products you buy will appear here.</p>
            <Link href="/explore" className="gradient-cta mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white">Explore products <ArrowRight className="h-4 w-4" /></Link>
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {orders.map((o) => (
              <div key={o._id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-white">{o.items?.[0]?.name || "Order"}{(o.items?.length || 0) > 1 ? ` +${o.items.length - 1} more` : ""}</p>
                  <p className="mt-1 text-xs text-slate-500">{new Date(o.createdAt).toLocaleDateString()} · {o.paymentStatus} · {o.orderStatus}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-semibold text-white">${Number(o.totalAmount || 0).toFixed(2)}</span>
                  <span className="inline-flex rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold capitalize text-emerald-200">{o.paymentStatus}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </BuyerShell>
  );
}
