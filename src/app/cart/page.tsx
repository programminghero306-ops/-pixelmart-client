"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ShoppingBag, ShoppingCart, Trash2, X } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { CouponField } from "@/components/CouponField";
import { cartTotals, getCart, removeFromCart, type CartItem, CART_EVENT } from "@/lib/cart";
import { couponTotals, useCoupon } from "@/lib/coupon";

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => { setItems(getCart()); setReady(true); };
    sync();
    window.addEventListener(CART_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CART_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const { coupon } = useCoupon();
  const { subtotal, discount, total } = cartTotals(items);
  const { couponDiscount, finalTotal } = couponTotals(items, coupon?.discountPercent ?? 0);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-60" />
        <div className="absolute -left-40 top-0 h-[480px] w-[480px] rounded-full bg-violet-700/20 blur-[130px]" />
        <div className="absolute right-[-120px] top-[200px] h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-[130px]" />
      </div>
      <Navbar />

      <main className="relative mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">Your cart</p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Shopping <span className="text-gradient">Cart</span>
          </h1>
          <p className="mt-3 text-slate-400">
            {items.length} {items.length === 1 ? "item" : "items"} ready for checkout.
          </p>
        </motion.div>

        {!ready ? (
          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-4">{Array.from({length:2}).map((_,i)=><div key={i} className="glass-card h-28 animate-pulse rounded-3xl" />)}</div>
            <div className="lg:col-span-4"><div className="glass-card h-64 animate-pulse rounded-3xl" /></div>
          </div>
        ) : items.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-card mx-auto mt-14 flex max-w-lg flex-col items-center rounded-3xl px-8 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
              <ShoppingCart className="h-7 w-7" />
            </div>
            <h2 className="mt-6 text-xl font-bold text-white">Your cart is empty</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">Discover premium digital assets and add them to your cart.</p>
            <Link href="/explore" className="gradient-cta mt-7 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white">
              Explore Products <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.div
                    key={item.productId}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="glass-card flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:items-center sm:p-5"
                  >
                    <Link href={`/products/${item.productId}`} className="relative h-28 w-full shrink-0 overflow-hidden rounded-2xl bg-[#14142a] sm:w-36">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.thumbnail} alt={item.name} className="h-full w-full object-cover transition duration-500 hover:scale-105" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500">{item.sellerName || "PixelMart Creator"}</p>
                          <Link href={`/products/${item.productId}`} className="mt-1 block text-base font-semibold text-white hover:text-violet-200">
                            {item.name}
                          </Link>
                          <p className="mt-1 text-xs uppercase tracking-wider text-slate-500">{item.fileType || "Digital file"}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition hover:border-red-400/30 hover:bg-red-500/10 hover:text-red-200"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-4 flex items-center gap-3">
                        <span className="text-lg font-bold text-white">${item.price.toFixed(2)}</span>
                        {item.regularPrice > item.price && (
                          <span className="text-sm text-slate-500 line-through">${item.regularPrice.toFixed(2)}</span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              <div className="flex justify-between pt-2">
                <Link href="/explore" className="text-sm font-medium text-slate-400 hover:text-white">← Continue shopping</Link>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="glass-card-strong sticky top-24 rounded-3xl p-6">
                <h2 className="text-lg font-bold text-white">Order summary</h2>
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
                <p className="mt-4 text-xs text-slate-500">Taxes calculated at checkout where applicable. Digital delivery only.</p>
                <Link
                  href="/checkout"
                  className="gradient-cta mt-6 flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold text-white"
                >
                  <ShoppingBag className="h-4 w-4" /> Proceed to Checkout
                </Link>
                <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Secure Stripe checkout
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
