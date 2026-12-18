import type { Post, ScheduledPost } from '../types';
import type { PaginatedData, ScheduledPostOut } from '../types/api';
import { apiClient } from './apiClient';
import { INDIA_TIME_ZONE } from '../utils/istTime';

export function mapScheduledOutToUi(
  doc: ScheduledPostOut,
  relatedPost?: Post,
): ScheduledPost {
  const statusMap: Record<ScheduledPostOut['status'], ScheduledPost['status']> = {
    scheduled: 'scheduled',
    claiming: 'scheduled',
    triggered: 'scheduled',
    completed: 'published',
    failed: 'failed',
    cancelled: 'cancelled',
  };

  return {
    id: doc.id,
    postId: doc.post_id,
    title: relatedPost?.title || 'Scheduled Post',
    captionPreview: relatedPost?.summary || doc.scheduled_at_ist || '',
    media: relatedPost?.mediaGallery?.[0] ?? relatedPost?.media ?? null,
    mediaGallery: relatedPost?.mediaGallery,
    platforms: relatedPost?.platforms ?? [],
    platformContent: relatedPost?.platformContent,
    postFormat: relatedPost?.postFormat,
    firstComment: relatedPost?.firstComment,
    location: relatedPost?.location,
    locationId: relatedPost?.locationId,
    shareToFeed: relatedPost?.shareToFeed,
    targetAccountIds: relatedPost?.targetAccountIds,
    mediaIds: relatedPost?.mediaIds,
    variantContentByAccount: relatedPost?.variantContentByAccount,
    variantIdsByAccount: relatedPost?.variantIdsByAccount,
    variantMediaIdsByAccount: relatedPost?.variantMediaIdsByAccount,
    scheduledAt: doc.scheduled_at_utc,
    scheduledAtUtc: doc.scheduled_at_utc,
    scheduledDateIst: doc.scheduled_date_ist,
    scheduledTimeIst: doc.scheduled_time_ist,
    scheduledAtIst: doc.scheduled_at_ist,
    timezone: doc.user_timezone || INDIA_TIME_ZONE,
    status: statusMap[doc.status] ?? 'scheduled',
    scheduleVersion: doc.schedule_version,
    postVersion: relatedPost?.version,
    createdAt: doc.created_at,
    simulatedNote: doc.last_error || '',
  };
}

export const schedulingService = {
  async listSchedules(params?: {
    page?: number;
    page_size?: number;
    status?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<PaginatedData<ScheduledPostOut> & { display_timezone?: string }> {
    return apiClient.get<PaginatedData<ScheduledPostOut> & { display_timezone?: string }>(
      '/scheduling',
      {
        params: {
          page: params?.page ?? 1,
          page_size: params?.page_size ?? 100,
          status: params?.status,
          start_date: params?.start_date,
          end_date: params?.end_date,
        },
      },
    );
  },

  async schedulePost(
    postId: string,
    payload: {
      scheduled_at: string;
      timezone?: string;
      expected_version: number;
      confirm_schedule?: boolean;
    },
  ): Promise<ScheduledPostOut> {
    return apiClient.post<ScheduledPostOut>(
      `/scheduling/posts/${encodeURIComponent(postId)}`,
      {
        scheduled_at: payload.scheduled_at,
        timezone: payload.timezone || INDIA_TIME_ZONE,
        expected_version: payload.expected_version,
        confirm_schedule: payload.confirm_schedule ?? true,
      },
    );
  },

  async reschedulePost(
    postId: string,
    payload: {
      scheduled_at: string;
      timezone?: string;
      expected_version: number;
    },
  ): Promise<ScheduledPostOut> {
    return apiClient.patch<ScheduledPostOut>(
      `/scheduling/posts/${encodeURIComponent(postId)}/reschedule`,
      {
        scheduled_at: payload.scheduled_at,
        timezone: payload.timezone || INDIA_TIME_ZONE,
        expected_version: payload.expected_version,
      },
    );
  },

  async cancelSchedule(postId: string): Promise<void> {
    await apiClient.post(`/scheduling/posts/${encodeURIComponent(postId)}/cancel`);
  },
};
