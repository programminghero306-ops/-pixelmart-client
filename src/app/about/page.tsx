"use client";

import { motion } from "framer-motion";
import { Heart, Shield, Sparkles, Users } from "lucide-react";
import { Navbar } from "@/components/Navbar";

const VALUES = [
  { icon: Sparkles, title: "Quality first", desc: "Every product is reviewed before it goes live, so buyers get assets they can trust." },
  { icon: Users, title: "Creator-powered", desc: "PixelMart is built for independent designers, developers, and makers to earn from their craft." },
  { icon: Shield, title: "Safe & secure", desc: "Secure payments, verified purchases, and protected downloads keep both sides confident." },
  { icon: Heart, title: "Built with care", desc: "We obsess over the details so creators and buyers have a smooth, premium experience." },
];

const FAQ = [
  { q: "What is PixelMart?", a: "PixelMart is a digital marketplace where creators sell templates, UI kits, graphics, e-books, source code, and other downloadable assets." },
  { q: "How do creators get paid?", a: "Buyers pay securely through Stripe. Sales are tracked in the seller dashboard with transparent order and earnings records." },
  { q: "Are products reviewed?", a: "Yes. Submitted products go through an approval flow before they appear in the public marketplace." },
];

export default function AboutPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-60" />
        <div className="absolute -left-40 top-0 h-[480px] w-[480px] rounded-full bg-violet-700/20 blur-[130px]" />
        <div className="absolute right-[-120px] top-[200px] h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-[130px]" />
      </div>
      <Navbar />
      <main className="relative mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">About PixelMart</p>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            A marketplace for <span className="text-gradient">digital creators</span>
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-400">
            PixelMart connects talented creators with people who need beautiful, ready-to-use digital products. We make it simple to discover, buy, and sell premium assets — with quality, trust, and great design at the core.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {VALUES.map(({ icon: Icon, title, desc }, i) => (
            <motion.div key={title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="glass-card rounded-3xl p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{desc}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-16 grid gap-8 lg:grid-cols-2">
          <div className="glass-card-strong rounded-3xl p-8">
            <h2 className="text-2xl font-bold text-white">Our mission</h2>
            <p className="mt-4 leading-relaxed text-slate-400">
              We believe great digital products should be easy to find and rewarding to create. PixelMart gives creators a professional place to launch their work, and gives buyers a trusted source for assets that save time and elevate projects.
            </p>
            <p className="mt-4 leading-relaxed text-slate-400">
              From UI kits and templates to code and e-books, every listing is built around one goal: help people ship better work, faster.
            </p>
          </div>
          <div className="glass-card rounded-3xl p-8">
            <h2 className="text-2xl font-bold text-white">FAQ</h2>
            <div className="mt-6 space-y-5">
              {FAQ.map((item) => (
                <div key={item.q} className="border-b border-white/10 pb-5 last:border-0 last:pb-0">
                  <h3 className="font-semibold text-white">{item.q}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
