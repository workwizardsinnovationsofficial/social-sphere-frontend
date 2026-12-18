import { apiClient } from '../apiClient';
import { createOAuthConnectionService } from './createOAuthConnectionService';

const baseYouTube = createOAuthConnectionService('youtube');

export interface YouTubePlaylist {
  id: string;
  title: string;
  privacy_status: string;
  item_count: number;
}

export interface YouTubeCategory {
  id: string;
  title: string;
}

export const youtubeConnectionService = {
  ...baseYouTube,
  async getYouTubeStatus() {
    return apiClient.get<{
      platform: 'youtube';
      configured: boolean;
      availability_status: string;
      redirect_uri: string;
      default_privacy_status: string;
      connected_channels: unknown[];
    }>('/youtube/status');
  },
  async getPlaylists(accountId: string): Promise<YouTubePlaylist[]> {
    return apiClient.get<YouTubePlaylist[]>('/youtube/playlists', {
      params: { account_id: accountId },
    });
  },
  async getCategories(accountId: string, regionCode = 'IN'): Promise<YouTubeCategory[]> {
    return apiClient.get<YouTubeCategory[]>('/youtube/categories', {
      params: { account_id: accountId, region_code: regionCode },
    });
  },
};
