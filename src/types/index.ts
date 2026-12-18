export type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'whatsapp'
  | 'linkedin'
  | 'x'
  | 'youtube'
  | 'telegram'
  | 'snapchat'
  | 'pinterest';

export type PublishablePlatform =
  | 'instagram'
  | 'facebook'
  | 'linkedin'
  | 'x'
  | 'youtube'
  | 'pinterest'
  | 'whatsapp'
  | 'telegram';

export type ThemeMode = 'light' | 'dark' | 'system';

export type DateRangeKey = '7d' | '30d' | '90d';

export interface InstagramCapabilities {
  api_version?: string;
  auth_method?: string;
  account_type?: string;
  can_publish_feed: boolean;
  can_publish_carousel: boolean;
  can_publish_reel: boolean;
  can_publish_story: boolean;
  story_creator_warning?: boolean;
  can_manage_comments: boolean;
  supports_first_comment: boolean;
  supports_disable_comments: boolean;
  supports_collaborators: boolean;
  max_collaborators: number;
  supports_ai_label: boolean;
  supports_alt_text: boolean;
  supports_reel_cover: boolean;
  supports_share_to_feed: boolean;
  supports_location_id: boolean;
  supports_hide_like_counts: boolean;
  supports_auto_share_to_facebook: boolean;
  supports_insights?: boolean;
}

export interface AccountCapabilities {
  platform: string;
  account_type: string;
  eligibility_status:
    | 'supported'
    | 'unsupported'
    | 'permission_required'
    | 'account_not_eligible'
    | 'temporarily_unavailable';
  can_publish: boolean;
  reconnect_required: boolean;
  missing_permissions: string[];
  supported_content_types: string[];
  supported_settings: Record<string, unknown>;
  media_constraints: {
    allowed_image_mimes?: string[];
    allowed_video_mimes?: string[];
    max_image_bytes?: number;
    max_video_bytes?: number;
    thumbnail_mimes?: string[];
    thumbnail_max_bytes?: number;
    aspect_ratios?: Record<string, string[]>;
    duration_limits?: Record<string, number>;
  };
  api_tier?: string | null;
  api_version?: string | null;
  notes: string[];
}

export type AspectRatioOption = 'original' | '1:1' | '4:5' | '2:3' | '16:9' | '9:16' | '1.91:1';

export interface MediaEditSpec {
  sourceMediaId?: string;
  targetPlatform?: PublishablePlatform;
  contentType?: string;
  aspectRatio: AspectRatioOption;
  cropX: number;
  cropY: number;
  cropWidth: number;
  cropHeight: number;
  zoom: number;
  rotation: 0 | 90 | 180 | 270;
  trimStartSeconds?: number | null;
  trimEndSeconds?: number | null;
  preserveAudio?: boolean;
}

export interface SocialAccount {
  id: string;
  platform: SocialPlatform;
  accountName: string;
  username: string;
  followers: number;
  connected: boolean;
  canPublish: boolean;
  canMessage: boolean;
  canManageComments: boolean;
  lastSyncedAt: string | null;
  statusLabel: 'Connected' | 'Cloud API Ready' | 'Not Connected';
  permissionsGranted: string[];
  accountType?: string;
  backendStatus?: 'connected' | 'cloud_api_configured' | 'expired' | 'revoked' | 'error' | 'disconnected';
  profileImageUrl?: string | null;
  tokenExpiresAt?: string | null;
  lastError?: string | null;
  instagramCapabilities?: InstagramCapabilities | null;
  accountCapabilities?: AccountCapabilities | null;
}

export interface MediaAttachment {
  id: string;
  name: string;
  type: 'image' | 'video' | 'audio' | 'document';
  sizeBytes: number;
  processedSizeBytes?: number | null;
  mimeType: string;
  previewUrl: string;
  thumbnailUrl?: string | null;
  description: string;
  backendStatus?: string;
  width?: number | null;
  height?: number | null;
  aspectRatio?: number | null;
  durationSeconds?: number | null;
  frameRate?: number | null;
  containerFormat?: string | null;
  videoCodec?: string | null;
  audioCodec?: string | null;
  hasAudio?: boolean | null;
  sourceMediaId?: string | null;
  purpose?: string | null;
  editSpec?: MediaEditSpec | null;
}

export interface PlatformContent {
  platform: PublishablePlatform;
  caption?: string;
  hashtags?: string[];
  cta?: string;
  altText?: string;
  communityText?: string;
  professionalDescription?: string;
  businessContext?: string;
  concisePost?: string;
  title?: string;
  description?: string;
  tags?: string[];
  pinTitle?: string;
  pinDescription?: string;
  templateLanguage?: string;
  templateComponents?: unknown[];
  recipientPhone?: string;
  templateName?: string;
  whatsappConsentConfirmed?: boolean;
  whatsappWindowConfirmed?: boolean;
  parseMode?: 'HTML' | 'MarkdownV2' | null;
  editedAt?: string;
}

export type InstagramPostFormat = 'post' | 'reel' | 'story';

export type SharedMainContentType = 'text' | 'post' | 'reel' | 'story' | 'video';

