import { create } from 'zustand';
import { CartItem, Product } from '../lib/types';

interface CartStore {
  items: CartItem[];
  addItem: (product: Product, quantity: number, selectedOptions: Record<string, string>) => void;
  removeItem: (productId: string, selectedOptions: Record<string, string>) => void;
  updateQuantity: (productId: string, selectedOptions: Record<string, string>, quantity: number) => void;
  clearCart: () => void;
  totalPrice: () => number;
  totalCount: () => number;
}

const optionsKey = (opts: Record<string, string>) => JSON.stringify(opts);

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],

  addItem: (product, quantity, selectedOptions) => {
    const items = get().items;
    const key = optionsKey(selectedOptions);
    const existing = items.find(
      (i) => i.product.id === product.id && optionsKey(i.selectedOptions) === key
    );
    if (existing) {
      set({
        items: items.map((i) =>
          i.product.id === product.id && optionsKey(i.selectedOptions) === key
            ? { ...i, quantity: i.quantity + quantity }
            : i
        ),
      });
    } else {
      set({ items: [...items, { product, quantity, selectedOptions }] });
    }
  },

  removeItem: (productId, selectedOptions) => {
    const key = optionsKey(selectedOptions);
    set({
      items: get().items.filter(
        (i) => !(i.product.id === productId && optionsKey(i.selectedOptions) === key)
      ),
    });
  },

  updateQuantity: (productId, selectedOptions, quantity) => {
    const key = optionsKey(selectedOptions);
    if (quantity <= 0) {
      get().removeItem(productId, selectedOptions);
      return;
    }
    set({
      items: get().items.map((i) =>
        i.product.id === productId && optionsKey(i.selectedOptions) === key
          ? { ...i, quantity }
          : i
      ),
    });
  },

  clearCart: () => set({ items: [] }),

  totalPrice: () =>
    get().items.reduce((sum, i) => sum + i.product.price * i.quantity, 0),

  totalCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
}));
