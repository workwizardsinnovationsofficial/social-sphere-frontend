import type { BackendSocialPlatform } from '../types/api';

export interface PlatformAnalyticsCapabilities {
  platform: BackendSocialPlatform;
  showFollowerBreakdown: boolean;
  showProfileActivity: boolean;
  showDemographics: boolean;
  showTrafficSources: boolean;
  showReactionsBreakdown: boolean;
  showVideoWatchMetrics: boolean;
  showStoryNavigation: boolean;
  showCommentsPanel: boolean;
  engagementMetrics: Array<'likes' | 'comments' | 'shares' | 'saves' | 'reposts' | 'clicks' | 'pin_clicks' | 'outbound_clicks' | 'replies'>;
  trendMetrics: Array<{ key: 'views' | 'reach' | 'total_interactions' | 'likes' | 'comments' | 'shares' | 'saves'; label: string }>;
}

const DEFAULT_CONFIG: PlatformAnalyticsCapabilities = {
  platform: 'instagram',
  showFollowerBreakdown: false,
  showProfileActivity: false,
  showDemographics: false,
  showTrafficSources: false,
  showReactionsBreakdown: false,
  showVideoWatchMetrics: false,
  showStoryNavigation: false,
  showCommentsPanel: false,
  engagementMetrics: ['likes', 'comments', 'shares'],
  trendMetrics: [
    { key: 'views', label: 'Views' },
    { key: 'total_interactions', label: 'Interactions' },
    { key: 'likes', label: 'Likes' },
    { key: 'comments', label: 'Comments' },
    { key: 'shares', label: 'Shares' },
  ],
};

export function getPlatformAnalyticsConfig(
  platform: BackendSocialPlatform,
  contentType: string,
): PlatformAnalyticsCapabilities {
  const ct = (contentType || '').toLowerCase().trim();
  switch (platform) {
    case 'instagram':
      return {
        platform,
        showFollowerBreakdown: true,
        showProfileActivity: ct !== 'story',
        showDemographics: true,
        showTrafficSources: true,
        showReactionsBreakdown: false,
        showVideoWatchMetrics: ct === 'reel',
        showStoryNavigation: ct === 'story',
        showCommentsPanel: ct !== 'story',
        engagementMetrics:
          ct === 'story' ? ['replies', 'shares'] : ['likes', 'comments', 'shares', 'saves', 'reposts'],
        trendMetrics: [
          { key: 'views', label: 'Views' },
          { key: 'reach', label: 'Reach' },
          { key: 'total_interactions', label: 'Interactions' },
          { key: 'likes', label: 'Likes' },
          { key: 'comments', label: 'Comments' },
          { key: 'shares', label: 'Shares' },
          { key: 'saves', label: 'Saves' },
        ],
      };

    case 'facebook':
      return {
        platform,
        showFollowerBreakdown: false,
        showProfileActivity: false,
        showDemographics: false,
        showTrafficSources: ct === 'video' || ct === 'reel',
        showReactionsBreakdown: ct !== 'story',
        showVideoWatchMetrics: ct === 'video' || ct === 'reel',
        showStoryNavigation: false,
        showCommentsPanel: false,
        engagementMetrics:
          ct === 'video' || ct === 'reel'
            ? ['likes', 'comments', 'shares']
            : ['likes', 'comments', 'shares', 'clicks'],
        trendMetrics: [
          { key: 'views', label: 'Views' },
          { key: 'reach', label: 'Reach' },
          { key: 'total_interactions', label: 'Interactions' },
          { key: 'likes', label: 'Reactions' },
          { key: 'comments', label: 'Comments' },
          { key: 'shares', label: 'Shares' },
        ],
      };

    case 'youtube':
      return {
        platform,
        showFollowerBreakdown: false,
        showProfileActivity: false,
        showDemographics: true,
        showTrafficSources: true,
        showReactionsBreakdown: false,
        showVideoWatchMetrics: true,
        showStoryNavigation: false,
        showCommentsPanel: false,
        engagementMetrics: ['likes', 'comments', 'shares'],
        trendMetrics: [
          { key: 'views', label: 'Views' },
          { key: 'likes', label: 'Likes' },
          { key: 'comments', label: 'Comments' },
          { key: 'shares', label: 'Shares' },
          { key: 'total_interactions', label: 'Interactions' },
        ],
      };

    case 'linkedin':
      return {
        platform,
        showFollowerBreakdown: false,
        showProfileActivity: false,
        showDemographics: false,
        showTrafficSources: false,
        showReactionsBreakdown: false,
        showVideoWatchMetrics: false,
        showStoryNavigation: false,
        showCommentsPanel: false,
        engagementMetrics: ['likes', 'comments', 'shares', 'clicks'],
        trendMetrics: [
          { key: 'views', label: 'Impressions' },
          { key: 'reach', label: 'Unique Reach' },
          { key: 'total_interactions', label: 'Interactions' },
          { key: 'likes', label: 'Likes' },
          { key: 'comments', label: 'Comments' },
          { key: 'shares', label: 'Shares' },
        ],
      };

    case 'x':
      return {
        platform,
        showFollowerBreakdown: false,
        showProfileActivity: false,
        showDemographics: false,
        showTrafficSources: false,
        showReactionsBreakdown: false,
        showVideoWatchMetrics: false,
        showStoryNavigation: false,
        showCommentsPanel: false,
        engagementMetrics: ['likes', 'comments', 'shares', 'reposts', 'saves', 'clicks'],
        trendMetrics: [
          { key: 'views', label: 'Impressions' },
          { key: 'total_interactions', label: 'Interactions' },
          { key: 'likes', label: 'Likes' },
          { key: 'comments', label: 'Replies' },
          { key: 'shares', label: 'Reposts' },
          { key: 'saves', label: 'Bookmarks' },
        ],
      };

    case 'pinterest':
      return {
        platform,
        showFollowerBreakdown: false,
        showProfileActivity: false,
        showDemographics: false,
        showTrafficSources: false,
        showReactionsBreakdown: false,
        showVideoWatchMetrics: false,
        showStoryNavigation: false,
        showCommentsPanel: false,
        engagementMetrics: ['saves', 'pin_clicks', 'outbound_clicks'],
        trendMetrics: [
          { key: 'views', label: 'Views / Impressions' },
          { key: 'saves', label: 'Saves' },
          { key: 'total_interactions', label: 'Interactions' },
        ],
      };

    case 'whatsapp':
      return {
        platform,
        showFollowerBreakdown: false,
        showProfileActivity: false,
        showDemographics: false,
        showTrafficSources: false,
        showReactionsBreakdown: false,
        showVideoWatchMetrics: false,
        showStoryNavigation: false,
        showCommentsPanel: false,
        engagementMetrics: [],
        trendMetrics: [],
      };

    case 'telegram':
      return {
        platform,
        showFollowerBreakdown: false,
        showProfileActivity: false,
        showDemographics: false,
        showTrafficSources: false,
        showReactionsBreakdown: false,
        showVideoWatchMetrics: false,
        showStoryNavigation: false,
        showCommentsPanel: false,
        engagementMetrics: [],
        trendMetrics: [],
      };

    default:
      return { ...DEFAULT_CONFIG, platform };
  }
}
