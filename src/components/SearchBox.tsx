"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Search, ArrowRight } from "lucide-react";

interface SearchBoxProps {
  placeholder?: string;
  initialQuery?: string;
  className?: string;
}

export function SearchBox({
  placeholder = "Search by name, creator, software, or asset type...",
  initialQuery = "",
  className = "",
}: SearchBoxProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const keyword = query.trim();
    router.push(keyword ? `/explore?search=${encodeURIComponent(keyword)}` : "/explore");
  };

  return (
    <form onSubmit={handleSubmit} className={`flex w-full ${className}`}>
      <div className="glass-card-strong flex w-full items-center gap-2 rounded-2xl p-1.5 shadow-2xl shadow-black/40 transition-colors focus-within:border-violet-400/50 focus-within:shadow-violet-500/20">
        <Search className="ml-3 h-5 w-5 shrink-0 text-violet-300/80" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          aria-label="Search digital products"
          className="min-w-0 flex-1 bg-transparent py-3 text-sm text-white placeholder-slate-400 focus:outline-none sm:text-base"
        />
        <motion.button
          type="submit"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="gradient-cta inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white sm:px-6"
        >
          <span className="hidden sm:inline">Search</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </form>
  );
}