export type PlatformContentType =
  | 'post'
  | 'carousel'
  | 'reel'
  | 'story'
  | 'text'
  | 'photo'
  | 'video'
  | 'shorts'
  | 'image'
  | 'document'
  | 'audio'
  | 'template'
  | 'album'
  | 'image_pin'
  | 'video_pin';

export interface PlatformVariantDraft {
  contentType: PlatformContentType;
  caption: string;
  title: string;
  hashtags: string[];
  tags: string[];
  mediaGallery: MediaAttachment[];
  mediaEdits: Record<string, MediaEditSpec>;
  originalsByMediaId: Record<string, MediaAttachment>;
  coverMedia: MediaAttachment | null;
  thumbOffsetMs: number | null;
  altText: string;
  mediaAltTexts: Record<string, string>;
  // Instagram / Facebook shared
  firstComment: string;
  location: string;
  locationId: string;
  // Instagram specific
  shareToFeed: boolean;
  collaborators: string[];
  isAiGenerated: boolean;
  disableComments: boolean;
  // Facebook / LinkedIn / Pinterest link
  linkUrl: string;
  // YouTube specific
  categoryId: string;
  defaultLanguage: string;
  recordingDate: string;
  playlistId: string;
  madeForKids: boolean | null;
  privacyStatus: 'private' | 'unlisted' | 'public';
  embeddable: boolean;
  publicStatsViewable: boolean;
  license: 'youtube' | 'creativeCommon';
  // LinkedIn specific
  visibility: 'PUBLIC' | 'CONNECTIONS';
  disableReshare: boolean;
  // X specific
  replySettings: 'everyone' | 'mentionedUsers' | 'following' | 'subscribers' | 'verified';
  // Pinterest specific
  boardId: string;
  boardSectionId: string;
  // WhatsApp & Telegram specific
  recipientPhone: string;
  templateName: string;
  templateLanguage: string;
  whatsappConsentConfirmed: boolean;
  whatsappWindowConfirmed: boolean;
  parseMode: 'HTML' | 'MarkdownV2' | null;
}

export type PostWorkflowStatus =
  | 'draft'
  | 'pending_approval'
  | 'scheduled'
  | 'published'
  | 'partial_failure'
  | 'failed'
  | 'cancelled';

export interface Post {
  id: string;
  title: string;
  summary: string;
  objective: 'awareness' | 'engagement' | 'traffic' | 'leads' | 'launch';
  targetAudience: string;
  language: string;
  brandVoice: string;
  media: MediaAttachment | null;
  platforms: PublishablePlatform[];
  platformContent: Partial<Record<PublishablePlatform, PlatformContent>>;
  status: PostWorkflowStatus;
  createdAt: string;
  updatedAt: string;
  scheduledFor?: string;
  version?: number;
  confirmedVersion?: number | null;
  targetAccountIds?: string[];
  mediaIds?: string[];
  keywords?: string[];
  variantIdsByPlatform?: Partial<Record<PublishablePlatform, string>>;
  variantAccountIdsByPlatform?: Partial<Record<PublishablePlatform, string>>;
  metrics?: {
    likes: number;
    comments: number;
    shares: number;
    reach: number;
    impressions: number;
    views?: number;
    engagement?: number;
  };
  postFormat?: InstagramPostFormat;
  firstComment?: string;
  location?: string;
  locationId?: string;
  shareToFeed?: boolean;
  collaborators?: string[];
  isAiGenerated?: boolean;
  disableComments?: boolean;
  hideLikeAndViewCounts?: boolean;
  thumbOffsetMs?: number | null;
  coverMediaId?: string | null;
  mediaAltTexts?: Record<string, string>;
  mediaEdits?: Record<string, MediaEditSpec>;
  platformConfigs?: Record<string, Record<string, unknown>>;
  mediaGallery?: MediaAttachment[];
  variantContentByAccount?: Record<string, PlatformContent>;
  variantIdsByAccount?: Record<string, string>;
  variantMediaIdsByAccount?: Record<string, string[]>;
}

export interface ScheduledPost {
  id: string;
  postId: string;
  title: string;
  captionPreview: string;
  media: MediaAttachment | null;
  mediaGallery?: MediaAttachment[];
  platforms: PublishablePlatform[];
  platformContent?: Partial<Record<PublishablePlatform, PlatformContent>>;
  scheduledAt: string; // ISO string
  scheduledAtUtc?: string;
  scheduledDateIst?: string | null;
  scheduledTimeIst?: string | null;
  scheduledAtIst?: string | null;
  timezone: string;
  status: 'scheduled' | 'published' | 'cancelled' | 'paused' | 'failed';
  scheduleVersion?: number;
  postVersion?: number;
  createdAt: string;
  simulatedNote: string;
  postFormat?: InstagramPostFormat;
  firstComment?: string;
  location?: string;
  locationId?: string;
  shareToFeed?: boolean;
  targetAccountIds?: string[];
  mediaIds?: string[];
  variantContentByAccount?: Record<string, PlatformContent>;
  variantIdsByAccount?: Record<string, string>;
  variantMediaIdsByAccount?: Record<string, string[]>;
}

