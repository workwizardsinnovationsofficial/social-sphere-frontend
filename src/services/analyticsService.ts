import type {
  AnalyticsPoint,
  DateRangeKey,
  PlatformComparisonPoint,
  SocialPlatform,
} from '../types';
import type {
  DashboardSummaryOut,
  DeletePublicationMode,
  DeletePublicationOut,
  HistoryPublicationOut,
  InsightsTrendsOut,
  InstagramCommentsListOut,
  InstagramInsightsOut,
  PaginatedData,
  PostAnalyticsOut,
  SyncPublicationStatusOut,
} from '../types/api';
import { apiClient } from './apiClient';
import { formatIstDate } from '../utils/istTime';

export interface DashboardSummary {
  totalFollowers: number;
  likes: number;
  comments: number;
  shares: number;
  reach: number;
  impressions: number;
  publishedPosts: number;
  series: AnalyticsPoint[];
  platformComparison: PlatformComparisonPoint[];
}

function getDaysForRange(range: DateRangeKey): number {
  if (range === '7d') return 7;
  if (range === '30d') return 30;
  return 90;
}

export const analyticsService = {
  async fetchDashboard(): Promise<DashboardSummaryOut> {
    return apiClient.get<DashboardSummaryOut>('/dashboard');
  },

  async listAnalytics(params?: {
    page?: number;
    page_size?: number;
    platform?: string;
  }): Promise<PaginatedData<PostAnalyticsOut>> {
    return apiClient.get<PaginatedData<PostAnalyticsOut>>('/analytics', {
      params: {
        page: params?.page ?? 1,
        page_size: params?.page_size ?? 100,
        platform: params?.platform,
      },
    });
  },

  async syncPostAnalytics(postId: string): Promise<PostAnalyticsOut[]> {
    return apiClient.post<PostAnalyticsOut[]>(
      `/analytics/posts/${encodeURIComponent(postId)}/sync`,
    );
  },

  async listHistoryPublications(params?: {
    page?: number;
    page_size?: number;
    platform?: string;
    account_id?: string;
    content_type?: string;
    status?: string;
    media_type?: string;
    date_range?: string;
    search?: string;
  }): Promise<PaginatedData<HistoryPublicationOut>> {
    return apiClient.get<PaginatedData<HistoryPublicationOut>>('/history', {
      params: {
        page: params?.page ?? 1,
        page_size: params?.page_size ?? 50,
        platform: params?.platform,
        account_id: params?.account_id,
        content_type: params?.content_type,
        status: params?.status,
        media_type: params?.media_type,
        date_range: params?.date_range,
        search: params?.search,
      },
    });
  },

  async getPublicationDetail(publicationId: string): Promise<HistoryPublicationOut> {
    return apiClient.get<HistoryPublicationOut>(
      `/history/${encodeURIComponent(publicationId)}`,
    );
  },

  async getPublicationInsights(publicationId: string): Promise<InstagramInsightsOut> {
    return apiClient.get<InstagramInsightsOut>(
      `/history/${encodeURIComponent(publicationId)}/insights`,
    );
  },

  async refreshPublicationInsights(publicationId: string): Promise<InstagramInsightsOut> {
    return apiClient.post<InstagramInsightsOut>(
      `/history/${encodeURIComponent(publicationId)}/insights/refresh`,
    );
  },

  async getPublicationTrends(
    publicationId: string,
    params?: {
      range?: 'since_publication' | '7d' | '30d' | 'custom';
      start_date?: string;
      end_date?: string;
    },
  ): Promise<InsightsTrendsOut> {
    return apiClient.get<InsightsTrendsOut>(
      `/history/${encodeURIComponent(publicationId)}/insights/trends`,
      { params },
    );
  },

  async getPublicationComments(
    publicationId: string,
    params?: { limit?: number; after?: string },
  ): Promise<InstagramCommentsListOut> {
    return apiClient.get<InstagramCommentsListOut>(
      `/history/${encodeURIComponent(publicationId)}/comments`,
      { params },
    );
  },

  async replyToPublicationComment(
    publicationId: string,
    commentId: string,
    message: string,
  ): Promise<{ id: string; success: boolean }> {
    return apiClient.post<{ id: string; success: boolean }>(
      `/history/${encodeURIComponent(publicationId)}/comments/${encodeURIComponent(commentId)}/reply`,
      { message },
    );
  },

  async moderatePublicationComment(
    publicationId: string,
    commentId: string,
    action: 'hide' | 'unhide' | 'delete',
    confirm = false,
  ): Promise<{ success: boolean; action: string }> {
    return apiClient.post<{ success: boolean; action: string }>(
      `/history/${encodeURIComponent(publicationId)}/comments/${encodeURIComponent(commentId)}/moderate`,
      { action, confirm },
    );
  },

  async syncPublicationStatus(publicationId: string): Promise<SyncPublicationStatusOut> {
    return apiClient.post<SyncPublicationStatusOut>(
      `/history/${encodeURIComponent(publicationId)}/sync-status`,
    );
  },

  async deletePublication(
    publicationId: string,
    mode: DeletePublicationMode,
    confirm = true,
  ): Promise<DeletePublicationOut> {
    return apiClient.post<DeletePublicationOut>(
      `/history/${encodeURIComponent(publicationId)}/delete`,
      { mode, confirm },
    );
  },

  buildDashboardSummary(params: {
    range: DateRangeKey;
    dashboard: DashboardSummaryOut | null;
    analytics: PostAnalyticsOut[];
    selectedPlatform?: SocialPlatform | null;
  }): DashboardSummary {
    const { range, dashboard, analytics, selectedPlatform } = params;
    const cutoffMs = Date.now() - getDaysForRange(range) * 24 * 60 * 60 * 1000;

    const filtered = analytics.filter((row) => {
      if (selectedPlatform && row.platform !== selectedPlatform) return false;
      const ts = new Date(row.synced_at).getTime();
      if (!Number.isNaN(ts) && ts < cutoffMs) return false;
      return true;
    });

    let likes = 0;
    let comments = 0;
    let shares = 0;
    let reach = 0;
    let impressions = 0;

    const byDateMap = new Map<string, AnalyticsPoint>();
    const byPlatformMap = new Map<string, PlatformComparisonPoint>();

    for (const row of filtered) {
      const l = row.likes ?? 0;
      const c = row.comments ?? 0;
      const s = row.shares ?? 0;
      const r = row.reach ?? row.views ?? 0;
      const imp = row.impressions ?? row.views ?? 0;

      likes += l;
      comments += c;
      shares += s;
      reach += r;
      impressions += imp;

      const label = formatIstDate(row.synced_at);
      const existingPt = byDateMap.get(label) ?? {
        dateLabel: label,
        followers: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        reach: 0,
        impressions: 0,
      };
      existingPt.likes += l;
      existingPt.comments += c;
      existingPt.shares += s;
      existingPt.reach += r;
      existingPt.impressions += imp;
      byDateMap.set(label, existingPt);

      const pKey = row.platform.toUpperCase();
      const existingPlat = byPlatformMap.get(pKey) ?? {
        platform: pKey,
        followers: 0,
        engagement: 0,
        reach: 0,
        impressions: 0,
      };
      existingPlat.engagement += row.engagement ?? l + c + s;
      existingPlat.reach += r;
      existingPlat.impressions += imp;
      byPlatformMap.set(pKey, existingPlat);
    }

    const platformCounts = dashboard?.platform_publishing_counts ?? [];
    for (const pc of platformCounts) {
      if (selectedPlatform && pc.platform !== selectedPlatform) continue;
      const pKey = pc.platform.toUpperCase();
      if (!byPlatformMap.has(pKey)) {
        byPlatformMap.set(pKey, {
          platform: pKey,
          followers: 0,
          engagement: 0,
          reach: 0,
          impressions: 0,
        });
      }
    }

    const publishedPosts = selectedPlatform
      ? platformCounts
          .filter((pc) => pc.platform === selectedPlatform)
          .reduce((acc, pc) => acc + pc.published_count, 0)
      : dashboard?.total_published_posts ?? 0;

    return {
      totalFollowers: 0,
      likes,
      comments,
      shares,
      reach,
      impressions,
      publishedPosts,
      series: Array.from(byDateMap.values()),
      platformComparison: Array.from(byPlatformMap.values()),
    };
  },
};
