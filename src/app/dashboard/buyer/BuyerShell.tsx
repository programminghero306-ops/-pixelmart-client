"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Compass, Heart, Home, LayoutDashboard, LogOut, Menu, ShoppingBag, Sparkles, Star, User, X } from "lucide-react";
import { useSession, signOut } from "@/lib/auth-client";
import { useWishlist } from "@/lib/wishlist";

const NAV = [
  { href: "/dashboard/buyer", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/buyer/purchases", label: "My Purchases", icon: ShoppingBag },
  { href: "/dashboard/buyer/wishlist", label: "Wishlist", icon: Heart },
  { href: "/dashboard/buyer/reviews", label: "My Reviews", icon: Star },
  { href: "/dashboard/buyer/profile", label: "Profile", icon: User },
];

export default function BuyerShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const { wishlist } = useWishlist();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      router.replace(`/login?callbackUrl=${encodeURIComponent(pathname || "/dashboard/buyer")}`);
      return;
    }
    const role = (session.user as any)?.role || "buyer";
    if (role !== "buyer") router.replace("/unauthorized");
  }, [isPending, session, router, pathname]);

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  if (isPending) return <LoadingScreen text="Loading session..." />;
  if (!session?.user) return <LoadingScreen text="Redirecting to login..." />;
  const user = session.user as any;
  const role = user?.role || "buyer";
  if (role !== "buyer") return <LoadingScreen text="Redirecting..." />;

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="px-6 py-6">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-white">
          <span className="gradient-cta flex h-9 w-9 items-center justify-center rounded-xl">
            <Sparkles className="h-5 w-5 text-white" />
          </span>
          Pixel<span className="text-gradient">Mart</span>
        </Link>
        <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Buyer Dashboard</p>
      </div>
      <nav className="flex-1 space-y-1.5 px-3">
        {NAV.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                active
                  ? "bg-gradient-to-r from-violet-500/25 to-cyan-500/10 text-white ring-1 ring-violet-400/25 shadow-[0_0_24px_rgba(124,92,255,0.12)]"
                  : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <Icon className={`h-4.5 w-4.5 ${active ? "text-violet-300" : ""}`} />
              <span>{item.label}</span>
              {item.href === "/dashboard/buyer/wishlist" && wishlist.length > 0 && (
                <span className="ml-auto inline-flex min-w-[22px] items-center justify-center rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-[0_0_12px_-2px_rgba(232,121,249,0.7)]">
                  {wishlist.length}
                </span>
              )}
              {active && (
                <span className={`${item.href === "/dashboard/buyer/wishlist" && wishlist.length > 0 ? "" : "ml-auto"} h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#22d3ee]`} />
              )}
            </Link>
          );
        })}
      </nav>
      <div className="mx-3 mt-3 border-t border-white/10 pt-3">
        <p className="px-4 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">
          Public site
        </p>
        <nav className="space-y-1.5">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-white/[0.04] hover:text-white"
          >
            <Home className="h-[18px] w-[18px]" />
            <span>Back to Home</span>
          </Link>
          <Link
            href="/explore"
            className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-white/[0.04] hover:text-white"
          >
            <Compass className="h-[18px] w-[18px]" />
            <span>Explore Products</span>
          </Link>
        </nav>
      </div>
      <div className="border-t border-white/10 p-4">
        <button
          onClick={() => signOut({ fetchOptions: { onSuccess: () => router.push("/login") } })}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-400 transition hover:bg-red-500/10 hover:text-red-200"
        >
          <LogOut className="h-4.5 w-4.5" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050510] text-slate-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-grid absolute inset-0 opacity-40" />
        <div className="absolute -left-40 top-0 h-[480px] w-[480px] rounded-full bg-violet-700/15 blur-[130px]" />
        <div className="absolute right-[-120px] top-[300px] h-[420px] w-[420px] rounded-full bg-cyan-500/10 blur-[130px]" />
      </div>

      <div className="relative flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="hidden w-72 shrink-0 border-r border-white/10 bg-[#080818]/80 backdrop-blur-2xl lg:block">
          <div className="sticky top-0 h-screen">{SidebarContent}</div>
        </aside>

        {/* Mobile sidebar */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)} />
              <motion.aside initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: "spring", stiffness: 320, damping: 30 }} className="fixed inset-y-0 left-0 z-50 w-72 border-r border-white/10 bg-[#080818]/95 backdrop-blur-2xl lg:hidden">
                <button onClick={() => setMobileOpen(false)} className="absolute right-4 top-5 rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white" aria-label="Close menu"><X className="h-5 w-5" /></button>
                {SidebarContent}
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060612]/70 backdrop-blur-2xl">
            <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3">
                <button onClick={() => setMobileOpen(true)} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 lg:hidden" aria-label="Open menu">
                  <Menu className="h-5 w-5" />
                </button>
                <div>
                  <p className="text-xs text-slate-500">Dashboard</p>
                  <h1 className="text-lg font-bold text-white sm:text-xl">{title}</h1>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-xs font-semibold capitalize text-violet-200 sm:inline-flex">
                  {role}
                </span>
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-1.5 pr-3">
                  {user?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.image} alt={user.name || "User"} className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 text-xs font-bold text-white">
                      {(user?.name || "U").charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="hidden sm:block">
                    <p className="text-sm font-medium text-white leading-tight">{user?.name || "User"}</p>
                    <p className="text-[11px] text-slate-500 leading-tight">{user?.email}</p>
                  </div>
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}

function LoadingScreen({ text }: { text: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050510] text-slate-100">
      <div className="text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-violet-500/30 border-t-violet-400" />
        <p className="mt-4 text-sm text-slate-400">{text}</p>
      </div>
    </div>
  );
}
