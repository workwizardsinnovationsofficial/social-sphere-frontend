import type { SocialPlatform } from '../types';

/**
 * Integration availability for a platform.
 * `pending` means the frontend is ready but the FastAPI/OAuth backend is not.
 * Nothing is ever shown as "connected" unless a real backend reports it.
 */
export type IntegrationAvailability = 'pending' | 'live';

export interface PlatformCapabilities {
  publishing: boolean;
  messaging: boolean;
  comments: boolean;
  analytics: boolean;
}

export interface PlatformCatalogEntry {
  id: SocialPlatform;
  label: string;
  /** Short one-line description used on the platform card. */
  tagline: string;
  /** What the platform is, shown at the top of the introduction. */
  description: string;
  /** What the platform is used for. */
  usedFor: string[];
  /** What SOCIAL SPHERE can help the user manage (only supported actions). */
  socialSphereManages: string[];
  /** API capabilities available for future integration. */
  apiCapabilities: string[];
  /** Required account type to connect. */
  requiredAccountType: string;
  /** Permissions / scopes that will be requested. */
  permissions: string[];
  /** Important platform restrictions. */
  restrictions: string[];
  /** Privacy and security explanation. */
  privacy: string;
  capabilities: PlatformCapabilities;
  availability: IntegrationAvailability;
}

export const PLATFORM_ORDER: SocialPlatform[] = [
  'instagram',
  'facebook',
  'whatsapp',
  'linkedin',
  'x',
  'youtube',
  'telegram',
  'snapchat',
  'pinterest',
];

export const CAPABILITY_LABELS: Record<keyof PlatformCapabilities, string> = {
  publishing: 'Publishing',
  messaging: 'Messaging',
  comments: 'Comments',
  analytics: 'Analytics',
};

const PRIVACY_DEFAULT =
  'Authorization uses the platform\u2019s official OAuth flow. SOCIAL SPHERE never asks for your password; access tokens will be stored securely on the backend and can be revoked at any time.';

