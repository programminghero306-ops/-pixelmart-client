export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  thumbnail: string;
  price: number;
  regularPrice: number;
  sellerName?: string;
  fileType?: string;
}

const CART_KEY = "pixelmart_cart";
export const CART_EVENT = "pixelmart-cart-updated";

function safeParse(value: string | null): CartItem[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.productId === "string" &&
        typeof item.name === "string" &&
        typeof item.price === "number",
    ) as CartItem[];
  } catch {
    return [];
  }
}

export function getCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  return safeParse(window.localStorage.getItem(CART_KEY));
}

export function getCartCount(): number {
  return getCart().length;
}

function saveCart(items: CartItem[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CART_EVENT));
}

export function addToCart(item: CartItem): { added: boolean; items: CartItem[] } {
  const items = getCart();
  if (items.some((i) => i.productId === item.productId)) {
    return { added: false, items };
  }
  const next = [...items, item];
  saveCart(next);
  return { added: true, items: next };
}

export function removeFromCart(productId: string): CartItem[] {
  const next = getCart().filter((i) => i.productId !== productId);
  saveCart(next);
  return next;
}

export function clearCart() {
  saveCart([]);
}

export function cartTotals(items: CartItem[]) {
  const subtotal = items.reduce((sum, i) => sum + (Number(i.regularPrice) || i.price), 0);
  const total = items.reduce((sum, i) => sum + (Number(i.price) || 0), 0);
  const discount = Math.max(0, subtotal - total);
  return { subtotal, discount, total };
}
