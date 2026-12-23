"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Loader2, Store, X, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import AdminShell from "../AdminShell";

type SellerApplication = {
  storeName?: string;
  storeDescription?: string;
  status?: "pending" | "approved" | "rejected";
  appliedAt?: string;
};
type ApplicationRow = {
  userId: string;
  name?: string;
  email?: string;
  role?: string;
  accountStatus?: string;
  sellerApplication?: SellerApplication | null;
};

async function getToken() {
  try {
    const res = await fetch("/api/auth/token", { credentials: "include" });
    const body = await res.json().catch(() => ({}));
    return typeof body?.token === "string" ? body.token : null;
  } catch {
    return null;
  }
}

function fmtDate(v?: string) {
  if (!v) return "N/A";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "N/A" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function StatusBadge({ status }: { status?: string }) {
  const s = (status || "pending").toLowerCase();
  const cls =
    s === "approved"
      ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-200"
      : s === "rejected"
      ? "border-red-400/25 bg-red-500/10 text-red-200"
      : "border-amber-400/25 bg-amber-500/10 text-amber-200";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${cls}`}>{s}</span>;
}

export default function AdminSellersPage() {
  const [rows, setRows] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ row: ApplicationRow; status: "approved" | "rejected" } | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("Please log in again.");
      const res = await fetch("/api/home/admin/seller-applications", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.message || "Failed to load seller applications.");
      setRows(Array.isArray(body?.data) ? body.data : []);
    } catch (e: any) {
      setError(e?.message || "Failed to load seller applications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const doReview = async () => {
    if (!confirm) return;
    setActingId(confirm.row.userId);
    try {
      const token = await getToken();
      if (!token) { toast.error("Please log in again."); return; }
      const res = await fetch(`/api/home/admin/seller-applications/${encodeURIComponent(confirm.row.userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: confirm.status }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { toast.error(body?.message || "Could not update application."); return; }
      toast.success(confirm.status === "approved" ? "Seller application approved." : "Seller application rejected.");
      setRows((prev) => prev.map((r) => r.userId === confirm.row.userId ? { ...r, role: body?.data?.role || r.role, sellerApplication: { ...(r.sellerApplication || {}), ...(body?.data?.sellerApplication || {}), status: confirm.status } } : r));
      setConfirm(null);
    } catch {
      toast.error("Could not update application.");
    } finally {
      setActingId(null);
    }
  };

  return (
    <AdminShell title="Sellers">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-slate-400">Review seller applications and approve or reject requests.</p>
      </motion.div>

      {error && <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">{error}</div>}

      <div className="mt-8 space-y-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <div key={i} className="glass-card h-36 animate-pulse rounded-3xl" />)
        ) : rows.length === 0 ? (
          <div className="glass-card flex flex-col items-center rounded-3xl px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
              <Store className="h-7 w-7" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-white">No seller applications</h3>
            <p className="mt-2 max-w-sm text-sm text-slate-400">Seller applications will appear here when users apply.</p>
          </div>
        ) : (
          rows.map((row, idx) => {
            const app = row.sellerApplication;
            const status = app?.status || "pending";
            const pending = status === "pending";
            return (
              <motion.div key={row.userId} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }} className="glass-card rounded-3xl p-5 sm:p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="text-lg font-bold text-white">{app?.storeName || "Unnamed store"}</h3>
                      <StatusBadge status={status} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-400">
                      <span>Applicant: <span className="text-slate-200">{row.name || "Unknown"}</span></span>
                      <span>{row.email || "No email"}</span>
                      <span>Applied {fmtDate(app?.appliedAt)}</span>
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-slate-300">{app?.storeDescription || "No description provided."}</p>
                    <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1">User role: <span className="capitalize text-slate-300">{row.role || "buyer"}</span></span>
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1">Account: <span className="capitalize text-slate-300">{row.accountStatus || "active"}</span></span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <button
                      onClick={() => setConfirm({ row, status: "approved" })}
                      disabled={!pending || actingId === row.userId}
                      className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Approve
                    </button>
                    <button
                      onClick={() => setConfirm({ row, status: "rejected" })}
                      disabled={!pending || actingId === row.userId}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-400/25 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-200 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <XCircle className="h-4 w-4" /> Reject
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      <AnimatePresence>
        {confirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => !actingId && setConfirm(null)}>
            <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }} onClick={(e) => e.stopPropagation()} className="glass-card-strong w-full max-w-md rounded-3xl p-6">
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-xl font-bold text-white">{confirm.status === "approved" ? "Approve application?" : "Reject application?"}</h2>
                <button onClick={() => !actingId && setConfirm(null)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><X className="h-5 w-5" /></button>
              </div>
              <p className="mt-3 text-sm text-slate-400">
                {confirm.status === "approved"
                  ? `Approve ${confirm.row.name || "this user"} as a seller for "${confirm.row.sellerApplication?.storeName || "their store"}"? This will grant the seller role.`
                  : `Reject the seller application for "${confirm.row.sellerApplication?.storeName || "this store"}"? The user will remain a buyer.`}
              </p>
              <div className="mt-6 flex items-center justify-end gap-3">
                <button type="button" onClick={() => setConfirm(null)} disabled={!!actingId} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/[0.08] disabled:opacity-60">Cancel</button>
                <button type="button" onClick={doReview} disabled={!!actingId} className={`inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold disabled:opacity-60 ${confirm.status === "approved" ? "border-emerald-400/25 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/20" : "border-red-400/25 bg-red-500/15 text-red-200 hover:bg-red-500/20"}`}>
                  {actingId && <Loader2 className="h-4 w-4 animate-spin" />} {confirm.status === "approved" ? "Approve" : "Reject"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminShell>
  );
}
