"use client";

import { motion } from "framer-motion";
import { Check, GitCompareArrows } from "lucide-react";
import { useCompare } from "@/lib/compare";
import type { ProductView } from "@/lib/home-api";

export function CompareButton({
  product,
  className = "",
}: {
  product: ProductView;
  className?: string;
}) {
  const { isSelected, toggle } = useCompare();
  const selected = isSelected(product._id);

  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.96 }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(product);
      }}
      aria-pressed={selected}
      aria-label={selected ? `Remove ${product.name} from comparison` : `Add ${product.name} to comparison`}
      title={selected ? "Remove from comparison" : "Add to comparison"}
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
        selected
          ? "gradient-cta border-transparent text-white"
          : "border-white/15 bg-white/[0.04] text-slate-300 hover:border-violet-400/45 hover:text-white"
      } ${className}`}
    >
      {selected ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <GitCompareArrows className="h-3.5 w-3.5 text-violet-300" />
      )}
      {selected ? "Comparing" : "Compare"}
    </motion.button>
  );
}
