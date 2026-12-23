"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { getAuthToken } from "@/lib/api";
import type { CartItem } from "@/lib/cart";

const COUPON_KEY = "pixelmart_applied_coupon";
const VALIDATE_ENDPOINT = "/api/home/orders/validate-coupon";

interface AppliedCoupon {
  code: string;
  discountPercent: number;
}

interface CouponContextValue {
  coupon: AppliedCoupon | null;
  applying: boolean;
  apply: (rawCode: string) => Promise<boolean>;
  remove: () => void;
  clear: () => void;
}

const CouponContext = createContext<CouponContextValue | null>(null);

export function couponTotals(items: CartItem[], discountPercent: number) {
  const baseTotal = Number(
    items.reduce((sum, i) => sum + (Number(i.price) || 0), 0).toFixed(2),
  );
  const percent = Number.isFinite(discountPercent) ? discountPercent : 0;
  const finalTotal = Number(
    items
      .reduce(
        (sum, i) => sum + Number((Number(i.price) * (1 - percent / 100)).toFixed(2)),
        0,
      )
      .toFixed(2),
  );
  const couponDiscount = Math.max(0, Number((baseTotal - finalTotal).toFixed(2)));
  return { couponDiscount, finalTotal };
}

export function CouponProvider({ children }: { children: React.ReactNode }) {
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(COUPON_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as Partial<AppliedCoupon>;
      if (typeof parsed.code === "string" && typeof parsed.discountPercent === "number") {
        setCoupon({ code: parsed.code, discountPercent: parsed.discountPercent });
      }
    } catch {
      window.sessionStorage.removeItem(COUPON_KEY);
    }
  }, []);

  const persist = useCallback((next: AppliedCoupon | null) => {
    setCoupon(next);
    try {
      if (next) window.sessionStorage.setItem(COUPON_KEY, JSON.stringify(next));
      else window.sessionStorage.removeItem(COUPON_KEY);
    } catch {
      // Ignore storage errors; in-memory state still applies.
    }
  }, []);

  const apply = useCallback(
    async (rawCode: string): Promise<boolean> => {
      const code = rawCode.trim();
      if (!code || applying) return false;

      setApplying(true);
      try {
        const token = await getAuthToken();
        if (!token) {
          toast.error("Please log in again to apply a coupon.");
          return false;
        }

        const res = await fetch(VALIDATE_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ couponCode: code }),
          cache: "no-store",
        });
        const body = await res.json().catch(() => ({}));
        const discountPercent = Number(body?.data?.discountPercent);
        if (!res.ok || !body?.data?.valid || !Number.isFinite(discountPercent)) {
          toast.error(body?.message || "Invalid coupon code");
          return false;
        }

        persist({ code: code.toUpperCase(), discountPercent });
        toast.success(`Coupon applied (-${discountPercent}%)`);
        return true;
      } catch {
        toast.error("Could not validate coupon code. Please try again.");
        return false;
      } finally {
        setApplying(false);
      }
    },
    [applying, persist],
  );

  const remove = useCallback(() => {
    persist(null);
    toast("Coupon removed", { icon: "🎟️" });
  }, [persist]);

  const clear = useCallback(() => {
    persist(null);
  }, [persist]);

  const value = useMemo(
    () => ({ coupon, applying, apply, remove, clear }),
    [coupon, applying, apply, remove, clear],
  );

  return <CouponContext.Provider value={value}>{children}</CouponContext.Provider>;
}

export function useCoupon(): CouponContextValue {
  const ctx = useContext(CouponContext);
  if (!ctx) throw new Error("useCoupon must be used within CouponProvider");
  return ctx;
}
