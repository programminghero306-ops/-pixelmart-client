"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, Clock3, Loader2, Rocket, ShieldCheck, Store, Wallet, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { Navbar } from "@/components/Navbar";
import { useSession } from "@/lib/auth-client";

type AppStatus = "pending" | "approved" | "rejected" | null;

async function getToken() {
  try {
    const res = await fetch("/api/auth/token", { credentials: "include" });
    const body = await res.json().catch(() => ({}));
    return typeof body?.token === "string" ? body.token : null;
  } catch { return null; }
}

export default function BecomeSellerPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user as { role?: string; name?: string } | undefined;

  const [status, setStatus] = useState<AppStatus>(null);
  const [storeName, setStoreName] = useState("");
  const [storeDescription, setStoreDescription] = useState("");
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/become-a-seller")}`);
      return;
    }
    let active = true;
    (async () => {
      setLoadingStatus(true);
      const token = await getToken();
      if (!token) { if (active) setLoadingStatus(false); return; }
      try {
        const res = await fetch("/api/home/seller/application-status", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const body = await res.json().catch(() => ({}));
        if (!active) return;
        const app = body?.data?.sellerApplication;
        const role = body?.data?.role;
        if (role === "seller" || app?.status === "approved") setStatus("approved");
        else if (app?.status === "pending") setStatus("pending");
        else if (app?.status === "rejected") setStatus("rejected");
        else setStatus(null);
        if (app?.storeName) setStoreName(app.storeName);
        if (app?.storeDescription) setStoreDescription(app.storeDescription);
      } finally {
        if (active) setLoadingStatus(false);
      }
    })();
    return () => { active = false; };
  }, [isPending, session, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim() || !storeDescription.trim()) {
      toast.error("Store name and description are required.");
      return;
    }
    setSubmitting(true);
    try {
      const token = await getToken();
      if (!token) { toast.error("Please log in again."); router.push("/login?callbackUrl=%2Fbecome-a-seller"); return; }
      const res = await fetch("/api/home/seller/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ storeName: storeName.trim(), storeDescription: storeDescription.trim() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { toast.error(body?.message || "Could not submit application."); return; }
      toast.success("Application submitted!");
      setStatus("pending");
    } catch {
      toast.error("Could not submit application.");
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = status === "pending" ? (
    <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-200"><Clock3 className="h-3.5 w-3.5" /> Pending review</span>
  ) : status === "approved" ? (
    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-200"><BadgeCheck className="h-3.5 w-3.5" /> Approved</span>
  ) : status === "rejected" ? (
    <span className="inline-flex items-center gap-2 rounded-full border border-red-400/25 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-200"><XCircle className="h-3.5 w-3.5" /> Rejected</span>
  ) : null;

  if (isPending || (!session?.user)) {
    return (
      <div className="min-h-screen bg-[#050510] text-slate-100">
        <Navbar />
        <div className="flex items-center justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-violet-300" /></div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050510] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-60" />
        <div className="absolute -left-40 top-0 h-[480px] w-[480px] rounded-full bg-violet-700/20 blur-[130px]" />
        <div className="absolute right-[-120px] top-[200px] h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-[130px]" />
      </div>
      <Navbar />
      <main className="relative mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-200">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#22d3ee]" /> Creator program
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Become a <span className="text-gradient">Seller</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-400">Turn your digital skills into income. Sell templates, UI kits, code, and more to a growing community of creators.</p>
          {statusBadge && <div className="mt-5">{statusBadge}</div>}
        </motion.div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            { icon: Store, title: "Sell to thousands", desc: "Reach buyers actively looking for premium digital assets." },
            { icon: Wallet, title: "Instant payouts", desc: "Secure Stripe-powered payments with transparent sales tracking." },
            { icon: Rocket, title: "Creator tools", desc: "Manage products, sales, and reviews from your seller dashboard." },
          ].map(({ icon: Icon, title, desc }, i) => (
            <motion.div key={title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="glass-card rounded-3xl p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{desc}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-card-strong rounded-3xl p-6 sm:p-8 lg:col-span-7">
            <h2 className="text-2xl font-bold text-white">Seller application</h2>
            <p className="mt-2 text-sm text-slate-400">Tell us about your store. Our team will review your application.</p>

            {loadingStatus ? (
              <div className="mt-8 flex items-center gap-3 text-slate-400"><Loader2 className="h-5 w-5 animate-spin" /> Loading application status...</div>
            ) : status === "approved" ? (
              <div className="mt-8">
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-5">
                  <p className="font-semibold text-emerald-200">Your seller account is approved.</p>
                  <p className="mt-1 text-sm text-emerald-100/80">You can now create products and manage sales from your dashboard.</p>
                </div>
                <Link href="/dashboard/seller" className="gradient-cta mt-6 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white">
                  Go to Seller Dashboard <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : status === "pending" ? (
              <div className="mt-8 rounded-2xl border border-amber-400/20 bg-amber-500/10 p-5">
                <p className="font-semibold text-amber-200">Your application is under review.</p>
                <p className="mt-1 text-sm text-amber-100/80">We&apos;ll update your status once an admin reviews it. You can check back here anytime.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                {status === "rejected" && (
                  <div className="rounded-2xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-200">
                    Your previous application was not approved. You can update your details and apply again.
                  </div>
                )}
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Store name</label>
                  <input value={storeName} onChange={(e) => setStoreName(e.target.value)} required maxLength={80}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
                    placeholder="e.g. Northstar Studio" />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Store description</label>
                  <textarea value={storeDescription} onChange={(e) => setStoreDescription(e.target.value)} required rows={5} maxLength={500}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
                    placeholder="What do you create? Who is it for?" />
                  <p className="mt-2 text-xs text-slate-500">{storeDescription.length}/500</p>
                </div>
                <motion.button type="submit" disabled={submitting} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                  className="gradient-cta inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white disabled:opacity-60">
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {status === "rejected" ? "Reapply as seller" : "Submit application"}
                </motion.button>
              </form>
            )}
          </motion.div>

          <div className="glass-card rounded-3xl p-6 lg:col-span-5">
            <h3 className="text-lg font-bold text-white">Before you apply</h3>
            <div className="mt-5 space-y-4">
              {[
                "You must be logged in as a buyer to apply.",
                "Applications are reviewed by the PixelMart admin team.",
                "Approved sellers can publish products for review and sale.",
                "Keep your store name clear and professional.",
              ].map((text) => (
                <div key={text} className="flex items-start gap-3 text-sm text-slate-300">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                  <span>{text}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Signed in as</p>
              <p className="mt-2 font-semibold text-white">{user?.name || "User"}</p>
              <p className="text-sm text-slate-400 capitalize">{user?.role || "buyer"}</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
