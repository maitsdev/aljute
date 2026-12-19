"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CartLine = {
  key: string;
  type: "product" | "fabric" | "custom_thobe";
  product?: string;
  fabric?: string;
  size?: string;
  meters?: number;
  options?: Record<string, string>;
  notes?: string;
  quantity: number;
  /** Display-only snapshot; the server re-prices everything at quote/checkout. */
  display: { title: string; details?: string[]; image?: string | null; colorHex?: string | null; unitPrice: number; href?: string; designer?: Record<string, string> };
};

/** Marketplace shop that will make the order (one shop per order). */
export type CartShop = { documentId: string; name: string; slug: string; tailoringPrice: number; leadTimeDays: number };

type Ctx = {
  lines: CartLine[];
  shop: CartShop | null;
  setShop: (shop: CartShop | null) => void;
  count: number;
  ready: boolean;
  add: (line: Omit<CartLine, "key">) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const CartContext = createContext<Ctx | null>(null);
const STORAGE_KEY = "nj_cart_v1";
const SHOP_KEY = "nj_cart_shop_v1";

const keyOf = (l: Omit<CartLine, "key">) => JSON.stringify([l.type, l.product, l.fabric, l.size, l.meters, l.options, l.notes]);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [shop, setShop] = useState<CartShop | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage once on mount
      if (raw) setLines(JSON.parse(raw));
      const rawShop = localStorage.getItem(SHOP_KEY);
      if (rawShop) setShop(JSON.parse(rawShop));
    } catch { /* ignore corrupt storage */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, ready]);
  useEffect(() => {
    if (!ready) return;
    if (shop) localStorage.setItem(SHOP_KEY, JSON.stringify(shop));
    else localStorage.removeItem(SHOP_KEY);
  }, [shop, ready]);

  const add = useCallback((line: Omit<CartLine, "key">) => {
    const key = keyOf(line);
    setLines((prev) => {
      const found = prev.find((l) => l.key === key);
      if (found) return prev.map((l) => (l.key === key ? { ...l, quantity: Math.min(20, l.quantity + line.quantity) } : l));
      return [...prev, { ...line, key }];
    });
  }, []);
  const setQty = useCallback((key: string, qty: number) => setLines((p) => p.map((l) => (l.key === key ? { ...l, quantity: Math.max(1, Math.min(20, qty)) } : l))), []);
  const remove = useCallback((key: string) => setLines((p) => p.filter((l) => l.key !== key)), []);
  const clear = useCallback(() => { setLines([]); setShop(null); }, []);

  const value = useMemo(() => ({ lines, shop, setShop, ready, count: lines.reduce((n, l) => n + l.quantity, 0), add, setQty, remove, clear }), [lines, shop, ready, add, setQty, remove, clear]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
};

/** Shape expected by POST /api/orders/quote and /checkout. */
export const toApiItems = (lines: CartLine[]) =>
  lines.map((l) => ({ type: l.type, product: l.product, fabric: l.fabric, size: l.size, meters: l.meters, options: l.options, notes: l.notes, quantity: l.quantity }));
