"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Download, Loader2, Package, XCircle } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useSession } from "@/lib/auth-client";

type OrderSummary = {
  _id?: string;
  totalAmount?: number;
  subtotal?: number;
  discount?: number;
  paymentStatus?: string;
  orderStatus?: string;
  items?: Array<{ name: string; price: number; quantity: number }>;
};

type VerifyState =
  | { status: "loading" }
  | { status: "success"; message: string; orderId?: string; order?: OrderSummary }
  | { status: "error"; message: string };

async function getToken(): Promise<string | null> {
  try {
    const res = await fetch("/api/auth/token", { credentials: "include" });
    const body = await res.json().catch(() => ({}));
    return typeof body?.token === "string" ? body.token : null;
  } catch {
    return null;
  }
}

function SuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const transactionId = searchParams.get("transactionId");
  const { data: session, isPending } = useSession();
  const [state, setState] = useState<VerifyState>({ status: "loading" });

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      // If session is still loading or not established immediately after stripe redirect,
      // wait a moment or check token before redirecting to login to prevent false redirects on mobile.
      const timer = setTimeout(() => {
        if (!session?.user) {
          const next = `/payment-success${transactionId ? `?transactionId=${encodeURIComponent(transactionId)}` : ""}`;
          router.replace(`/login?callbackUrl=${encodeURIComponent(next)}`);
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
    if (!transactionId) {
      setState({ status: "error", message: "Missing transaction ID." });
      return;
    }

    let active = true;
    (async () => {
      const token = await getToken();
      if (!token) {
        if (active) setState({ status: "error", message: "Please log in again to verify your payment." });
        return;
      }
      try {
        const res = await fetch(`/api/home/orders/verify/${encodeURIComponent(transactionId)}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const body = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setState({ status: "error", message: body?.message || "Payment verification failed." });
          return;
        }
        const paid = body?.data?.paid === true || body?.data?.alreadyVerified === true || body?.data?.order?.paymentStatus === "paid";
        if (paid) {
          const order = body?.data?.order;
          setState({
            status: "success",
            message: body?.data?.alreadyVerified
              ? "Your payment was already verified."
              : "Your payment was verified successfully.",
            orderId: order?._id,
            order: order
              ? {
                  _id: order._id,
                  totalAmount: order.totalAmount,
                  subtotal: order.subtotal,
                  discount: order.discount,
                  paymentStatus: order.paymentStatus,
                  orderStatus: order.orderStatus,
                  items: Array.isArray(order.items)
                    ? order.items.map((it: any) => ({
                        name: String(it?.name || "Product"),
                        price: Number(it?.price || 0),
                        quantity: Number(it?.quantity || 1),
                      }))
                    : [],
                }
              : undefined,
          });
        } else {
          setState({
            status: "error",
            message: "Payment is not completed yet. If you were charged, please refresh in a moment.",
          });
        }
      } catch {
        if (active) setState({ status: "error", message: "Could not verify payment. Please try again." });
      }
    })();

    return () => { active = false; };
  }, [isPending, session, transactionId, router]);

  return (
    <main className="relative mx-auto flex max-w-3xl flex-col items-center px-4 py-16 sm:px-6 lg:py-24">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45 }}
        className="glass-card-strong w-full rounded-3xl p-8 text-center sm:p-12"
      >
        {state.status === "loading" ? (
          <>
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-violet-500/15 ring-1 ring-violet-400/20">
              <Loader2 className="h-10 w-10 animate-spin text-violet-300" />
            </div>
            <h1 className="mt-6 text-3xl font-extrabold text-white">Verifying payment</h1>
            <p className="mt-3 text-slate-400">Please wait while we confirm your purchase...</p>
          </>
        ) : state.status === "success" ? (
          <>
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/15 ring-1 ring-emerald-400/30 shadow-[0_0_40px_rgba(16,185,129,0.25)]"
            >
              <CheckCircle2 className="h-10 w-10 text-emerald-300" />
            </motion.div>
            <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-6 text-3xl font-extrabold text-white sm:text-4xl">
              Payment successful
            </motion.h1>
            <p className="mt-3 text-slate-400">{state.message}</p>

            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Order summary</p>
              {transactionId && (
                <p className="mt-3 text-xs text-slate-500 break-all">
                  Transaction: <span className="text-slate-300">{transactionId}</span>
                </p>
              )}
              {state.order?._id && (
                <p className="mt-1 text-xs text-slate-500 break-all">
                  Order ID: <span className="text-slate-300">{state.order._id}</span>
                </p>
              )}
              {state.order?.items && state.order.items.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {state.order.items.map((item, idx) => (
                    <div key={`${item.name}-${idx}`} className="flex items-center justify-between gap-4 text-sm">
                      <span className="min-w-0 truncate text-slate-300">
                        {item.name} <span className="text-slate-500">x{item.quantity}</span>
                      </span>
                      <span className="shrink-0 font-medium text-white">${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="border-t border-white/10 pt-3 flex items-center justify-between gap-4 text-sm">
                    <span className="font-semibold text-white">Total</span>
                    <span className="font-bold text-emerald-300">${Number(state.order.totalAmount || 0).toFixed(2)}</span>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-400">Your purchase has been verified. You can access your products from your purchases.</p>
              )}
            </div>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/dashboard/buyer/purchases" className="gradient-cta inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white">
                <Download className="h-4 w-4" /> My Purchases
              </Link>
              <Link href="/explore" className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-white hover:bg-white/[0.08]">
                Continue shopping <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-500/15 ring-1 ring-red-400/20">
              <XCircle className="h-10 w-10 text-red-300" />
            </div>
            <h1 className="mt-6 text-3xl font-extrabold text-white">Verification issue</h1>
            <p className="mt-3 text-slate-400">{state.message}</p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button onClick={() => window.location.reload()} className="gradient-cta inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white">
                Try again
              </button>
              <Link href="/dashboard/buyer" className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-white hover:bg-white/[0.08]">
                Go to dashboard
              </Link>
            </div>
          </>
        )}
      </motion.div>

      <p className="mt-6 flex items-center gap-2 text-xs text-slate-500">
        <Package className="h-3.5 w-3.5" /> Digital purchases are available in your dashboard after verification.
      </p>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-60" />
        <div className="absolute left-[20%] top-[10%] h-[420px] w-[420px] rounded-full bg-emerald-500/10 blur-[130px]" />
        <div className="absolute right-[10%] top-[20%] h-[420px] w-[420px] rounded-full bg-violet-700/15 blur-[130px]" />
      </div>
      <Navbar />
      <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-24 text-center text-slate-400">Loading...</div>}>
        <SuccessContent />
      </Suspense>
    </div>
  );
}
