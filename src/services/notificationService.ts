import type { NotificationOut, NotificationsListResponse } from '../types/api';
import { apiClient } from './apiClient';

export const notificationService = {
  async listNotifications(params?: {
    page?: number;
    page_size?: number;
    unread_only?: boolean;
  }): Promise<NotificationsListResponse> {
    return apiClient.get<NotificationsListResponse>('/notifications', {
      params: {
        page: params?.page ?? 1,
        page_size: params?.page_size ?? 20,
        unread_only: params?.unread_only,
      },
    });
  },

  async markRead(notificationId: string): Promise<NotificationOut> {
    return apiClient.patch<NotificationOut>(
      `/notifications/${encodeURIComponent(notificationId)}/read`,
    );
  },

  async markAllRead(): Promise<{ marked_read: number }> {
    return apiClient.post<{ marked_read: number }>('/notifications/read-all');
  },
};
