"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GitCompareArrows, Menu, ShoppingCart, Sparkles, X } from "lucide-react";
import { CART_EVENT, getCartCount } from "@/lib/cart";
import { useCompare } from "@/lib/compare";

const NAV_LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/#featured-creators", label: "Creators" },
  { href: "/#how-it-works", label: "How It Works" },
];

export function Navbar() {
  const pathname = usePathname();
  const { items: compareItems } = useCompare();
  const [cartCount, setCartCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const sync = () => setCartCount(getCartCount());
    sync();
    window.addEventListener(CART_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CART_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060612]/75 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-white sm:text-xl">
          <span className="gradient-cta flex h-8 w-8 items-center justify-center rounded-xl sm:h-9 sm:w-9">
            <Sparkles className="h-4 w-4 text-white sm:h-5 sm:w-5" />
          </span>
          Pixel<span className="text-gradient">Mart</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`transition-colors hover:text-white ${active ? "text-white" : ""}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            href="/compare"
            className={`relative inline-flex h-9 w-9 items-center justify-center rounded-xl border bg-white/[0.04] transition hover:border-violet-400/40 hover:bg-white/[0.08] hover:text-white sm:h-10 sm:w-10 ${
              pathname === "/compare"
                ? "border-violet-400/50 text-white"
                : "border-white/10 text-slate-200"
            }`}
            aria-label={`Compare${compareItems.length > 0 ? `, ${compareItems.length} selected` : ""}`}
            title="Compare products"
          >
            <GitCompareArrows className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
            {compareItems.length > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-1 text-[10px] font-bold text-white shadow-[0_0_14px_rgba(124,92,255,0.7)]">
                {compareItems.length}
              </span>
            )}
          </Link>

          <Link
            href="/cart"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-200 transition hover:border-violet-400/40 hover:bg-white/[0.08] hover:text-white sm:h-10 sm:w-10"
            aria-label={`Cart${cartCount > 0 ? `, ${cartCount} items` : ""}`}
          >
            <ShoppingCart className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
            {cartCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-1 text-[10px] font-bold text-white shadow-[0_0_14px_rgba(124,92,255,0.7)]">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>

          <Link href="/login" className="hidden text-sm font-semibold text-slate-200 transition-colors hover:text-white md:inline">
            Log in
          </Link>
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} className="hidden lg:block">
            <Link href="/register" className="gradient-cta rounded-xl px-3.5 py-2 text-xs font-semibold text-white sm:px-4 sm:text-sm">
              Get Started
            </Link>
          </motion.div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-200 transition hover:border-violet-400/40 hover:bg-white/[0.08] hover:text-white md:hidden"
          >
            {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="border-t border-white/10 bg-[#060612]/95 backdrop-blur-2xl md:hidden"
          >
            <div className="flex flex-col gap-3 px-4 py-5">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-xl px-3 py-2 text-sm font-medium transition hover:bg-white/5 hover:text-white ${
                    pathname === link.href ? "bg-violet-500/15 text-white font-semibold" : "text-slate-300"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              <div className="my-1 border-t border-white/10" />
              <Link
                href="/login"
                className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/5 hover:text-white"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="gradient-cta flex items-center justify-center rounded-xl py-3 text-sm font-semibold text-white shadow-lg"
              >
                Get Started
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
