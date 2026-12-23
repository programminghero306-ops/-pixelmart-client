"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ShieldX } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export default function UnauthorizedPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-60" />
        <div className="absolute left-[20%] top-[10%] h-[420px] w-[420px] rounded-full bg-red-500/10 blur-[130px]" />
        <div className="absolute right-[10%] top-[20%] h-[420px] w-[420px] rounded-full bg-violet-700/15 blur-[130px]" />
      </div>
      <Navbar />
      <main className="relative mx-auto flex max-w-2xl flex-col items-center px-4 py-20 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card-strong w-full rounded-3xl p-10 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-500/15 ring-1 ring-red-400/25 shadow-[0_0_40px_rgba(239,68,68,0.15)]">
            <ShieldX className="h-10 w-10 text-red-300" />
          </div>
          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">Access denied</p>
          <h1 className="mt-3 text-3xl font-extrabold text-white">Unauthorized</h1>
          <p className="mt-3 text-slate-400">You don&apos;t have permission to view this page. If you think this is a mistake, sign in with the correct account.</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/" className="gradient-cta inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white">
              <ArrowLeft className="h-4 w-4" /> Back to home
            </Link>
            <Link href="/login" className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-white hover:bg-white/[0.08]">
              Sign in
            </Link>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