export type PublishingJobStatus = 'published' | 'failed' | 'cancelled' | 'draft' | 'queued';

export interface PublishingJob {
  id: string;
  postId: string;
  scheduledPostId?: string;
  platform: PublishablePlatform;
  accountUsername: string;
  captionSnapshot: string;
  media: MediaAttachment | null;
  mediaType: 'image' | 'video' | 'document' | 'audio' | 'text';
  status: PublishingJobStatus;
  resultMessage: string;
  executedAt: string;
  externalPostId?: string | null;
  externalPostUrl?: string | null;
  backendStatus?: string;
  operationId?: string;
  socialAccountId?: string;
  errorCode?: string | null;
  isDemo?: boolean;
  retryCount: number;
  accountDisplayName?: string;
  postFormat?: InstagramPostFormat | 'shorts' | 'video' | null;
  firstCommentStatus?: string | null;
  firstCommentError?: string | null;
  commentControlStatus?: string | null;
  commentControlError?: string | null;
}

export interface Comment {
  id: string;
  platform: Exclude<PublishablePlatform, never>;
  accountId: string;
  authorName: string;
  authorUsername: string;
  authorInitials: string;
  postTitle: string;
  postThumbnailUrl: string;
  content: string;
  createdAt: string;
  isRead: boolean;
  status: 'unanswered' | 'replied';
  assignedTo: string | null;
  replies: {
    id: string;
    author: string;
    content: string;
    createdAt: string;
    isDemo: true;
  }[];
}

export interface Message {
  id: string;
  conversationId: string;
  sender: 'customer' | 'agent' | 'automation';
  senderName: string;
  content: string;
  timestamp: string;
  isDemo: true;
}

export interface Conversation {
  id: string;
  platform: 'instagram' | 'facebook' | 'whatsapp' | 'linkedin' | 'x' | 'telegram';
  customerName: string;
  customerHandle: string;
  customerInitials: string;
  customerEmail: string;
  customerLocation: string;
  customerTags: string[];
  customerNotes: string;
  unreadCount: number;
  isArchived: boolean;
  assignedTo: string | null;
  lastMessageAt: string;
  messages: Message[];
}

export interface AutomationRule {
  id: string;
  name: string;
  platform: 'all' | Conversation['platform'];
  keyword: string;
  suggestedResponse: string;
  enabled: boolean;
  triggerCount: number;
  updatedAt: string;
}

export interface AutomationActivity {
  id: string;
  ruleId: string;
  ruleName: string;
  conversationId: string;
  customerName: string;
  platform: Conversation['platform'];
  matchedKeyword: string;
  responseSent: string;
  triggeredAt: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string;
  avatarPreset: string;
  coverTheme: string;
  coverImageUrl?: string;
  handle: string;
  brandName: string;
  website: string;
  industry: string;
  country: string;
  city: string;
  phone: string;
  timezone: string;
  preferredLanguage: string;
  brandDescription: string;
}

export interface UserSettings {
  theme: ThemeMode;
  notifications: {
    publishResults: boolean;
    newMessages: boolean;
    newComments: boolean;
    weeklyDigest: boolean;
    automationTriggers: boolean;
  };
  language: string;
  timezone: string;
  dateFormat: 'MMM dd, yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd';
  aiPreferences: {
    brandVoice: 'Balanced & Clear' | 'Bold & Direct' | 'Warm & Community' | 'Executive & Analytical';
    defaultHashtags: string;
    defaultCta: string;
    includeEmoji: boolean;
  };
  activeSessions: {
    id: string;
    device: string;
    location: string;
    lastActive: string;
    current: boolean;
  }[];
}

export interface SubscriptionPlan {
  id: 'free' | 'pro' | 'business';
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  maxAccounts: number;
  aiGenerationsLimit: number;
  scheduledPostsLimit: number;
  teamSeats: number;
  highlighted?: boolean;
  features: {
    label: string;
    included: boolean;
    detail?: string;
  }[];
}

export interface BillingInvoice {
  id: string;
  date: string;
  planName: string;
  cycle: 'monthly' | 'annual';
  amount: string;
  status: 'Paid' | 'Scheduled' | 'Demo Paid' | 'Demo Scheduled';
}

export interface AuthSession {
  userId: string;
  email: string;
  fullName: string;
  loggedInAt: string;
  role: 'user' | 'admin';
  isVerified: boolean;
  verificationRequired: boolean;
  showVerificationPopup: boolean;
  requiresEmailCompletion: boolean;
  avatarUrl: string | null;
  timezone: string;
  language: string;
  twoFactorEnabled?: boolean;
}

export type DemoSession = AuthSession;

export interface AnalyticsPoint {
  dateLabel: string;
  followers: number;
  likes: number;
  comments: number;
  shares: number;
  reach: number;
  impressions: number;
}

export interface PlatformComparisonPoint {
  platform: string;
  followers: number;
  engagement: number;
  reach: number;
  impressions: number;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
  closing?: boolean;
}
