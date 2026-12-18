import type { SocialAccount, SocialPlatform } from '../types';
import {
  PLATFORM_CATALOG,
  PLATFORM_ORDER,
  type PlatformCatalogEntry,
} from './platformCatalog';

/**
 * Front-end preview accounts.
 *
 * These seed the demo experience across Dashboard, Posting, Scheduling,
 * History, Billing, etc. so every screen can be explored before the FastAPI
 * backend and real OAuth integrations exist. Replace with backend data when
 * the connection services go live.
 */
export const INITIAL_DEMO_ACCOUNTS: SocialAccount[] = [
  {
    id: 'acc-ig-1',
    platform: 'instagram',
    accountName: 'Social Sphere HQ',
    username: '@socialsphere.hq',
    followers: 42800,
    connected: true,
    canPublish: true,
    canMessage: true,
    canManageComments: true,
    lastSyncedAt: '2026-12-10T16:45:00.000Z',
    statusLabel: 'Connected',
    permissionsGranted: [
      'instagram_basic',
      'instagram_content_publish',
      'instagram_manage_comments',
      'instagram_manage_messages',
      'instagram_manage_insights',
    ],
  },
  {
    id: 'acc-fb-1',
    platform: 'facebook',
    accountName: 'Social Sphere Page',
    username: 'SocialSpherePage',
    followers: 28400,
    connected: true,
    canPublish: true,
    canMessage: true,
    canManageComments: true,
    lastSyncedAt: '2026-12-10T16:30:00.000Z',
    statusLabel: 'Connected',
    permissionsGranted: [
      'pages_show_list',
      'pages_manage_posts',
      'pages_read_engagement',
      'pages_manage_engagement',
    ],
  },
  {
    id: 'acc-li-1',
    platform: 'linkedin',
    accountName: 'Social Sphere',
    username: 'company/social-sphere',
    followers: 19650,
    connected: true,
    canPublish: true,
    canMessage: true,
    canManageComments: true,
    lastSyncedAt: '2026-12-10T15:55:00.000Z',
    statusLabel: 'Connected',
    permissionsGranted: ['w_organization_social', 'r_organization_social', 'r_organization_admin'],
  },
  {
    id: 'acc-x-1',
    platform: 'x',
    accountName: 'Social Sphere',
    username: '@socialsphereapp',
    followers: 15200,
    connected: true,
    canPublish: true,
    canMessage: true,
    canManageComments: true,
    lastSyncedAt: '2026-12-10T15:40:00.000Z',
    statusLabel: 'Connected',
    permissionsGranted: ['tweet.read', 'tweet.write', 'users.read', 'dm.read', 'dm.write'],
  },
  {
    id: 'acc-yt-1',
    platform: 'youtube',
    accountName: 'Social Sphere',
    username: '@SocialSphereHQ',
    followers: 11800,
    connected: true,
    canPublish: true,
    canMessage: false,
    canManageComments: true,
    lastSyncedAt: '2026-12-10T15:20:00.000Z',
    statusLabel: 'Connected',
    permissionsGranted: ['youtube.readonly', 'youtube.upload', 'youtube.force-ssl'],
  },
  {
    id: 'acc-pi-1',
    platform: 'pinterest',
    accountName: 'Social Sphere',
    username: '@socialsphere',
    followers: 8900,
    connected: true,
    canPublish: true,
    canMessage: false,
    canManageComments: false,
    lastSyncedAt: '2026-12-10T15:05:00.000Z',
    statusLabel: 'Connected',
    permissionsGranted: ['boards:read', 'pins:read', 'pins:write'],
  },
];

/**
 * Lightweight capability metadata kept for backward compatibility.
 * The authoritative platform configuration lives in `platformCatalog.ts`.
 */
export interface PlatformCapabilityMeta {
  platform: SocialPlatform;
  label: string;
  supportsPublishing: boolean;
  supportsMessaging: boolean;
  supportsComments: boolean;
  oauthNote: string;
  permissions: string[];
  simulatedFeatures: string[];
  apiWaitingFeatures: string[];
}

function toCapabilityMeta(entry: PlatformCatalogEntry): PlatformCapabilityMeta {
  return {
    platform: entry.id,
    label: entry.label,
    supportsPublishing: entry.capabilities.publishing,
    supportsMessaging: entry.capabilities.messaging,
    supportsComments: entry.capabilities.comments,
    oauthNote: entry.description,
    permissions: entry.permissions,
    simulatedFeatures: [],
    apiWaitingFeatures: [],
  };
}

export const PLATFORM_METADATA = Object.fromEntries(
  PLATFORM_ORDER.map((platform) => [platform, toCapabilityMeta(PLATFORM_CATALOG[platform])]),
) as Record<SocialPlatform, PlatformCapabilityMeta>;
