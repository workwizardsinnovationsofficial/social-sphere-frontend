import { create } from 'zustand';
import { notificationService } from '../services/notificationService';
import type { NotificationOut } from '../types/api';

interface NotificationState {
  notifications: NotificationOut[];
  unreadCount: number;
  loading: boolean;
  loadNotifications: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  reset: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,

  loadNotifications: async () => {
    if (get().loading) return;
    set({ loading: true });
    try {
      const res = await notificationService.listNotifications({ page: 1, page_size: 20 });
      set({
        notifications: res.items,
        unreadCount: res.unread_count,
        loading: false,
      });
    } catch {
      set({ loading: false });
    }
  },

  markRead: async (id) => {
    try {
      const updated = await notificationService.markRead(id);
      set((state) => {
        const wasUnread = state.notifications.find((n) => n.id === id)?.is_read === false;
        return {
          notifications: state.notifications.map((n) => (n.id === id ? updated : n)),
          unreadCount: wasUnread ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
        };
      });
    } catch {
      // Ignore error
    }
  },

  markAllRead: async () => {
    try {
      await notificationService.markAllRead();
      const nowIso = new Date().toISOString();
      set((state) => ({
        notifications: state.notifications.map((n) => ({
          ...n,
          is_read: true,
          read_at: n.read_at ?? nowIso,
        })),
        unreadCount: 0,
      }));
    } catch {
      // Ignore error
    }
  },

  reset: () => set({ notifications: [], unreadCount: 0, loading: false }),
}));
