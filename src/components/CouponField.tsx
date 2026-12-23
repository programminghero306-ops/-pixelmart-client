"use client";

import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Check, Loader2, Tag, X } from "lucide-react";
import { useCoupon } from "@/lib/coupon";

export function CouponField({ couponDiscount }: { couponDiscount: number }) {
  const { coupon, applying, apply, remove } = useCoupon();
  const [code, setCode] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!code.trim() || applying) return;
    const ok = await apply(code);
    if (ok) setCode("");
  };

  if (coupon) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
            <Check className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-emerald-200">
              Coupon applied (-{coupon.discountPercent}%)
            </p>
            <p className="text-xs text-emerald-300/70">-{couponDiscount.toFixed(2)} saved</p>
          </div>
        </div>
        <button
          type="button"
          onClick={remove}
          aria-label="Remove coupon"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-emerald-200/80 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-5">
      <label htmlFor="coupon-code" className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
        <Tag className="h-3.5 w-3.5 text-violet-300" /> Coupon code
      </label>
      <div className="flex gap-2">
        <input
          id="coupon-code"
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Enter coupon code"
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
        />
        <button
          type="submit"
          disabled={applying || !code.trim()}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-violet-400/30 bg-violet-500/20 px-4 py-2.5 text-sm font-semibold text-violet-100 transition hover:bg-violet-500/30 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {applying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Apply
        </button>
      </div>
    </form>
  );
}
