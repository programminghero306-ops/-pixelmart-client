"use client";

import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, GitCompareArrows, X } from "lucide-react";
import { MAX_COMPARE_ITEMS, useCompare } from "@/lib/compare";

export function CompareBar() {
  const { items, ready, remove, clear } = useCompare();
  const router = useRouter();
  const pathname = usePathname();
  const visible = ready && items.length > 0 && pathname !== "/compare";

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 36, x: "-50%" }}
          animate={{ opacity: 1, y: 0, x: "-50%" }}
          exit={{ opacity: 0, y: 36, x: "-50%" }}
          transition={{ type: "spring", stiffness: 320, damping: 30 }}
          className="fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-2xl sm:bottom-7"
        >
          <div className="glass-card-strong flex flex-col gap-3 rounded-3xl border-violet-400/25 p-3.5 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.9),0_0_40px_-18px_rgba(139,92,246,0.65)] sm:flex-row sm:items-center sm:justify-between sm:p-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/30 to-cyan-500/20 text-violet-200 ring-1 ring-violet-400/30">
                <GitCompareArrows className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white">
                  Compare Products <span className="text-violet-300">{items.length}/{MAX_COMPARE_ITEMS}</span>
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  {items.map((item) => (
                    <div
                      key={item._id}
                      className="group relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#14142a] ring-1 ring-violet-400/20"
                      title={item.name}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.thumbnail} alt={item.name} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => remove(item._id)}
                        aria-label={`Remove ${item.name} from comparison`}
                        className="absolute inset-0 flex items-center justify-center bg-[#050510]/80 text-rose-200 opacity-0 transition group-hover:opacity-100 focus:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {Array.from({ length: MAX_COMPARE_ITEMS - items.length }).map((_, i) => (
                    <span
                      key={i}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-dashed border-white/15 bg-white/[0.02] text-xs text-slate-600"
                    >
                      +
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                onClick={clear}
                className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-400 transition hover:bg-white/5 hover:text-white"
              >
                Clear
              </button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => router.push("/compare")}
                className="gradient-cta inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white"
              >
                Compare Now
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
