"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useSession } from "@/lib/auth-client";
import { getAuthToken } from "@/lib/api";

const WISHLIST_ENDPOINT = "/api/home/users/me/wishlist";

interface WishlistContextValue {
  wishlist: string[];
  loading: boolean;
  isWishlisted: (productId: string) => boolean;
  toggle: (productId: string, callbackUrl?: string) => Promise<boolean | null>;
  refresh: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!userId) {
      setWishlist([]);
      return;
    }
    setLoading(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        setWishlist([]);
        return;
      }
      const res = await fetch(WISHLIST_ENDPOINT, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        const list = body?.data?.wishlist ?? body?.wishlist;
        setWishlist(Array.isArray(list) ? list.filter((id: unknown): id is string => typeof id === "string") : []);
      }
    } catch {
      // Keep the current state; user can retry via a heart action.
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (isPending) return;
    void refresh();
  }, [isPending, refresh]);

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist],
  );

  const toggle = useCallback(
    async (productId: string, callbackUrl?: string): Promise<boolean | null> => {
      if (!userId) {
        const target = callbackUrl || pathname || "/";
        toast("Please sign in to save your wishlist", { icon: "💜" });
        router.push(`/login?callbackUrl=${encodeURIComponent(target)}`);
        return null;
      }

      try {
        const token = await getAuthToken();
        if (!token) {
          toast.error("Please log in again to continue.");
          router.push(`/login?callbackUrl=${encodeURIComponent(callbackUrl || pathname || "/")}`);
          return null;
        }

        const res = await fetch(WISHLIST_ENDPOINT, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ productId }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast.error(body?.message || "Could not update wishlist");
          return null;
        }

        const list = body?.data?.wishlist ?? body?.wishlist;
        const next = Array.isArray(list)
          ? list.filter((id: unknown): id is string => typeof id === "string")
          : wishlist.filter((id) => id !== productId);
        const nowWishlisted = typeof body?.data?.wishlisted === "boolean"
          ? body.data.wishlisted
          : next.includes(productId);

        setWishlist(next);
        toast.success(nowWishlisted ? "Added to wishlist" : "Removed from wishlist");
        return nowWishlisted;
      } catch {
        toast.error("Could not update wishlist");
        return null;
      }
    },
    [userId, pathname, router, wishlist],
  );

  const value = useMemo(
    () => ({ wishlist, loading, isWishlisted, toggle, refresh }),
    [wishlist, loading, isWishlisted, toggle, refresh],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
