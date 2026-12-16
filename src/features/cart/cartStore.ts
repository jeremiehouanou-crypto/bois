import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem } from '@/types';

interface CartState {
  items: CartItem[];
  discountCodeId: string | null;
  discountCode: string | null;
  discountPercent: number;
  addItem: (item: CartItem) => void;
  removeItem: (productId: string, variantId: string | null) => void;
  setQuantity: (productId: string, variantId: string | null, qty: number) => void;
  setDiscount: (id: string | null, code: string | null, percent: number) => void;
  clearDiscount: () => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      discountCodeId: null,
      discountCode: null,
      discountPercent: 0,
      addItem: (item) =>
        set((state) => {
          const idx = state.items.findIndex(
            (i) => i.product_id === item.product_id && i.variant_id === item.variant_id
          );
          if (idx >= 0) {
            const items = [...state.items];
            const existing = items[idx];
            const newQty = Math.min(existing.quantity + item.quantity, item.max_stock || 999);
            items[idx] = { ...existing, quantity: newQty };
            return { items };
          }
          return { items: [...state.items, item] };
        }),
      removeItem: (productId, variantId) =>
        set((state) => ({
          items: state.items.filter(
            (i) => !(i.product_id === productId && i.variant_id === variantId)
          ),
        })),
      setQuantity: (productId, variantId, qty) =>
        set((state) => ({
          items: state.items
            .map((i) =>
              i.product_id === productId && i.variant_id === variantId
                ? { ...i, quantity: Math.max(1, Math.min(qty, i.max_stock || 999)) }
                : i
            )
            .filter((i) => i.quantity > 0),
        })),
      setDiscount: (id, code, percent) =>
        set({ discountCodeId: id, discountCode: code, discountPercent: percent }),
      clearDiscount: () => set({ discountCodeId: null, discountCode: null, discountPercent: 0 }),
      clear: () =>
        set({ items: [], discountCodeId: null, discountCode: null, discountPercent: 0 }),
    }),
    { name: 'holzkraft-cart' }
  )
);

export function cartSubtotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.unit_price_cents * i.quantity, 0);
}
