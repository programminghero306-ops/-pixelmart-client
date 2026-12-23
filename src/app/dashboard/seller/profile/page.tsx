"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Mail, Phone, Save, Shield, Star, Store, User } from "lucide-react";
import toast from "react-hot-toast";
import SellerShell from "../SellerShell";
import { useSession, authClient } from "@/lib/auth-client";

type SellerApplication = {
  storeName?: string;
  storeDescription?: string;
  status?: string;
  appliedAt?: string;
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

export default function SellerProfilePage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user as any;

  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);

  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [avgRating, setAvgRating] = useState<number>(0);
  const [loadingPublic, setLoadingPublic] = useState(true);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setImage(user.image || "");
      setPhone(user.phone || "");
      setBio(user.bio || "");
    }
  }, [user?.id, user?.name, user?.image, user?.phone, user?.bio]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingPublic(true);
      try {
        const token = await getToken();
        if (!token) return;
        const [appRes, statsRes] = await Promise.all([
          fetch("/api/home/seller/application-status", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }),
          fetch("/api/home/seller/stats", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }),
        ]);
        const appBody = await appRes.json().catch(() => ({}));
        const statsBody = await statsRes.json().catch(() => ({}));
        if (!active) return;
        setApplication(appBody?.data?.sellerApplication ?? null);
        setAvgRating(Number(statsBody?.data?.averageRating) || 0);
      } finally {
        if (active) setLoadingPublic(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required.");
      return;
    }
    setSaving(true);
    try {
      const { error } = await authClient.updateUser({
        name: name.trim(),
        image: image.trim() || undefined,
        // @ts-expect-error additional fields configured in Better Auth
        phone: phone.trim(),
        bio: bio.trim(),
      });
      if (error) {
        toast.error(error.message || "Could not update profile.");
        return;
      }
      toast.success("Profile updated.");
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  if (isPending) {
    return (
      <SellerShell title="Profile">
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-violet-300" />
        </div>
      </SellerShell>
    );
  }
  if (!user) return null;

  const role = user?.role || "seller";
  const status = user?.status || "active";
  const storeName = application?.storeName || "No store name";
  const storeDescription = application?.storeDescription || "No store description available.";

  return (
    <SellerShell title="Profile">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-slate-400">Manage your account details and public seller profile info.</p>
      </motion.div>

      <div className="mt-8 grid gap-8 xl:grid-cols-12">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 xl:col-span-4">
          <div className="glass-card-strong rounded-3xl p-6 sm:p-8">
            <div className="flex flex-col items-center text-center">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt={name || "Profile"} className="h-24 w-24 rounded-full border border-white/15 object-cover" />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 text-3xl font-bold text-white">
                  {(name || user?.email || "U").charAt(0).toUpperCase()}
                </div>
              )}
              <h2 className="mt-5 text-xl font-bold text-white">{name || user?.name || "User"}</h2>
              <p className="mt-1 text-sm text-slate-400">{user?.email}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <span className="rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-xs font-semibold capitalize text-violet-200">{role}</span>
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${status === "active" ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-200" : "border-red-400/25 bg-red-500/10 text-red-200"}`}>{status}</span>
              </div>
            </div>

            <div className="mt-8 space-y-4 border-t border-white/10 pt-6 text-sm">
              <div className="flex items-center gap-3 text-slate-300"><Mail className="h-4 w-4 text-violet-300" /><span className="truncate">{user?.email}</span></div>
              <div className="flex items-center gap-3 text-slate-300"><Phone className="h-4 w-4 text-violet-300" /><span>{phone || user?.phone || "No phone added"}</span></div>
              <div className="flex items-center gap-3 text-slate-300"><Shield className="h-4 w-4 text-violet-300" /><span className="capitalize">Role: {role} (managed by system)</span></div>
            </div>
          </div>

          <div className="glass-card rounded-3xl p-6">
            <div className="flex items-center gap-2">
              <Store className="h-5 w-5 text-cyan-300" />
              <h3 className="text-lg font-bold text-white">Public seller profile</h3>
            </div>
            {loadingPublic ? (
              <div className="mt-5 space-y-3">
                <div className="h-4 w-40 animate-pulse rounded bg-white/10" />
                <div className="h-4 w-full animate-pulse rounded bg-white/10" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-white/10" />
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Store name</p>
                  <p className="mt-1 text-sm font-medium text-white">{storeName}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Store description</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">{storeDescription}</p>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Average rating</p>
                    <div className="mt-1 flex items-center gap-2">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <span className="text-sm font-semibold text-white">{avgRating.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Application</p>
                    <p className="mt-1 text-sm capitalize text-slate-300">{application?.status || "—"}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="glass-card rounded-3xl p-6 sm:p-8 xl:col-span-8">
          <h2 className="text-xl font-bold text-white">Edit profile</h2>
          <p className="mt-1 text-sm text-slate-400">Update your personal account fields. Store details come from your seller application.</p>

          <form onSubmit={handleSave} className="mt-8 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Full name</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input value={name} onChange={(e) => setName(e.target.value)} required className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20" placeholder="Your name" />
                </div>
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Phone</label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20" placeholder="Phone number" />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Avatar image URL</label>
              <input value={image} onChange={(e) => setImage(e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20" placeholder="https://..." />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Bio</label>
              <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={5} maxLength={300} className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20" placeholder="Tell buyers a bit about yourself..." />
              <p className="mt-2 text-xs text-slate-500">{bio.length}/300</p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Email (read-only)</label>
                <input value={user?.email || ""} readOnly className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-400 outline-none" />
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Account status (read-only)</label>
                <input value={`${role} / ${status}`} readOnly className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm capitalize text-slate-400 outline-none" />
              </div>
            </div>

            <motion.button type="submit" disabled={saving} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }} className="gradient-cta inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white disabled:opacity-60">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save changes
            </motion.button>
          </form>
        </motion.div>
      </div>
    </SellerShell>
  );
}
