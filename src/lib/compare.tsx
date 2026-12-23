"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import type { ProductView } from "@/lib/home-api";

export const MAX_COMPARE_ITEMS = 3;
const COMPARE_KEY = "pixelmart_compare";
const COMPARE_EVENT = "pixelmart-compare-updated";

export interface CompareItem {
  _id: string;
  name: string;
  slug?: string;
  thumbnail: string;
  regularPrice: number;
  discountPrice?: number | null;
  averageRating?: number;
  ratingCount?: number;
  totalSales?: number;
  categoryName?: string;
  sellerName?: string;
  fileType?: string;
  fileSize?: number;
  tags?: string[];
}

interface CompareContextValue {
  items: CompareItem[];
  ready: boolean;
  isSelected: (productId: string) => boolean;
  toggle: (product: CompareItem | ProductView) => boolean;
  remove: (productId: string) => void;
  clear: () => void;
}

const CompareContext = createContext<CompareContextValue | null>(null);

function parseStored(value: string | null): CompareItem[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is CompareItem =>
        Boolean(item && typeof item === "object" && typeof item._id === "string" && typeof item.name === "string"),
      )
      .slice(0, MAX_COMPARE_ITEMS);
  } catch {
    return [];
  }
}

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CompareItem[]>([]);
  const [ready, setReady] = useState(false);

  const load = useCallback(() => {
    if (typeof window === "undefined") return;
    setItems(parseStored(window.localStorage.getItem(COMPARE_KEY)));
    setReady(true);
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(COMPARE_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(COMPARE_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, [load]);

  const save = useCallback((next: CompareItem[]) => {
    if (typeof window === "undefined") return;
    const trimmed = next.slice(0, MAX_COMPARE_ITEMS);
    window.localStorage.setItem(COMPARE_KEY, JSON.stringify(trimmed));
    setItems(trimmed);
    window.dispatchEvent(new Event(COMPARE_EVENT));
  }, []);

  const isSelected = useCallback(
    (productId: string) => items.some((item) => item._id === productId),
    [items],
  );

  const toggle = useCallback(
    (product: CompareItem | ProductView): boolean => {
      const entry: CompareItem = {
        _id: product._id,
        name: product.name,
        slug: product.slug,
        thumbnail: product.thumbnail,
        regularPrice: product.regularPrice,
        discountPrice: product.discountPrice,
        averageRating: product.averageRating,
        ratingCount: product.ratingCount,
        totalSales: product.totalSales,
        categoryName: (product as ProductView).categoryName,
        sellerName: (product as ProductView).sellerName,
        fileType: product.fileType,
        fileSize: (product as { fileSize?: number }).fileSize,
        tags: product.tags,
      };
      const exists = items.some((item) => item._id === entry._id);
      if (exists) {
        save(items.filter((item) => item._id !== entry._id));
        toast("Removed from comparison", { icon: "⚖️" });
        return false;
      }
      if (items.length >= MAX_COMPARE_ITEMS) {
        toast.error(`You can compare up to ${MAX_COMPARE_ITEMS} products`);
        return false;
      }
      save([...items, entry]);
      toast.success(`Added to comparison (${items.length + 1}/${MAX_COMPARE_ITEMS})`);
      return true;
    },
    [items, save],
  );

  const remove = useCallback(
    (productId: string) => {
      save(items.filter((item) => item._id !== productId));
    },
    [items, save],
  );

  const clear = useCallback(() => {
    save([]);
    toast("Comparison cleared", { icon: "⚖️" });
  }, [save]);

  const value = useMemo(
    () => ({ items, ready, isSelected, toggle, remove, clear }),
    [items, ready, isSelected, toggle, remove, clear],
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used within CompareProvider");
  return ctx;
}
