"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, Lock, ShieldCheck, ShoppingBag } from "lucide-react";
import toast from "react-hot-toast";
import { Navbar } from "@/components/Navbar";
import { CouponField } from "@/components/CouponField";
import { useSession } from "@/lib/auth-client";
import { cartTotals, clearCart, getCart, type CartItem, CART_EVENT } from "@/lib/cart";
import { couponTotals, useCoupon } from "@/lib/coupon";

async function getToken(): Promise<string | null> {
  try {
    const res = await fetch("/api/auth/token", { credentials: "include" });
    const body = await res.json().catch(() => ({}));
    return typeof body?.token === "string" ? body.token : null;
  } catch {
    return null;
  }
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending } = useSession();
  const { coupon, clear: clearCoupon } = useCoupon();
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const sync = () => { setItems(getCart()); setReady(true); };
    sync();
    window.addEventListener(CART_EVENT, sync);
    return () => window.removeEventListener(CART_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!isPending && !session?.user) {
      const next = `/checkout${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
      router.replace(`/login?callbackUrl=${encodeURIComponent(next)}`);
    }
  }, [isPending, session, router, searchParams]);

  const { subtotal, discount, total } = cartTotals(items);
  const { couponDiscount, finalTotal } = couponTotals(items, coupon?.discountPercent ?? 0);

  const handleCheckout = async () => {
    if (items.length === 0) {
      toast.error("Your cart is empty");
      return;
    }
    setSubmitting(true);
    try {
      const token = await getToken();
      if (!token) {
        toast.error("Please log in again to continue.");
        router.push(`/login?callbackUrl=${encodeURIComponent("/checkout")}`);
        return;
      }

      const res = await fetch("/api/home/orders/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productIds: items.map((i) => i.productId),
          ...(coupon?.code ? { couponCode: coupon.code } : {}),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(body?.message || "Could not start checkout");
        return;
      }
      const url = body?.data?.url;
      if (!url || typeof url !== "string") {
        toast.error("Checkout URL was not returned. Please try again.");
        return;
      }
      // Clear cart before leaving for Stripe (order is created)
      clearCart();
      clearCoupon();
      window.location.href = url;
    } catch {
      toast.error("Could not start checkout. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (isPending || (!session?.user)) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-violet-300" />
        <p className="mt-4 text-slate-400">Checking your session...</p>
      </div>
    );
  }

  return (
    <main className="relative mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <Link href="/cart" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to cart
        </Link>
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">Secure checkout</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          <span className="text-gradient">Checkout</span>
        </h1>
        <p className="mt-3 text-slate-400">Review your order and pay securely with Stripe.</p>
      </motion.div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <div className="glass-card rounded-3xl p-6">
            <h2 className="text-lg font-bold text-white">Items</h2>
            {!ready ? (
              <div className="mt-4 space-y-3">{Array.from({length:2}).map((_,i)=><div key={i} className="h-16 animate-pulse rounded-xl bg-white/5" />)}</div>
            ) : items.length === 0 ? (
              <div className="mt-6 text-center py-8">
                <p className="text-slate-400">Your cart is empty.</p>
                <Link href="/explore" className="mt-4 inline-flex text-sm font-semibold text-violet-300 hover:text-violet-200">Browse products →</Link>
              </div>
            ) : (
              <div className="mt-5 divide-y divide-white/10">
                {items.map((item) => (
                  <div key={item.productId} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.thumbnail} alt={item.name} className="h-16 w-20 rounded-xl object-cover bg-[#14142a]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.sellerName || "PixelMart Creator"}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-white">${item.price.toFixed(2)}</p>
                      {item.regularPrice > item.price && <p className="text-xs text-slate-500 line-through">${item.regularPrice.toFixed(2)}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card rounded-3xl p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300 ring-1 ring-cyan-400/20">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-white">Secure payment</p>
                <p className="mt-1 text-sm text-slate-400">You&apos;ll be redirected to Stripe to complete your purchase. Your payment details are never stored on PixelMart.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="glass-card-strong sticky top-24 rounded-3xl p-6">
            <h2 className="text-lg font-bold text-white">Payment summary</h2>
            <div className="mt-6 space-y-3 text-sm">
              <div className="flex items-center justify-between text-slate-400">
                <span>Subtotal</span>
                <span className="text-slate-200">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span>Discount</span>
                <span className={discount > 0 ? "text-emerald-300" : "text-slate-200"}>
                  {discount > 0 ? `-$${discount.toFixed(2)}` : "$0.00"}
                </span>
              </div>
              <div className="border-t border-white/10 pt-3 flex items-center justify-between">
                <span className="font-semibold text-white">Total</span>
                <span className="text-2xl font-extrabold text-white">${finalTotal.toFixed(2)}</span>
              </div>
            </div>

            <CouponField couponDiscount={couponDiscount} />

            <motion.button
              type="button"
              whileHover={{ scale: submitting ? 1 : 1.015 }}
              whileTap={{ scale: submitting ? 1 : 0.985 }}
              onClick={handleCheckout}
              disabled={submitting || items.length === 0}
              className="gradient-cta mt-6 flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {submitting ? "Redirecting to Stripe..." : `Pay $${finalTotal.toFixed(2)}`}
            </motion.button>

            <p className="mt-4 text-center text-xs text-slate-500">
              By continuing, you agree to PixelMart&apos;s terms. Digital products are delivered instantly after payment.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-60" />
        <div className="absolute -left-40 top-0 h-[480px] w-[480px] rounded-full bg-violet-700/20 blur-[130px]" />
        <div className="absolute right-[-120px] top-[200px] h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-[130px]" />
      </div>
      <Navbar />
      <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-24 text-center text-slate-400">Loading checkout...</div>}>
        <CheckoutContent />
      </Suspense>
    </div>
  );
}
