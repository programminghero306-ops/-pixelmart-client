"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ShoppingBag, XCircle } from "lucide-react";
import { Navbar } from "@/components/Navbar";

function CancelledContent() {
  const searchParams = useSearchParams();
  const transactionId = searchParams.get("transactionId");

  return (
    <main className="relative mx-auto flex max-w-2xl flex-col items-center px-4 py-16 sm:px-6 lg:py-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card-strong w-full rounded-3xl p-8 text-center sm:p-12"
      >
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-500/15 ring-1 ring-amber-400/25 shadow-[0_0_40px_rgba(245,158,11,0.12)]">
          <XCircle className="h-10 w-10 text-amber-300" />
        </div>
        <h1 className="mt-6 text-3xl font-extrabold text-white">Payment cancelled</h1>
        <p className="mt-3 text-slate-400">
          You cancelled the checkout. No payment was taken and your cart is safe.
        </p>
        {transactionId && (
          <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-slate-500 break-all">
            Transaction: <span className="text-slate-300">{transactionId}</span>
          </p>
        )}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/cart" className="gradient-cta inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white">
            <ShoppingBag className="h-4 w-4" /> Return to cart
          </Link>
          <Link href="/explore" className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-white hover:bg-white/[0.08]">
            <ArrowLeft className="h-4 w-4" /> Continue shopping
          </Link>
        </div>
      </motion.div>
    </main>
  );
}

export default function PaymentCancelledPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-60" />
        <div className="absolute left-[20%] top-[10%] h-[420px] w-[420px] rounded-full bg-amber-500/10 blur-[130px]" />
      </div>
      <Navbar />
      <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-24 text-center text-slate-400">Loading...</div>}>
        <CancelledContent />
      </Suspense>
    </div>
  );
}
