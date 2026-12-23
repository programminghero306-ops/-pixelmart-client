"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ImagePlus, Loader2, Plus, Trash2, UploadCloud } from "lucide-react";
import toast from "react-hot-toast";
import SellerShell from "../../SellerShell";

type Category = { _id: string; name: string; slug: string };

async function getToken() {
  try {
    const res = await fetch("/api/auth/token", { credentials: "include" });
    const body = await res.json().catch(() => ({}));
    return typeof body?.token === "string" ? body.token : null;
  } catch {
    return null;
  }
}

async function uploadToImgbb(file: File): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
  if (!apiKey) throw new Error("Image upload is not configured (missing imgbb API key).");
  const formData = new FormData();
  formData.append("image", file);
  const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, { method: "POST", body: formData });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error?.message || "Image upload failed.");
  }
  return data.data.url as string;
}

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20";
const labelCls = "mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400";

export default function AddProductPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [previewImages, setPreviewImages] = useState<string[]>([]);
  const [fileKey, setFileKey] = useState("");
  const [fileType, setFileType] = useState("");
  const [fileSize, setFileSize] = useState("");
  const [regularPrice, setRegularPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [tags, setTags] = useState("");

  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingPreview, setUploadingPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/home/categories", { cache: "no-store" });
        const body = await res.json().catch(() => ({}));
        if (active && Array.isArray(body?.data)) setCategories(body.data);
      } finally {
        if (active) setLoadingCats(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleThumbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Thumbnail must be an image file.");
      return;
    }
    setUploadingThumb(true);
    try {
      const url = await uploadToImgbb(file);
      setThumbnail(url);
      toast.success("Thumbnail uploaded.");
    } catch (err: any) {
      toast.error(err?.message || "Thumbnail upload failed.");
    } finally {
      setUploadingThumb(false);
      e.target.value = "";
    }
  };

  const handlePreviewUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const invalid = files.find((f) => !f.type.startsWith("image/"));
    if (invalid) {
      toast.error("Preview files must be images.");
      return;
    }
    setUploadingPreview(true);
    try {
      const urls: string[] = [];
      for (const file of files) {
        urls.push(await uploadToImgbb(file));
      }
      setPreviewImages((prev) => [...prev, ...urls]);
      toast.success(`${urls.length} preview image${urls.length > 1 ? "s" : ""} uploaded.`);
    } catch (err: any) {
      toast.error(err?.message || "Preview upload failed.");
    } finally {
      setUploadingPreview(false);
      e.target.value = "";
    }
  };

  const removePreview = (url: string) => setPreviewImages((prev) => prev.filter((u) => u !== url));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = name.trim();
    const trimmedShort = shortDescription.trim();
    const trimmedFull = fullDescription.trim();
    const trimmedThumb = thumbnail.trim();
    const trimmedFileKey = fileKey.trim();
    const trimmedFileType = fileType.trim();
    const sizeNum = Number(fileSize);
    const priceNum = Number(regularPrice);
    const discountNum = discountPrice.trim() === "" ? undefined : Number(discountPrice);
    const tagList = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    if (!trimmedName) return toast.error("Product name is required.");
    if (!category) return toast.error("Please select a category.");
    if (!trimmedShort) return toast.error("Short description is required.");
    if (!trimmedFull) return toast.error("Full description is required.");
    if (!trimmedThumb) return toast.error("Thumbnail image is required.");
    if (!trimmedFileKey) return toast.error("Digital file link/key is required.");
    if (!trimmedFileType) return toast.error("File type is required.");
    if (!fileSize.trim() || !Number.isFinite(sizeNum) || sizeNum <= 0)
      return toast.error("File size must be a positive number.");
    if (!regularPrice.trim() || !Number.isFinite(priceNum) || priceNum < 0)
      return toast.error("Regular price must be a valid number.");
    if (discountNum !== undefined && (!Number.isFinite(discountNum) || discountNum < 0))
      return toast.error("Discount price must be a valid number.");
    if (discountNum !== undefined && discountNum >= priceNum)
      return toast.error("Discount price must be less than regular price.");

    setSubmitting(true);
    try {
      const token = await getToken();
      if (!token) {
        toast.error("Please log in again.");
        return;
      }
      const res = await fetch("/api/home/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: trimmedName,
          category,
          shortDescription: trimmedShort,
          fullDescription: trimmedFull,
          thumbnail: trimmedThumb,
          previewImages,
          fileKey: trimmedFileKey,
          fileType: trimmedFileType,
          fileSize: sizeNum,
          regularPrice: priceNum,
          ...(discountNum !== undefined ? { discountPrice: discountNum } : {}),
          tags: tagList,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(body?.message || "Could not create product.");
        return;
      }
      toast.success("Product submitted for approval (pending).");
      router.push("/dashboard/seller/products");
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Could not create product.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SellerShell title="Add Product">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Link href="/dashboard/seller/products" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to My Products
        </Link>
        <p className="mt-3 text-slate-400">Create a new digital product. New submissions are reviewed before publishing (status: pending).</p>
      </motion.div>

      <motion.form
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        onSubmit={handleSubmit}
        className="mt-8 space-y-6"
      >
        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white">Product details</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className={labelCls}>Product name *</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="e.g. Neon UI Icon Pack" required />
            </div>
            <div>
              <label className={labelCls}>Category *</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls} required>
                <option value="" className="bg-[#0b0b1a]">
                  {loadingCats ? "Loading categories..." : "Select a category"}
                </option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id} className="bg-[#0b0b1a]">
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Tags (comma separated)</label>
              <input value={tags} onChange={(e) => setTags(e.target.value)} className={inputCls} placeholder="ui, icons, neon" />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Short description *</label>
              <textarea value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} rows={3} className={inputCls} placeholder="A brief summary shown on product cards." required />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Full description *</label>
              <textarea value={fullDescription} onChange={(e) => setFullDescription(e.target.value)} rows={6} className={inputCls} placeholder="Describe what's included, usage, and details." required />
            </div>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white">Media</h2>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <label className={labelCls}>Thumbnail image *</label>
              <div className="flex items-start gap-4">
                <div className="h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#14142a]">
                  {thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumbnail} alt="Thumbnail preview" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-500">
                      <ImagePlus className="h-7 w-7" />
                    </div>
                  )}
                </div>
                <div className="flex-1 space-y-3">
                  <input value={thumbnail} onChange={(e) => setThumbnail(e.target.value)} className={inputCls} placeholder="https://... or upload" />
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/[0.08]">
                    {uploadingThumb ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                    {uploadingThumb ? "Uploading..." : "Upload thumbnail"}
                    <input type="file" accept="image/*" className="hidden" onChange={handleThumbUpload} disabled={uploadingThumb} />
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label className={labelCls}>Preview images</label>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/[0.08]">
                {uploadingPreview ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {uploadingPreview ? "Uploading..." : "Upload preview images"}
                <input type="file" accept="image/*" multiple className="hidden" onChange={handlePreviewUpload} disabled={uploadingPreview} />
              </label>
              {previewImages.length > 0 && (
                <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {previewImages.map((url) => (
                    <div key={url} className="group relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-[#14142a]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="Preview" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removePreview(url)}
                        className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-black/60 text-white opacity-90 hover:bg-red-500/80"
                        aria-label="Remove preview image"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-3 text-xs text-slate-500">Upload one or more preview images (imgbb). You can also paste a thumbnail URL manually.</p>
            </div>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white">File & pricing</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className={labelCls}>Digital file link / key *</label>
              <input value={fileKey} onChange={(e) => setFileKey(e.target.value)} className={inputCls} placeholder="Secure file URL or storage key" required />
              <p className="mt-2 text-xs text-slate-500">This is delivered to buyers after a successful purchase. Keep it private.</p>
            </div>
            <div>
              <label className={labelCls}>File type *</label>
              <input value={fileType} onChange={(e) => setFileType(e.target.value)} className={inputCls} placeholder="e.g. ZIP, PSD, Figma, MP4" required />
            </div>
            <div>
              <label className={labelCls}>File size (MB) *</label>
              <input value={fileSize} onChange={(e) => setFileSize(e.target.value)} type="number" min="0" step="0.01" className={inputCls} placeholder="e.g. 25" required />
            </div>
            <div>
              <label className={labelCls}>Regular price (USD) *</label>
              <input value={regularPrice} onChange={(e) => setRegularPrice(e.target.value)} type="number" min="0" step="0.01" className={inputCls} placeholder="e.g. 29" required />
            </div>
            <div>
              <label className={labelCls}>Discount price (USD)</label>
              <input value={discountPrice} onChange={(e) => setDiscountPrice(e.target.value)} type="number" min="0" step="0.01" className={inputCls} placeholder="Optional" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={submitting || uploadingThumb || uploadingPreview}
            className="gradient-cta inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {submitting ? "Submitting..." : "Submit for review"}
          </button>
          <p className="text-sm text-slate-500">Status will be <span className="text-amber-200">pending</span> until admin approval.</p>
        </div>
      </motion.form>
    </SellerShell>
  );
}
