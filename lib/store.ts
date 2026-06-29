import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  id: string; // unique cart item id (productId + weight)
  productId: string;
  name: string;
  image: string;
  weight: string;
  price: number;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "id">) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, delta: number) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      
      addItem: (item) => {
        const cartItemId = `${item.productId}-${item.weight}`;
        const currentItems = get().items;
        const existingItem = currentItems.find((i) => i.id === cartItemId);

        if (existingItem) {
          // If item with same weight exists, just increase quantity
          set({
            items: currentItems.map((i) => 
              i.id === cartItemId 
                ? { ...i, quantity: i.quantity + item.quantity }
                : i
            )
          });
        } else {
          // Add new cart item
          set({
            items: [...currentItems, { ...item, id: cartItemId }]
          });
        }
      },

      removeItem: (id) => {
        set({
          items: get().items.filter((i) => i.id !== id)
        });
      },

      updateQuantity: (id, delta) => {
        set({
          items: get().items.map((i) => {
            if (i.id === id) {
              const newQuantity = Math.max(1, i.quantity + delta);
              return { ...i, quantity: newQuantity };
            }
            return i;
          })
        });
      },

      clearCart: () => {
        set({ items: [] });
      }
    }),
    {
      name: 'amma-pickles-cart', // name of the item in the storage (must be unique)
    }
  )
);
