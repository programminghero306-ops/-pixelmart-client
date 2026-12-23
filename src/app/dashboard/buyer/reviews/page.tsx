"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import BuyerShell from "../BuyerShell";

type Review = { _id: string; rating: number; comment: string; createdAt: string; productId?: { name?: string; _id?: string } | string };

async function getToken() {
  const res = await fetch("/api/auth/token", { credentials: "include" });
  const body = await res.json().catch(() => ({}));
  return typeof body?.token === "string" ? body.token : null;
}

export default function BuyerReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await fetch("/api/home/reviews/my", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const body = await res.json().catch(() => ({}));
        if (active && Array.isArray(body.data)) setReviews(body.data);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  return (
    <BuyerShell title="My Reviews">
      <p className="text-slate-400">Reviews you&apos;ve written for purchased products.</p>
      <div className="mt-8 space-y-4">
        {loading ? (
          Array.from({length:3}).map((_,i)=><div key={i} className="glass-card h-28 animate-pulse rounded-3xl" />)
        ) : reviews.length === 0 ? (
          <div className="glass-card flex flex-col items-center px-6 py-16 text-center rounded-3xl">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20"><Star className="h-7 w-7" /></div>
            <h3 className="mt-5 text-lg font-bold text-white">No reviews yet</h3>
            <p className="mt-2 text-sm text-slate-400">Review products you&apos;ve purchased to help other buyers.</p>
            <Link href="/explore" className="gradient-cta mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white">Explore products <ArrowRight className="h-4 w-4" /></Link>
          </div>
        ) : (
          reviews.map((r) => {
            const name = typeof r.productId === "object" ? r.productId?.name : "Product";
            return (
              <div key={r._id} className="glass-card rounded-3xl p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-white">{name || "Product"}</p>
                    <p className="mt-1 text-xs text-slate-500">{new Date(r.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({length:5}).map((_,i)=><Star key={i} className={`h-4 w-4 ${i < r.rating ? "fill-amber-400" : "text-slate-600"}`} />)}
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-300">{r.comment}</p>
              </div>
            );
          })
        )}
      </div>
    </BuyerShell>
  );
}
