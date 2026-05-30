import { create } from 'zustand';
import { NotificationItem } from '@/types';
import { useUserStore } from './user';

interface NotificationStore {
  notifications: NotificationItem[];
  addNotification: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
  setNotifications: (notifications: NotificationItem[]) => void;
}

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  notifications: [],

  setNotifications: (notifications) => {
    set({ notifications });
  },

  addNotification: (title, message, type = 'info') => {
    set((state) => {
      const newNotification: NotificationItem = {
        id: Math.random().toString(36).substring(2, 9),
        title,
        message,
        type,
        timestamp: new Date(),
        read: false,
      };
      
      const updated = [newNotification, ...state.notifications].slice(0, 50); // limit to 50
      
      // If window is available, trigger a dynamic custom event for UI toasts
      if (typeof window !== 'undefined') {
        const event = new CustomEvent('life-orbit-toast', {
          detail: { title, message, type },
        });
        window.dispatchEvent(event);
      }
      
      return { notifications: updated };
    });
  },

  markAsRead: (id) => {
    set((state) => {
      const updated = state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      );
      
      // Async trigger API update if user is authenticated
      const user = useUserStore.getState().user;
      if (user) {
        try {
          fetch(`/api/notifications?id=${id}&userId=${user.id}`, { method: 'PUT' }).catch(() => {});
        } catch (e) {}
      }
      
      return { notifications: updated };
    });
  },

  markAllAsRead: () => {
    set((state) => {
      const updated = state.notifications.map((n) => ({ ...n, read: true }));
      
      // Async trigger API update if user is authenticated
      const user = useUserStore.getState().user;
      if (user) {
        try {
          fetch(`/api/notifications?readAll=true&userId=${user.id}`, { method: 'PUT' }).catch(() => {});
        } catch (e) {}
      }
      
      return { notifications: updated };
    });
  },

  clearNotifications: () => {
    set(() => {
      return { notifications: [] };
    });
  },
}));

