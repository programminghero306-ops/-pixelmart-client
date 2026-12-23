"use client";

import { motion } from "framer-motion";
import { Download } from "lucide-react";
import toast from "react-hot-toast";
import { downloadCsv, type CsvValue } from "@/lib/csv";

interface ExportCsvButtonProps {
  filename: string;
  headers: string[];
  rows: CsvValue[][];
  disabled?: boolean;
  className?: string;
}

export function ExportCsvButton({
  filename,
  headers,
  rows,
  disabled = false,
  className = "",
}: ExportCsvButtonProps) {
  const isDisabled = disabled || rows.length === 0;

  const handleExport = () => {
    if (isDisabled) return;
    const name = downloadCsv(filename, headers, rows);
    toast.success(`Exported ${rows.length} ${rows.length === 1 ? "row" : "rows"} to ${name}`);
  };

  return (
    <motion.button
      type="button"
      whileHover={isDisabled ? undefined : { scale: 1.02 }}
      whileTap={isDisabled ? undefined : { scale: 0.98 }}
      onClick={handleExport}
      disabled={isDisabled}
      className={`group inline-flex shrink-0 rounded-2xl bg-gradient-to-r from-violet-500/70 via-fuchsia-500/55 to-cyan-400/70 p-[1px] shadow-[0_8px_28px_-14px_rgba(139,92,246,0.8)] transition hover:from-violet-400 hover:via-fuchsia-400 hover:to-cyan-300 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      <span className="inline-flex items-center gap-2 rounded-[calc(1rem-1px)] bg-[#0b0b1e]/95 px-4 py-2.5 text-sm font-semibold text-violet-100 transition group-hover:bg-[#12102a]/95 group-hover:text-white">
        <Download className="h-4 w-4 text-cyan-300" />
        Export CSV
      </span>
    </motion.button>
  );
}
