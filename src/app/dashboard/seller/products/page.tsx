"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Package,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import SellerShell from "../SellerShell";

type Category = { _id: string; name: string };
type Product = {
  _id: string;
  name: string;
  category?: string | { _id: string; name?: string };
  shortDescription?: string;
  fullDescription?: string;
  thumbnail?: string;
  previewImages?: string[];
  fileType?: string;
  fileSize?: number;
  regularPrice?: number;
  discountPrice?: number;
  tags?: string[];
  status?: string;
  rejectionReason?: string;
  totalSales?: number;
  averageRating?: number;
  createdAt?: string;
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

function money(n?: number) {
  return `$${Number(n || 0).toFixed(2)}`;
}
function fmtDate(v?: string) {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "N/A";
}
function catId(p: Product) {
  return typeof p.category === "object" ? p.category?._id : p.category || "";
}
function catName(p: Product, map: Record<string, string>) {
  if (typeof p.category === "object" && p.category?.name) return p.category.name;
  const id = catId(p);
  return map[id] || "Uncategorized";
}

function StatusBadge({ status }: { status?: string }) {
  const s = (status || "pending").toLowerCase();
  const cls =
    s === "approved"
      ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-200"
      : s === "pending"
      ? "border-amber-400/25 bg-amber-500/10 text-amber-200"
      : s === "rejected"
      ? "border-red-400/25 bg-red-500/10 text-red-200"
      : "border-slate-400/25 bg-slate-500/10 text-slate-200";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${cls}`}>{s}</span>;
}

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20";
const labelCls = "mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400";

export default function SellerProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const perPage = 8;

  const [viewing, setViewing] = useState<Product | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // edit form state
  const [eName, setEName] = useState("");
  const [eCategory, setECategory] = useState("");
  const [eShort, setEShort] = useState("");
  const [eFull, setEFull] = useState("");
  const [eThumbnail, setEThumbnail] = useState("");
  const [eFileType, setEFileType] = useState("");
  const [eFileSize, setEFileSize] = useState("");
  const [eRegular, setERegular] = useState("");
  const [eDiscount, setEDiscount] = useState("");
  const [eTags, setETags] = useState("");

  const catMap = useMemo(() => {
    const m: Record<string, string> = {};
    for (const c of categories) m[c._id] = c.name;
    return m;
  }, [categories]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("Please log in again.");
      const [pRes, cRes] = await Promise.all([
        fetch("/api/home/products/my", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }),
        fetch("/api/home/categories", { cache: "no-store" }),
      ]);
      const pBody = await pRes.json().catch(() => ({}));
      const cBody = await cRes.json().catch(() => ({}));
      if (!pRes.ok) throw new Error(pBody?.message || "Failed to load products.");
      setProducts(Array.isArray(pBody?.data) ? pBody.data : []);
      if (Array.isArray(cBody?.data)) setCategories(cBody.data);
    } catch (e: any) {
      setError(e?.message || "Failed to load products.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const totalPages = Math.max(1, Math.ceil(products.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(() => products.slice((safePage - 1) * perPage, safePage * perPage), [products, safePage]);
  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + 4);
    const realStart = Math.max(1, end - 4);
    for (let i = realStart; i <= end; i++) pages.push(i);
    return pages;
  }, [safePage, totalPages]);

  const openEdit = (p: Product) => {
    setEditing(p);
    setEName(p.name || "");
    setECategory(catId(p));
    setEShort(p.shortDescription || "");
    setEFull(p.fullDescription || "");
    setEThumbnail(p.thumbnail || "");
    setEFileType(p.fileType || "");
    setEFileSize(String(p.fileSize ?? ""));
    setERegular(String(p.regularPrice ?? ""));
    setEDiscount(p.discountPrice === undefined || p.discountPrice === null ? "" : String(p.discountPrice));
    setETags((p.tags || []).join(", "));
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const name = eName.trim();
    const shortDescription = eShort.trim();
    const fullDescription = eFull.trim();
    const thumbnail = eThumbnail.trim();
    const fileType = eFileType.trim();
    const fileSize = Number(eFileSize);
    const regularPrice = Number(eRegular);
    const discountPrice = eDiscount.trim() === "" ? null : Number(eDiscount);
    const tags = eTags.split(",").map((t) => t.trim()).filter(Boolean);

    if (!name) return toast.error("Name is required.");
    if (!eCategory) return toast.error("Category is required.");
    if (!shortDescription) return toast.error("Short description is required.");
    if (!fullDescription) return toast.error("Full description is required.");
    if (!thumbnail) return toast.error("Thumbnail is required.");
    if (!fileType) return toast.error("File type is required.");
    if (!eFileSize.trim() || !Number.isFinite(fileSize) || fileSize <= 0) return toast.error("File size must be a positive number.");
    if (!eRegular.trim() || !Number.isFinite(regularPrice) || regularPrice < 0) return toast.error("Regular price must be valid.");
    if (discountPrice !== null && (!Number.isFinite(discountPrice) || discountPrice < 0)) return toast.error("Discount price must be valid.");
    if (discountPrice !== null && discountPrice >= regularPrice) return toast.error("Discount price must be less than regular price.");

    setSaving(true);
    try {
      const token = await getToken();
      if (!token) { toast.error("Please log in again."); return; }
      const res = await fetch(`/api/home/products/${editing._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name,
          category: eCategory,
          shortDescription,
          fullDescription,
          thumbnail,
          fileType,
          fileSize,
          regularPrice,
          discountPrice: discountPrice === null ? "" : discountPrice,
          tags,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { toast.error(body?.message || "Could not update product."); return; }
      toast.success("Product updated.");
      const updated = body?.data || {};
      setProducts((prev) => prev.map((p) => (p._id === editing._id ? { ...p, ...updated } : p)));
      setEditing(null);
    } catch (err: any) {
      toast.error(err?.message || "Could not update product.");
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    const id = confirmDelete._id;
    setDeletingId(id);
    try {
      const token = await getToken();
      if (!token) { toast.error("Please log in again."); return; }
      const res = await fetch(`/api/home/products/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { toast.error(body?.message || "Could not delete product."); return; }
      toast.success("Product deleted.");
      setProducts((prev) => prev.filter((p) => p._id !== id));
      setConfirmDelete(null);
    } catch {
      toast.error("Could not delete product.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <SellerShell title="My Products">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-slate-400">Manage your product listings, status, and updates.</p>
        </motion.div>
        <Link href="/dashboard/seller/products/add" className="gradient-cta inline-flex items-center gap-2 self-start rounded-xl px-5 py-3 text-sm font-semibold text-white">
          <Plus className="h-4 w-4" /> Add Product
        </Link>
      </div>

      {error && <div className="mt-6 glass-card rounded-2xl border-amber-400/30 px-5 py-4 text-sm text-amber-200">{error}</div>}

      <div className="mt-8 glass-card overflow-hidden rounded-3xl">
        {loading ? (
          <div className="divide-y divide-white/10">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-5">
                <div className="h-14 w-20 animate-pulse rounded-xl bg-white/10" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 animate-pulse rounded bg-white/10" />
                  <div className="h-3 w-28 animate-pulse rounded bg-white/10" />
                </div>
                <div className="h-6 w-20 animate-pulse rounded-full bg-white/10" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
              <Package className="h-7 w-7" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-white">No products yet</h3>
            <p className="mt-2 max-w-sm text-sm text-slate-400">Create your first digital product and start selling on PixelMart.</p>
            <Link href="/dashboard/seller/products/add" className="gradient-cta mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white">
              Add your first product <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-[88px_minmax(0,1.6fr)_minmax(0,1fr)_100px_80px_90px_120px_150px] gap-4 border-b border-white/10 px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 lg:grid">
              <span>Image</span><span>Product</span><span>Category</span><span>Price</span><span>Sales</span><span>Rating</span><span>Status</span><span className="text-right">Actions</span>
            </div>
            <div className="divide-y divide-white/10">
              {paged.map((p) => (
                <div key={p._id} className="p-5">
                  <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[88px_minmax(0,1.6fr)_minmax(0,1fr)_100px_80px_90px_120px_150px] lg:items-center">
                    <div className="h-16 w-20 overflow-hidden rounded-xl bg-[#14142a]">
                      {p.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.thumbnail} alt={p.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-violet-300/60"><Package className="h-5 w-5" /></div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">{p.name}</p>
                      <p className="mt-1 text-xs text-slate-500">Created {fmtDate(p.createdAt)}</p>
                      {p.status === "rejected" && p.rejectionReason && (
                        <p className="mt-2 rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                          <span className="font-semibold">Rejection reason:</span> {p.rejectionReason}
                        </p>
                      )}
                    </div>
                    <p className="text-sm text-slate-300"><span className="mr-2 text-slate-500 lg:hidden">Category:</span>{catName(p, catMap)}</p>
                    <p className="text-sm font-medium text-white"><span className="mr-2 text-slate-500 lg:hidden">Price:</span>{money(p.discountPrice ?? p.regularPrice)}</p>
                    <p className="text-sm text-slate-300"><span className="mr-2 text-slate-500 lg:hidden">Sales:</span>{p.totalSales ?? 0}</p>
                    <p className="flex items-center gap-1 text-sm text-slate-300"><span className="mr-2 text-slate-500 lg:hidden">Rating:</span><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{Number(p.averageRating || 0).toFixed(1)}</p>
                    <div><span className="mr-2 text-slate-500 lg:hidden">Status:</span><StatusBadge status={p.status} /></div>
                    <div className="flex items-center gap-2 lg:justify-end">
                      <button onClick={() => setViewing(p)} className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white" aria-label="View"><Eye className="h-4 w-4" /></button>
                      <button onClick={() => openEdit(p)} className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => setConfirmDelete(p)} className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-red-400/20 bg-red-500/10 text-red-200 hover:bg-red-500/20" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {!loading && totalPages > 1 && (
        <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-slate-500">Page <span className="text-slate-200">{safePage}</span> of <span className="text-slate-200">{totalPages}</span> · {products.length} products</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /><span className="hidden sm:inline">Prev</span></button>
            {pageNumbers.map((n) => (
              <button key={n} onClick={() => setPage(n)} className={`h-10 min-w-[2.5rem] rounded-xl px-3 text-sm font-semibold transition ${n === safePage ? "gradient-cta text-white" : "glass-card text-slate-300 hover:border-violet-400/40 hover:text-white"}`}>{n}</button>
            ))}
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages} className="glass-card inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-200 disabled:opacity-40"><span className="hidden sm:inline">Next</span><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      {/* View modal */}
      <AnimatePresence>
        {viewing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setViewing(null)}>
            <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }} onClick={(e) => e.stopPropagation()} className="glass-card-strong max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white">{viewing.name}</h2>
                  <p className="mt-1 text-sm text-slate-400">{catName(viewing, catMap)} · {fmtDate(viewing.createdAt)}</p>
                </div>
                <button onClick={() => setViewing(null)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><X className="h-5 w-5" /></button>
              </div>
              {viewing.thumbnail && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={viewing.thumbnail} alt={viewing.name} className="mt-5 h-56 w-full rounded-2xl object-cover" />
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                <StatusBadge status={viewing.status} />
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300">Sales: {viewing.totalSales ?? 0}</span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300">Rating: {Number(viewing.averageRating || 0).toFixed(1)}</span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300">{viewing.fileType || "File"} · {Number(viewing.fileSize || 0)} MB</span>
              </div>
              {viewing.status === "rejected" && viewing.rejectionReason && (
                <div className="mt-4 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                  <span className="font-semibold">Rejection reason:</span> {viewing.rejectionReason}
                </div>
              )}
              <p className="mt-5 text-sm text-slate-300">{viewing.shortDescription}</p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-400">{viewing.fullDescription}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                {viewing.status === "approved" && (
                  <Link href={`/products/${viewing._id}`} className="gradient-cta inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white">View public page <ArrowRight className="h-4 w-4" /></Link>
                )}
                <button onClick={() => { setViewing(null); openEdit(viewing); }} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/[0.08]"><Pencil className="h-4 w-4" /> Edit product</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit modal */}
      <AnimatePresence>
        {editing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => !saving && setEditing(null)}>
            <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }} onClick={(e) => e.stopPropagation()} className="glass-card-strong max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white">Edit product</h2>
                  <p className="mt-1 text-sm text-slate-400">Changes to core fields may move the product back to pending review.</p>
                </div>
                <button onClick={() => !saving && setEditing(null)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={saveEdit} className="mt-6 space-y-5">
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label className={labelCls}>Name *</label>
                    <input value={eName} onChange={(e) => setEName(e.target.value)} className={inputCls} required />
                  </div>
                  <div>
                    <label className={labelCls}>Category *</label>
                    <select value={eCategory} onChange={(e) => setECategory(e.target.value)} className={inputCls} required>
                      <option value="" className="bg-[#0b0b1a]">Select a category</option>
                      {categories.map((c) => <option key={c._id} value={c._id} className="bg-[#0b0b1a]">{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Tags (comma separated)</label>
                    <input value={eTags} onChange={(e) => setETags(e.target.value)} className={inputCls} />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelCls}>Short description *</label>
                    <textarea value={eShort} onChange={(e) => setEShort(e.target.value)} rows={3} className={inputCls} required />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelCls}>Full description *</label>
                    <textarea value={eFull} onChange={(e) => setEFull(e.target.value)} rows={5} className={inputCls} required />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelCls}>Thumbnail URL *</label>
                    <input value={eThumbnail} onChange={(e) => setEThumbnail(e.target.value)} className={inputCls} required />
                  </div>
                  <div>
                    <label className={labelCls}>File type *</label>
                    <input value={eFileType} onChange={(e) => setEFileType(e.target.value)} className={inputCls} required />
                  </div>
                  <div>
                    <label className={labelCls}>File size (MB) *</label>
                    <input value={eFileSize} onChange={(e) => setEFileSize(e.target.value)} type="number" min="0" step="0.01" className={inputCls} required />
                  </div>
                  <div>
                    <label className={labelCls}>Regular price (USD) *</label>
                    <input value={eRegular} onChange={(e) => setERegular(e.target.value)} type="number" min="0" step="0.01" className={inputCls} required />
                  </div>
                  <div>
                    <label className={labelCls}>Discount price (USD)</label>
                    <input value={eDiscount} onChange={(e) => setEDiscount(e.target.value)} type="number" min="0" step="0.01" className={inputCls} placeholder="Optional" />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3">
                  <button type="button" onClick={() => setEditing(null)} disabled={saving} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/[0.08] disabled:opacity-60">Cancel</button>
                  <button type="submit" disabled={saving} className="gradient-cta inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirm */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => !deletingId && setConfirmDelete(null)}>
            <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }} onClick={(e) => e.stopPropagation()} className="glass-card-strong w-full max-w-md rounded-3xl p-6">
              <h2 className="text-xl font-bold text-white">Delete product?</h2>
              <p className="mt-2 text-sm text-slate-400">This will permanently delete <span className="text-slate-200">{confirmDelete.name}</span>. This action can&apos;t be undone.</p>
              <div className="mt-6 flex items-center justify-end gap-3">
                <button type="button" onClick={() => setConfirmDelete(null)} disabled={!!deletingId} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/[0.08] disabled:opacity-60">Cancel</button>
                <button type="button" onClick={doDelete} disabled={!!deletingId} className="inline-flex items-center gap-2 rounded-xl border border-red-400/25 bg-red-500/15 px-5 py-2.5 text-sm font-semibold text-red-200 hover:bg-red-500/20 disabled:opacity-60">
                  {deletingId && <Loader2 className="h-4 w-4 animate-spin" />} Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </SellerShell>
  );
}
