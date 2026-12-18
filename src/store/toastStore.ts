import { create } from 'zustand';
import type { ToastItem } from '../types';

interface ToastState {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (id: string) => void;
}

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  addToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({ toasts: [...state.toasts, { ...toast, id, closing: false }] }));
    setTimeout(() => {
      get().removeToast(id);
    }, 1000);
  },
  removeToast: (id) => {
    const existing = get().toasts.find((t) => t.id === id);
    if (!existing || existing.closing) return;
    set((state) => ({
      toasts: state.toasts.map((t) => (t.id === id ? { ...t, closing: true } : t)),
    }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 700);
  },
}));
