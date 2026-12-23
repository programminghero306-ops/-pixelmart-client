"use client";

import { useId, useState } from "react";
import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useWishlist } from "@/lib/wishlist";

function HeartGlyph({ filled, className }: { filled: boolean; className?: string }) {
  const gradientId = useId();
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {filled && (
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="55%" stopColor="#e879f9" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
      )}
      <path
        d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
        fill={filled ? `url(#${gradientId})` : "none"}
        stroke={filled ? "none" : "currentColor"}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface WishlistButtonProps {
  productId: string;
  variant?: "overlay" | "panel";
  className?: string;
}

export function WishlistButton({ productId, variant = "overlay", className = "" }: WishlistButtonProps) {
  const { isWishlisted, toggle } = useWishlist();
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);
  const active = isWishlisted(productId);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      const query = typeof window !== "undefined" ? window.location.search : "";
      await toggle(productId, `${pathname || "/"}${query}`);
    } finally {
      setBusy(false);
    }
  };

  const label = active ? "Remove from wishlist" : "Add to wishlist";

  if (variant === "panel") {
    return (
      <motion.button
        type="button"
        whileHover={{ scale: 1.015 }}
        whileTap={{ scale: 0.985 }}
        disabled={busy}
        onClick={handleClick}
        aria-pressed={active}
        aria-label={label}
        className={`flex w-full items-center justify-center gap-2 rounded-2xl border px-5 py-3.5 text-sm font-semibold transition disabled:opacity-60 ${
          active
            ? "border-fuchsia-400/40 bg-gradient-to-r from-violet-500/25 via-fuchsia-500/20 to-cyan-500/20 text-white shadow-[0_0_28px_-10px_rgba(232,121,249,0.65)]"
            : "border-white/15 bg-white/[0.04] text-slate-200 hover:border-fuchsia-400/40 hover:bg-fuchsia-500/10 hover:text-white"
        } ${className}`}
      >
        <HeartGlyph filled={active} className={`h-4.5 w-4.5 ${active ? "" : "text-fuchsia-300"}`} />
        {active ? "In Wishlist" : "Add to Wishlist"}
      </motion.button>
    );
  }

  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.92 }}
      disabled={busy}
      onClick={handleClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={`absolute right-3.5 top-3.5 z-10 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition disabled:opacity-60 sm:right-4 sm:top-4 ${
        active
          ? "border-fuchsia-300/45 bg-[#0a0a1c]/85 shadow-[0_0_22px_-6px_rgba(232,121,249,0.8)]"
          : "border-white/15 bg-[#0a0a1c]/65 text-slate-200 hover:border-fuchsia-300/45 hover:text-white"
      } ${className}`}
    >
      <HeartGlyph filled={active} className={`h-[18px] w-[18px] ${active ? "" : "text-slate-200"}`} />
    </motion.button>
  );
}
