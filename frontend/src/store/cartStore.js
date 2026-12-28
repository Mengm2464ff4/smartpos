import { create } from 'zustand';
export const useCart = create(set => ({
  items: [],
  add: p => set(s => {
    const old = s.items.find(i => i.id === p.id);
    if (p.stock_quantity < 1)
      return s;
    if (old)
      return { items: s.items.map(i => i.id === p.id ? { ...p, quantity: Math.min(p.stock_quantity, 10000, i.quantity + 1) } : i) };
    if (s.items.length >= 100)
      return s;
    return {
      items: [
        ...s.items,
        { ...p, quantity: 1 }
      ]
    };
  }),
  quantity: (id, n) => set(s => ({ items: s.items.map(i => i.id === id ? { ...i, quantity: Math.min(i.stock_quantity, 10000, Math.max(0, n)) } : i).filter(i => i.quantity > 0) })),
  clear: () => set({ items: [] })
}));
