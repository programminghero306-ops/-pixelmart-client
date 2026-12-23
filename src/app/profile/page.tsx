"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Mail, Phone, Save, Shield, User } from "lucide-react";
import toast from "react-hot-toast";
import { Navbar } from "@/components/Navbar";
import { useSession, authClient } from "@/lib/auth-client";

export default function ProfilePage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user as any;

  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/profile")}`);
    }
  }, [isPending, session, router]);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setImage(user.image || "");
      setPhone(user.phone || "");
      setBio(user.bio || "");
    }
  }, [user?.id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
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

  if (isPending || !session?.user) {
    return (
      <div className="min-h-screen bg-[#050510] text-slate-100">
        <Navbar />
        <div className="flex items-center justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-violet-300" /></div>
      </div>
    );
  }

  const role = user?.role || "buyer";
  const status = user?.status || "active";

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-60" />
        <div className="absolute -left-40 top-0 h-[480px] w-[480px] rounded-full bg-violet-700/20 blur-[130px]" />
        <div className="absolute right-[-120px] top-[200px] h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-[130px]" />
      </div>
      <Navbar />
      <main className="relative mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">Account</p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">Your <span className="text-gradient">Profile</span></h1>
          <p className="mt-3 text-slate-400">Manage your personal information and account details.</p>
        </motion.div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-card-strong rounded-3xl p-6 sm:p-8 lg:col-span-4">
            <div className="flex flex-col items-center text-center">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt={name || "Profile"} className="h-24 w-24 rounded-full border border-white/15 object-cover" />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 text-3xl font-bold text-white">
                  {(name || user?.email || "U").charAt(0).toUpperCase()}
                </div>
              )}
              <h2 className="mt-5 text-xl font-bold text-white">{user?.name || "User"}</h2>
              <p className="mt-1 text-sm text-slate-400">{user?.email}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <span className="rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-xs font-semibold capitalize text-violet-200">{role}</span>
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${status === "active" ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-200" : "border-red-400/25 bg-red-500/10 text-red-200"}`}>{status}</span>
              </div>
            </div>

            <div className="mt-8 space-y-4 border-t border-white/10 pt-6 text-sm">
              <div className="flex items-center gap-3 text-slate-300"><Mail className="h-4 w-4 text-violet-300" /><span className="truncate">{user?.email}</span></div>
              <div className="flex items-center gap-3 text-slate-300"><Phone className="h-4 w-4 text-violet-300" /><span>{user?.phone || "No phone added"}</span></div>
              <div className="flex items-center gap-3 text-slate-300"><Shield className="h-4 w-4 text-violet-300" /><span className="capitalize">Role: {role} (managed by system)</span></div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="glass-card rounded-3xl p-6 sm:p-8 lg:col-span-8">
            <h2 className="text-xl font-bold text-white">Edit profile</h2>
            <p className="mt-1 text-sm text-slate-400">Update your public information. Role and status are not editable.</p>

            <form onSubmit={handleSave} className="mt-8 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Full name</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input value={name} onChange={(e) => setName(e.target.value)} required
                      className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
                      placeholder="Your name" />
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Phone</label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input value={phone} onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
                      placeholder="Phone number" />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Avatar image URL</label>
                <input value={image} onChange={(e) => setImage(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
                  placeholder="https://..." />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Bio</label>
                <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={5} maxLength={300}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
                  placeholder="Tell buyers a bit about yourself..." />
                <p className="mt-2 text-xs text-slate-500">{bio.length}/300</p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Email (read-only)</label>
                  <input value={user?.email || ""} readOnly className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-400 outline-none" />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Account status (read-only)</label>
                  <input value={`${role} / ${status}`} readOnly className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-400 outline-none capitalize" />
                </div>
              </div>

              <motion.button type="submit" disabled={saving} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                className="gradient-cta inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white disabled:opacity-60">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save changes
              </motion.button>
            </form>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