export const PLATFORM_CATALOG: Record<SocialPlatform, PlatformCatalogEntry> = {
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    tagline: 'Photo, carousel and Reels publishing with comments, DMs and insights.',
    description:
      "Instagram is Meta's photo- and video-sharing app. SOCIAL SPHERE connects through the Instagram Graph API using an Instagram Business or Creator account linked to a Facebook Page.",
    usedFor: ['Visual brand publishing', 'Reels and carousels', 'Community engagement', 'Direct messages'],
    socialSphereManages: [
      'Schedule and publish photos, carousels and Reels',
      'Moderate and reply to comments',
      'Reply to Instagram Direct messages',
      'Read reach and follower insights',
    ],
    apiCapabilities: [
      'Content Publishing API (images, carousels, Reels)',
      'Comment moderation API',
      'Instagram Messaging API',
      'Instagram Insights',
    ],
    requiredAccountType: 'Instagram Business or Creator account linked to a Facebook Page',
    permissions: [
      'instagram_basic',
      'instagram_content_publish',
      'instagram_manage_comments',
      'instagram_manage_messages',
      'instagram_manage_insights',
      'pages_show_list',
    ],
    restrictions: [
      'Personal Instagram accounts are not supported by the API',
      'Stories publishing through the API is limited',
      'Reels and media must meet Meta media specifications',
      'Per-account rate limits apply',
    ],
    privacy: PRIVACY_DEFAULT,
    capabilities: { publishing: true, messaging: true, comments: true, analytics: true },
    availability: 'pending',
  },

  facebook: {
    id: 'facebook',
    label: 'Facebook',
    tagline: 'Publish to Pages, moderate comments, Messenger and Page insights.',
    description:
      "Facebook is Meta's social network for people and businesses. SOCIAL SPHERE connects to Facebook Pages through the Graph API to manage posts, comments, Messenger and insights.",
    usedFor: ['Page publishing', 'Community management', 'Messenger conversations', 'Page analytics'],
    socialSphereManages: [
      'Publish and schedule Page posts',
      'Moderate and reply to comments',
      'Reply to Messenger conversations',
      'View Page impressions and engagement',
    ],
    apiCapabilities: [
      'Pages API (publishing)',
      'Comments API',
      'Messenger Platform API',
      'Page Insights API',
    ],
    requiredAccountType: 'Facebook Page where you have an admin or editor role',
    permissions: [
      'pages_show_list',
      'pages_manage_posts',
      'pages_manage_engagement',
      'pages_read_engagement',
      'pages_messaging',
      'read_insights',
    ],
    restrictions: [
      'Personal Facebook profiles cannot be managed as Pages',
      'Many permissions require Meta App Review before production use',
      'Per-Page rate limits apply',
    ],
    privacy: PRIVACY_DEFAULT,
    capabilities: { publishing: true, messaging: true, comments: true, analytics: true },
    availability: 'pending',
  },

  whatsapp: {
    id: 'whatsapp',
    label: 'WhatsApp',
    tagline: 'Business conversations, approved templates and automated replies.',
    description:
      "WhatsApp is Meta's messaging platform. SOCIAL SPHERE connects through the WhatsApp Business Platform (Cloud API) for customer conversations \u2014 this is not a social feed publishing channel.",
    usedFor: [
      'Customer support messaging',
      'Order and appointment notifications',
      'Template messages',
      'Automated responses',
    ],
    socialSphereManages: [
      'Receive and reply to customer messages',
      'Send pre-approved message templates',
      'Trigger keyword-based automated replies',
    ],
    apiCapabilities: [
      'WhatsApp Business Cloud API messaging',
      'Approved message templates',
      'Document, audio, image and video messages',
      'Webhooks for delivery statuses and inbound messages',
    ],
    requiredAccountType:
      'WhatsApp Business Account (WABA) on a verified Meta Business portfolio with an authorized phone number',
    permissions: [
      'whatsapp_business_messaging',
      'whatsapp_business_management',
      'business_management',
    ],
    restrictions: [
      'No WhatsApp Status or Channel feed publishing (messaging only)',
      'Message templates must be pre-approved by Meta',
      'Outside the 24-hour customer service window, an approved template is required',
      'Explicit recipient selection and customer opt-in consent are required',
      'Cloud API does not support recalling delivered messages',
    ],
    privacy: PRIVACY_DEFAULT,
    capabilities: { publishing: true, messaging: true, comments: false, analytics: true },
    availability: 'live',
  },

  linkedin: {
    id: 'linkedin',
    label: 'LinkedIn',
    tagline: 'Publish updates, manage comments and view Page analytics.',
    description:
      "LinkedIn is the world's largest professional network. SOCIAL SPHERE connects through the LinkedIn API to publish to personal profiles and organization Pages.",
    usedFor: ['B2B thought leadership', 'Company updates', 'Professional engagement', 'Page analytics'],
    socialSphereManages: [
      'Publish text, image and article updates',
      'Read and reply to comments',
      'View follower and impression analytics',
    ],
    apiCapabilities: [
      'Share on LinkedIn / Posts API',
      'Organization Page updates',
      'Comments API',
      'Organization analytics (limited)',
    ],
    requiredAccountType:
      'Personal LinkedIn profile; organization Pages require Page admin access and Marketing Developer Platform approval',
    permissions: [
      'w_member_social',
      'r_organization_social',
      'w_organization_social',
      'r_organization_admin',
    ],
    restrictions: [
      'Organization APIs require an approved app and partner access',
      'Not all analytics are exposed through the API',
      'Rate limits apply per member and organization',
    ],
    privacy: PRIVACY_DEFAULT,
    capabilities: { publishing: true, messaging: false, comments: true, analytics: true },
    availability: 'live',
  },

  x: {
    id: 'x',
    label: 'X',
    tagline: 'Post updates, reply to mentions and send Direct Messages.',
    description:
      'X (formerly Twitter) is a real-time public conversation platform. SOCIAL SPHERE connects through the X API v2.',
    usedFor: ['Real-time updates', 'Public conversation', 'Direct messages', 'Brand monitoring'],
    socialSphereManages: [
      'Publish posts and threads',
      'Reply to mentions and replies',
      'Read and send Direct Messages',
      'Track post engagement',
    ],
    apiCapabilities: [
      'X API v2 (posts, replies, mentions)',
      'Direct Messages API',
      'Media upload',
    ],
    requiredAccountType: 'X account plus a developer account with a paid API access tier',
    permissions: ['tweet.read', 'tweet.write', 'users.read', 'dm.read', 'dm.write', 'offline.access'],
    restrictions: [
      'API access has usage caps and may incur costs depending on your tier',
      'The free tier has very low posting limits',
      'Rate limits apply per endpoint',
    ],
    privacy: PRIVACY_DEFAULT,
    capabilities: { publishing: true, messaging: true, comments: true, analytics: true },
    availability: 'pending',
  },

  youtube: {
    id: 'youtube',
    label: 'YouTube',
    tagline: 'Upload videos, manage metadata, comments and channel analytics.',
    description:
      "YouTube is the world's largest video platform, owned by Google. SOCIAL SPHERE connects through the YouTube Data API v3 and the YouTube Analytics API.",
    usedFor: ['Video publishing', 'Channel management', 'Comment engagement', 'Performance analytics'],
    socialSphereManages: [
      'Upload videos with titles, descriptions and tags',
      'Read and reply to comments',
      'View channel and video analytics',
    ],
    apiCapabilities: [
      'YouTube Data API v3 (upload, metadata)',
      'YouTube Comment API',
      'YouTube Analytics API',
    ],
    requiredAccountType:
      'Google account with a YouTube channel (verify the channel to upload videos longer than 15 minutes)',
    permissions: [
      'youtube.upload',
      'youtube.force-ssl',
      'youtube.readonly',
      'yt-analytics.readonly',
    ],
    restrictions: [
      'A daily API quota applies; uploads consume a large share of it',
      'Only channels you own can be managed',
      'Unverified channels are limited to 15-minute uploads',
      'Video processing and review can take time',
    ],
    privacy: PRIVACY_DEFAULT,
    capabilities: { publishing: true, messaging: false, comments: true, analytics: true },
    availability: 'live',
  },

  telegram: {
    id: 'telegram',
    label: 'Telegram',
    tagline: 'Bot and channel integrations for broadcasts and support.',
    description:
      'Telegram is a cloud-based messaging app known for speed and privacy. SOCIAL SPHERE connects through the Telegram Bot API using a bot you create and add to your channel or group.',
    usedFor: ['Channel broadcasts', 'Community support', 'Automated bot replies'],
    socialSphereManages: [
      'Broadcast to channels where your bot is an admin',
      'Handle support chats through the bot',
      'Send automated replies',
    ],
    apiCapabilities: [
      'Telegram Bot API (sendMessage, sendPhoto, sendVideo, sendMediaGroup, sendDocument, sendAudio)',
      'Channel, group and initiated private chat publishing',
      'Webhooks and supported message deletion (within 48 hours for groups/supergroups)',
    ],
    requiredAccountType:
      'Telegram channel or group where the Socialsphere bot is an administrator, or initiated bot private chat',
    permissions: ['Bot token (stored server-side only)', 'Channel/group admin rights for posting'],
    restrictions: [
      'Standard Bot API does not expose views, reach, impressions, or audience demographics',
      'Bots cannot message users who have not started the bot first',
      'Each chat destination must be verified with a one-time verification code',
    ],
    privacy: PRIVACY_DEFAULT,
    capabilities: { publishing: true, messaging: true, comments: false, analytics: false },
    availability: 'live',
  },

  snapchat: {
    id: 'snapchat',
    label: 'Snapchat',
    tagline: 'Public Profiles, Stories and Spotlight with limited API access.',
    description:
      'Snapchat is a multimedia messaging app. SOCIAL SPHERE targets Snapchat Public Profiles and the Snap Kit / Public Profile APIs where access is available; many capabilities require partnership approval.',
    usedFor: ['Public Profile Stories', 'Spotlight content', 'Audience analytics'],
    socialSphereManages: [
      'Stage Story and Spotlight content where the API permits',
      'View Public Profile metrics that are available',
    ],
    apiCapabilities: [
      'Snap Kit Login Kit',
      'Public Profile API (limited / partner-gated)',
      'Snap Marketing API (ads)',
    ],
    requiredAccountType: 'Snapchat Public Profile / Business account with approved API access',
    permissions: ['Snap Kit login', 'Public Profile access (partner approval)', 'Marketing API (ads)'],
    restrictions: [
      'Organic publishing through the API is heavily restricted and not broadly available',
      'Most capabilities require a partnership agreement with Snap',
      'Analytics are limited to what the Public Profile API exposes',
      'Messaging is not supported',
    ],
    privacy: PRIVACY_DEFAULT,
    capabilities: { publishing: true, messaging: false, comments: false, analytics: true },
    availability: 'pending',
  },

  pinterest: {
    id: 'pinterest',
    label: 'Pinterest',
    tagline: 'Create Pins, manage boards and view analytics.',
    description:
      'Pinterest is a visual discovery engine for finding ideas. SOCIAL SPHERE connects through the Pinterest API v5 for Business accounts.',
    usedFor: ['Visual discovery', 'Pin publishing', 'Board management', 'Analytics'],
    socialSphereManages: [
      'Create and schedule Pins',
      'Manage boards and sections',
      'Read and reply to comments',
      'View impressions and saves',
    ],
    apiCapabilities: ['Pinterest API v5 (Pins, boards)', 'Comments API', 'Analytics API'],
    requiredAccountType: 'Pinterest Business account with an approved API app',
    permissions: [
      'pins:read',
      'pins:write',
      'boards:read',
      'boards:write',
      'comments:read',
      'comments:write',
    ],
    restrictions: [
      'App review is required before production access',
      'Rate limits apply',
      'Some features require standard or partner access',
      'Video and large uploads have size limits',
    ],
    privacy: PRIVACY_DEFAULT,
    capabilities: { publishing: true, messaging: false, comments: true, analytics: true },
    availability: 'live',
  },
};

export function getPlatformCatalog(platform: SocialPlatform): PlatformCatalogEntry {
  return PLATFORM_CATALOG[platform];
}
