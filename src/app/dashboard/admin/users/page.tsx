"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Eye, Loader2, Search, Shield, UserX, X } from "lucide-react";
import toast from "react-hot-toast";
import AdminShell from "../AdminShell";

type AdminUser = {
  userId: string;
  name: string;
  email: string;
  role: "admin" | "seller" | "buyer";
  status: "active" | "blocked";
  createdAt?: string | null;
};
type Meta = { total: number; page: number; totalPages: number; limit: number };

async function getToken() {
  try {
    const res = await fetch("/api/auth/token", { credentials: "include" });
    const body = await res.json().catch(() => ({}));
    return typeof body?.token === "string" ? body.token : null;
  } catch {
    return null;
  }
}

function fmtDate(v?: string | null) {
  if (!v) return "N/A";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "N/A" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function RoleBadge({ role }: { role: string }) {
  const styles: Record<string, string> = {
    admin: "border-fuchsia-400/25 bg-fuchsia-500/10 text-fuchsia-200",
    seller: "border-cyan-400/25 bg-cyan-500/10 text-cyan-200",
    buyer: "border-violet-400/25 bg-violet-500/10 text-violet-200",
  };
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${styles[role] || styles.buyer}`}>{role}</span>;
}
function StatusBadge({ status }: { status: string }) {
  const active = status === "active";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${active ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-200" : "border-red-400/25 bg-red-500/10 text-red-200"}`}>{status}</span>;
}
function Avatar({ name }: { name: string }) {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 text-sm font-bold text-white">
      {(name || "U").charAt(0).toUpperCase()}
    </div>
  );
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, totalPages: 1, limit: 10 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [viewing, setViewing] = useState<AdminUser | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ user: AdminUser; type: "block" | "unblock" } | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);
  const [roleSavingId, setRoleSavingId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => { setPage(1); }, [debouncedSearch]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("Please log in again.");
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (debouncedSearch) params.set("search", debouncedSearch);
      const res = await fetch(`/api/home/admin/users?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.message || "Failed to load users.");
      setUsers(Array.isArray(body?.data) ? body.data : []);
      setMeta({
        total: Number(body?.meta?.total) || 0,
        page: Number(body?.meta?.page) || page,
        totalPages: Number(body?.meta?.totalPages) || 1,
        limit: Number(body?.meta?.limit) || 10,
      });
    } catch (e: any) {
      setError(e?.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [page, debouncedSearch]);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, meta.page - 2);
    const end = Math.min(meta.totalPages, start + 4);
    const realStart = Math.max(1, end - 4);
    for (let i = realStart; i <= end; i++) pages.push(i);
    return pages;
  }, [meta.page, meta.totalPages]);

  const changeRole = async (user: AdminUser, role: AdminUser["role"]) => {
    if (role === user.role) return;
    setRoleSavingId(user.userId);
    try {
      const token = await getToken();
      if (!token) { toast.error("Please log in again."); return; }
      const res = await fetch(`/api/home/admin/users/${encodeURIComponent(user.userId)}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ role }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { toast.error(body?.message || "Could not update role."); return; }
      toast.success("User role updated.");
      setUsers((prev) => prev.map((u) => (u.userId === user.userId ? { ...u, role } : u)));
      setViewing((v) => (v?.userId === user.userId ? { ...v, role } : v));
    } catch {
      toast.error("Could not update role.");
    } finally {
      setRoleSavingId(null);
    }
  };

  const doBlockToggle = async () => {
    if (!confirmAction) return;
    const { user, type } = confirmAction;
    setActingId(user.userId);
    try {
      const token = await getToken();
      if (!token) { toast.error("Please log in again."); return; }
      const endpoint = type === "block" ? "block" : "unblock";
      const res = await fetch(`/api/home/admin/users/${encodeURIComponent(user.userId)}/${endpoint}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { toast.error(body?.message || `Could not ${type} user.`); return; }
      toast.success(type === "block" ? "User blocked." : "User unblocked.");
      const nextStatus = type === "block" ? "blocked" : "active";
      setUsers((prev) => prev.map((u) => (u.userId === user.userId ? { ...u, status: nextStatus } : u)));
      setViewing((v) => (v?.userId === user.userId ? { ...v, status: nextStatus } : v));
      setConfirmAction(null);
    } catch {
      toast.error(`Could not ${type} user.`);
    } finally {
      setActingId(null);
    }
  };

  return (
    <AdminShell title="Users">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-slate-400">Manage platform users, roles, and account access.</p>
      </motion.div>

      <div className="mt-6 glass-card rounded-3xl p-4 sm:p-5">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
          />
        </div>
      </div>

      {error && <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">{error}</div>}

      <div className="mt-6 glass-card overflow-hidden rounded-3xl">
        {loading ? (
          <div className="divide-y divide-white/10">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-5">
                <div className="h-10 w-10 animate-pulse rounded-full bg-white/10" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-40 animate-pulse rounded bg-white/10" />
                  <div className="h-3 w-56 animate-pulse rounded bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20"><Shield className="h-7 w-7" /></div>
            <h3 className="mt-5 text-lg font-bold text-white">No users found</h3>
            <p className="mt-2 text-sm text-slate-400">{debouncedSearch ? "Try a different search term." : "Users will appear here."}</p>
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-[48px_minmax(0,1.2fr)_minmax(0,1.4fr)_120px_120px_130px_180px] gap-4 border-b border-white/10 px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 lg:grid">
              <span></span><span>Name</span><span>Email</span><span>Role</span><span>Status</span><span>Registered</span><span className="text-right">Actions</span>
            </div>
            <div className="divide-y divide-white/10">
              {users.map((u) => (
                <div key={u.userId} className="p-5">
                  <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[48px_minmax(0,1.2fr)_minmax(0,1.4fr)_120px_120px_130px_180px] lg:items-center">
                    <Avatar name={u.name} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">{u.name || "Unnamed user"}</p>
                      <p className="mt-0.5 text-xs text-slate-500 lg:hidden">{u.email}</p>
                    </div>
                    <p className="truncate text-sm text-slate-300 hidden lg:block">{u.email}</p>
                    <div><RoleBadge role={u.role} /></div>
                    <div><StatusBadge status={u.status} /></div>
                    <p className="text-sm text-slate-400">{fmtDate(u.createdAt)}</p>
                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                      <button onClick={() => setViewing(u)} className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white" aria-label="View details"><Eye className="h-4 w-4" /></button>
                      <select
                        value={u.role}
                        onChange={(e) => changeRole(u, e.target.value as AdminUser["role"])}
                        disabled={roleSavingId === u.userId}
                        className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-white outline-none focus:border-violet-400/50 disabled:opacity-60"
                        aria-label="Change role"
                      >
                        <option value="buyer" className="bg-[#0b0b1a]">Buyer</option>
                        <option value="seller" className="bg-[#0b0b1a]">Seller</option>
                        <option value="admin" className="bg-[#0b0b1a]">Admin</option>
                      </select>
                      <button
                        onClick={() => setConfirmAction({ user: u, type: u.status === "active" ? "block" : "unblock" })}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${u.status === "active" ? "border-red-400/20 bg-red-500/10 text-red-200 hover:bg-red-500/20" : "border-emerald-400/20 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20"}`}
                      >
                        {u.status === "active" ? <><UserX className="h-3.5 w-3.5" /> Block</> : "Unblock"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {!loading && meta.totalPages > 1 && (
        <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-slate-500">Page <span className="text-slate-200">{meta.page}</span> of <span className="text-slate-200">{meta.totalPages}</span> · {meta.total} users</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={meta.page <= 1} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /><span className="hidden sm:inline">Prev</span></button>
            {pageNumbers.map((n) => (
              <button key={n} onClick={() => setPage(n)} className={`h-10 min-w-[2.5rem] rounded-xl px-3 text-sm font-semibold transition ${n === meta.page ? "gradient-cta text-white" : "glass-card text-slate-300 hover:border-violet-400/40 hover:text-white"}`}>{n}</button>
            ))}
            <button onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))} disabled={meta.page >= meta.totalPages} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><span className="hidden sm:inline">Next</span><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      {/* View modal */}
      <AnimatePresence>
        {viewing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setViewing(null)}>
            <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }} onClick={(e) => e.stopPropagation()} className="glass-card-strong w-full max-w-lg rounded-3xl p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <Avatar name={viewing.name} />
                  <div>
                    <h2 className="text-xl font-bold text-white">{viewing.name || "Unnamed user"}</h2>
                    <p className="text-sm text-slate-400">{viewing.email}</p>
                  </div>
                </div>
                <button onClick={() => setViewing(null)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><X className="h-5 w-5" /></button>
              </div>
              <div className="mt-6 space-y-4 text-sm">
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3"><span className="text-slate-500">User ID</span><span className="break-all text-right text-slate-200">{viewing.userId}</span></div>
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3"><span className="text-slate-500">Role</span><RoleBadge role={viewing.role} /></div>
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3"><span className="text-slate-500">Status</span><StatusBadge status={viewing.status} /></div>
                <div className="flex items-center justify-between gap-4"><span className="text-slate-500">Registered</span><span className="text-slate-200">{fmtDate(viewing.createdAt)}</span></div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Block/unblock confirm */}
      <AnimatePresence>
        {confirmAction && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => !actingId && setConfirmAction(null)}>
            <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }} onClick={(e) => e.stopPropagation()} className="glass-card-strong w-full max-w-md rounded-3xl p-6">
              <h2 className="text-xl font-bold text-white">{confirmAction.type === "block" ? "Block user?" : "Unblock user?"}</h2>
              <p className="mt-2 text-sm text-slate-400">
                {confirmAction.type === "block"
                  ? `This will block ${confirmAction.user.name || confirmAction.user.email} from accessing their account.`
                  : `This will restore access for ${confirmAction.user.name || confirmAction.user.email}.`}
              </p>
              <div className="mt-6 flex items-center justify-end gap-3">
                <button type="button" onClick={() => setConfirmAction(null)} disabled={!!actingId} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/[0.08] disabled:opacity-60">Cancel</button>
                <button type="button" onClick={doBlockToggle} disabled={!!actingId} className={`inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold disabled:opacity-60 ${confirmAction.type === "block" ? "border-red-400/25 bg-red-500/15 text-red-200 hover:bg-red-500/20" : "border-emerald-400/25 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/20"}`}>
                  {actingId && <Loader2 className="h-4 w-4 animate-spin" />} {confirmAction.type === "block" ? "Block user" : "Unblock user"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminShell>
  );
}
