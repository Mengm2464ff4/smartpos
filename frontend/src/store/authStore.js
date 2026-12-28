import { create } from 'zustand';
const KEY = 'smartpos.session.v1';
function read() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || 'null');
  }
  catch {
    return null;
  }
}
const initial = read();
export const useAuth = create(set => ({
  access: initial?.access || null,
  refresh: initial?.refresh || null,
  user: null,
  ready: false,
  tokens: (access, refresh) => {
    sessionStorage.setItem(KEY, JSON.stringify({ access, refresh }));
    set({ access, refresh });
  },
  setUser: user => set({ user, ready: true }),
  clear: () => {
    sessionStorage.removeItem(KEY);
    set({
      access: null,
      refresh: null,
      user: null,
      ready: true
    });
  },
  finish: () => set({ ready: true })
}));
export const isManager = u => Boolean(u && (u.is_superuser || ['ADMIN', 'MANAGER'].includes(u.role)));
