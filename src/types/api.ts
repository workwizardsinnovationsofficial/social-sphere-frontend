export type BackendSocialPlatform =
  | 'facebook'
  | 'instagram'
  | 'linkedin'
  | 'x'
  | 'youtube'
  | 'pinterest'
  | 'whatsapp'
  | 'telegram';

export type BackendAccountType =
  | 'facebook_page'
  | 'instagram_business'
  | 'instagram_creator'
  | 'linkedin_person'
  | 'linkedin_organization'
  | 'x_user'
  | 'youtube_channel'
  | 'pinterest_account'
  | 'whatsapp_business'
  | 'telegram_channel'
  | 'telegram_group'
  | 'telegram_private';

export type BackendConnectionStatus =
  | 'connected'
  | 'cloud_api_configured'
  | 'expired'
  | 'revoked'
  | 'error'
  | 'disconnected';

export type BackendPostStatus =
  | 'draft'
  | 'scheduled'
  | 'publishing'
  | 'published'
  | 'partially_published'
  | 'failed'
  | 'cancelled';

export type BackendPublishJobStatus =
  | 'pending'
  | 'queued'
  | 'processing'
  | 'uploading_media'
  | 'publishing'
  | 'published'
  | 'retrying'
  | 'failed'
  | 'skipped'
  | 'cancelled'
  | 'unknown';

export type BackendScheduledPostStatus =
  | 'scheduled'
  | 'claiming'
  | 'triggered'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type BackendMediaType = 'image' | 'video' | 'document' | 'audio';
export type BackendMediaStatus =
  | 'pending_upload'
  | 'quarantined'
  | 'processing'
  | 'ready'
  | 'failed'
  | 'deleted';

export type BackendNotificationType =
  | 'email_verification_reminder'
  | 'publish_success'
  | 'publish_failure'
  | 'partial_publish'
  | 'scheduled_reminder'
  | 'token_expiring'
  | 'reconnect_required'
  | 'system';

export interface DisplayTimeEntry {
  date: string;
  time: string;
  datetime: string;
  iso: string;
  timezone: string;
}

export interface PageMeta {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface PaginatedData<T> {
  items: T[];
  pagination: PageMeta;
}

import type { AccountCapabilities, InstagramCapabilities } from './index';

export interface ApiSuccessEnvelope<T> {
  success: true;
  message: string;
  data: T;
  request_id?: string | null;
}

export interface ApiErrorBody {
  code?: string;
  message?: string;
  details?: unknown;
  show_verification_popup?: boolean;
  popup_title?: string;
  popup_actions?: string[];
}

export interface ApiErrorEnvelope {
  success: false;
  error: ApiErrorBody;
  request_id?: string | null;
}

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  status: 'active' | 'suspended' | 'deleted';
  is_verified: boolean;
  verified_at: string | null;
  last_login_at: string | null;
  avatar_url: string | null;
  avatar_preset?: string | null;
  cover_theme?: string | null;
  handle?: string | null;
  brand_name?: string | null;
  industry?: string | null;
  country?: string | null;
  city?: string | null;
  website?: string | null;
  brand_description?: string | null;
  phone?: string | null;
  timezone: string;
  language: string;
  two_factor_enabled?: boolean;
  two_factor_method?: string;
  two_factor_enabled_at?: string | null;
  two_factor_updated_at?: string | null;
  password_changed_at?: string | null;
  created_at: string;
  updated_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface AuthSessionResult {
  is_authenticated: boolean;
  is_verified: boolean;
  verification_required: boolean;
  show_verification_popup: boolean;
  requires_2fa?: boolean;
  challenge_id?: string | null;
  reauth_token?: string | null;
  masked_email?: string | null;
  resend_after?: number | null;
  method?: string | null;
  user: UserPublic | null;
  access_token: string | null;
  refresh_token: string | null;
  token_type: string;
  expires_in: number | null;
  csrf_token: string | null;
  requires_email_completion: boolean;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface OtpChallengeOut {
  sent: boolean;
  challenge_id: string;
  masked_email: string;
  expires_in: number;
  resend_after: number;
  method: string;
  display_timezone?: string;
  display_times?: Record<string, DisplayTimeEntry>;
}

export interface VerifyPasswordResetOtpResult {
  verified: boolean;
  reset_token: string;
  expires_in: number;
}

export interface TwoFactorStatusOut {
  two_factor_enabled: boolean;
  two_factor_method: string;
  masked_email: string;
  email_verified: boolean;
  has_password: boolean;
  auth_providers: string[];
  two_factor_enabled_at: string | null;
  two_factor_updated_at: string | null;
  password_changed_at: string | null;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface SendVerificationResult {
  sent: boolean;
  already_verified: boolean;
  expires_in_minutes?: number;
  expires_at_ist?: string;
  expires_date_ist?: string;
  expires_time_ist?: string;
  display_timezone?: string;
  task_id?: string;
}

export interface VerifyEmailResult {
  is_verified: boolean;
  verification_required: boolean;
  show_verification_popup: boolean;
  redirect_url: string;
  user: UserPublic;
}

export interface GoogleAuthStartResult {
  provider: string;
  authorization_url: string;
  redirect_uri?: string;
  scopes?: string[];
  instructions?: string;
}

export interface SessionInfo {
  id: string;
  user_agent: string | null;
  ip_address: string | null;
  auth_provider: 'local' | 'google' | 'facebook' | 'linkedin' | 'x';
  is_current: boolean;
  created_at: string;
  last_used_at: string;
  expires_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface ProviderInfoOut {
  platform: BackendSocialPlatform;
  display_name: string;
  configured: boolean;
  availability_status: string;
  redirect_uri: string | null;
  max_text_length: number;
  max_title_length: number | null;
  max_hashtags: number;
  supports_text_only: boolean;
  supports_image: boolean;
  supports_video: boolean;
  max_images: number;
  max_videos: number;
  supported_account_types: BackendAccountType[];
  supports_analytics: boolean;
  unsupported_notes: string[];
}

export type ProviderStatusSummaryMap = Record<
  string,
  { configured: boolean; status: string }
>;

export interface SocialAccountOut {
  id: string;
  platform: BackendSocialPlatform;
  account_type: BackendAccountType;
  platform_account_id: string;
  username: string;
  display_name: string;
  profile_image_url: string | null;
  status: BackendConnectionStatus;
  capabilities: Record<string, unknown>;
  instagram_capabilities?: InstagramCapabilities | null;
  account_capabilities?: AccountCapabilities | null;
  scopes: string[];
  token_expires_at: string | null;
  last_validated_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface AvailableAccountCandidate {
  platform_account_id: string;
  account_type: BackendAccountType;
  username: string;
  display_name: string;
  profile_image_url: string | null;
  metadata: Record<string, unknown>;
}

export interface ProviderStatusDetail {
  provider: BackendSocialPlatform;
  display_name: string;
  configured: boolean;
  availability_status: string;
  reason: string | null;
  connected: boolean;
  connected_count: number;
  accounts: SocialAccountOut[];
}

export interface TelegramChallengeOut {
  provider: 'telegram';
  chat_id: string;
  verification_code: string;
  expires_in_seconds: number;
  bot_username: string;
  instructions: string;
}

export interface MediaOut {
  id: string;
  filename: string;
  media_type: BackendMediaType;
  mime_type: string;
  file_size_bytes: number;
  processed_size_bytes?: number | null;
  status: BackendMediaStatus;
  width: number | null;
  height: number | null;
  aspect_ratio?: number | null;
  duration_seconds: number | null;
  frame_rate?: number | null;
  container_format?: string | null;
  video_codec?: string | null;
  audio_codec?: string | null;
  has_audio?: boolean | null;
  source_media_id?: string | null;
  purpose?: string | null;
  transform_spec?: Record<string, unknown> | null;
  folder_id: string | null;
  thumbnail_url: string | null;
  download_url?: string | null;
  validation_error: string | null;
  created_at: string;
  updated_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface MediaMetadataOut {
  media_id: string;
  media_type: BackendMediaType;
  mime_type: string;
  file_size_bytes: number;
  width: number | null;
  height: number | null;
  aspect_ratio: number | null;
  duration_seconds: number | null;
  frame_rate: number | null;
  container_format: string | null;
  video_codec: string | null;
  audio_codec: string | null;
  has_audio: boolean | null;
  ffmpeg_available: boolean;
  instagram_compatibility: Record<string, unknown>;
}

export interface TransformMediaRequest {
  target_platform?: BackendSocialPlatform;
  target_account_id?: string | null;
  content_type?: string | null;
  post_format?: string;
  aspect_ratio?: 'original' | '1:1' | '4:5' | '2:3' | '16:9' | '9:16' | '1.91:1';
  crop_x?: number;
  crop_y?: number;
  crop_width?: number;
  crop_height?: number;
  zoom?: number;
  rotation?: 0 | 90 | 180 | 270;
  trim_start_seconds?: number | null;
  trim_end_seconds?: number | null;
  preserve_audio?: boolean;
}

export interface MediaProcessingJobOut {
  job_id: string;
  status: 'pending' | 'processing' | 'ready' | 'failed' | 'cancelled';
  source_media_id: string;
  processed_media_id: string | null;
  processed_media: MediaOut | null;
  transform_spec: Record<string, unknown>;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface InstagramLocationItem {
  id: string;
  name: string;
  category?: string | null;
  city?: string | null;
  country?: string | null;
  address?: string | null;
}

export interface InstagramLocationSearchResult {
  supported: boolean;
  reason: string | null;
  graph_code?: number | null;
  items: InstagramLocationItem[];
}

export interface MediaFolderOut {
  id: string;
  name: string;
  created_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface PresignedUploadOut {
  media_id: string;
  object_key: string;
  upload_mode: 'single_put' | 'multipart';
  upload_url: string | null;
  multipart_upload_id: string | null;
  part_urls: Array<{ part_number: number; upload_url: string }>;
  expires_in_seconds: number;
  required_headers: Record<string, string>;
}

export interface PostVariantOut {
  id: string;
  post_id: string;
  social_account_id: string;
  platform: BackendSocialPlatform;
  account_type: BackendAccountType;
  content_type?: string | null;
  caption: string;
  title: string | null;
  hashtags: string[];
  tags: string[];
  alt_text: string | null;
  call_to_action: string | null;
  privacy_status: string | null;
  recipient_phone: string | null;
  template_name: string | null;
  template_language?: string | null;
  template_components?: unknown[];
  whatsapp_consent_confirmed?: boolean;
  whatsapp_window_confirmed?: boolean;
  parse_mode?: 'HTML' | 'MarkdownV2' | null;
  media_ids: string[];
  enabled: boolean;
  ai_generated: boolean;
  is_valid: boolean;
  validation_errors: string[];
  validation_warnings: string[];
  updated_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
  shared_content_type?: 'text' | 'post' | 'reel' | 'story' | 'video' | null;
  post_format?: 'post' | 'reel' | 'story';
  first_comment?: string | null;
  location?: string | null;
  location_id?: string | null;
  share_to_feed?: boolean;
  collaborators?: string[];
  is_ai_generated?: boolean;
  disable_comments?: boolean;
  hide_like_and_view_counts?: boolean;
  thumb_offset_ms?: number | null;
  cover_media_id?: string | null;
  media_alt_texts?: Record<string, string>;
  link_url?: string | null;
  board_id?: string | null;
  board_section_id?: string | null;
  category_id?: string | null;
  default_language?: string | null;
  recording_date?: string | null;
  playlist_id?: string | null;
  made_for_kids?: boolean | null;
  embeddable?: boolean;
  public_stats_viewable?: boolean;
  license?: string | null;
  visibility?: string | null;
  disable_reshare?: boolean;
  reply_settings?: string | null;
  platform_settings?: Record<string, unknown>;
}

export interface PostOut {
  id: string;
  user_id: string;
  title: string | null;
  description: string;
  status: BackendPostStatus;
  version: number;
  confirmed_version: number | null;
  confirmed_at: string | null;
  media_ids: string[];
  target_account_ids: string[];
  preferred_language: string;
  tone: string;
  target_audience: string | null;
  keywords: string[];
  call_to_action: string | null;
  scheduled_at: string | null;
  published_at: string | null;
  variants: PostVariantOut[];
  created_at: string;
  updated_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
  shared_content_type?: 'text' | 'post' | 'reel' | 'story' | 'video' | null;
  post_format?: 'post' | 'reel' | 'story';
  first_comment?: string | null;
  location?: string | null;
  location_id?: string | null;
  share_to_feed?: boolean;
  collaborators?: string[];
  is_ai_generated?: boolean;
  disable_comments?: boolean;
  hide_like_and_view_counts?: boolean;
  thumb_offset_ms?: number | null;
  cover_media_id?: string | null;
  media_alt_texts?: Record<string, string>;
  media_edits?: Record<string, Record<string, unknown>>;
  platform_configs?: Record<string, Record<string, unknown>>;
}

export interface PlatformPreviewMediaItem {
  id: string;
  media_type: BackendMediaType;
  mime_type: string;
  preview_url: string | null;
  thumbnail_url: string | null;
  download_url?: string | null;
  width: number | null;
  height: number | null;
  duration_seconds: number | null;
}

export interface PlatformPreviewOut {
  variant_id: string;
  platform: BackendSocialPlatform;
  content_type?: string | null;
  connected_account: {
    id: string;
    platform: BackendSocialPlatform;
    account_type: BackendAccountType;
    username: string;
    display_name: string;
    profile_image_url: string | null;
    status: BackendConnectionStatus;
    instagram_capabilities?: InstagramCapabilities | null;
    account_capabilities?: AccountCapabilities | null;
  };
  profile_image: string | null;
  username: string;
  caption: string;
  title: string | null;
  hashtags: string[];
  tags: string[];
  alt_text: string | null;
  call_to_action: string | null;
  privacy_status: string | null;
  media_preview_urls: string[];
  media_type: BackendMediaType | null;
  media_dimensions: Array<{ width: number | null; height: number | null }>;
  media_items: PlatformPreviewMediaItem[];
  character_count: number;
  platform_character_limit: number;
  validation_warnings: string[];
  validation_errors: string[];
  publishing_eligible: boolean;
  unsupported_feature_info: string[];
  manual_share_fallback: Record<string, unknown> | null;
  rendering_disclaimer: string;
  post_format?: 'post' | 'reel' | 'story';
  first_comment?: string | null;
  location?: string | null;
  location_id?: string | null;
  share_to_feed?: boolean;
  collaborators?: string[];
  is_ai_generated?: boolean;
  disable_comments?: boolean;
  hide_like_and_view_counts?: boolean;
  thumb_offset_ms?: number | null;
  cover_media_id?: string | null;
  cover_preview_url?: string | null;
  media_alt_texts?: Record<string, string>;
  first_comment_supported?: boolean;
  location_supported?: boolean;
  instagram_capabilities?: InstagramCapabilities | null;
  account_capabilities?: AccountCapabilities | null;
  link_url?: string | null;
  board_id?: string | null;
  board_section_id?: string | null;
  category_id?: string | null;
  default_language?: string | null;
  recording_date?: string | null;
  playlist_id?: string | null;
  made_for_kids?: boolean | null;
  embeddable?: boolean;
  public_stats_viewable?: boolean;
  license?: string | null;
  visibility?: string | null;
  disable_reshare?: boolean;
  reply_settings?: string | null;
  platform_settings?: Record<string, unknown>;
}

export interface PostValidationResult {
  post_id: string;
  version: number;
  all_valid: boolean;
  eligible_destinations: number;
  variants: Array<{
    variant_id: string;
    social_account_id: string;
    platform: BackendSocialPlatform;
    is_valid: boolean;
    errors: string[];
    warnings: string[];
  }>;
}

export interface PublishJobOut {
  id: string;
  operation_id: string;
  post_id: string;
  variant_id: string;
  social_account_id: string;
  platform: BackendSocialPlatform;
  status: BackendPublishJobStatus;
  attempt_count: number;
  max_attempts: number;
  creation_id?: string | null;
  external_post_id: string | null;
  external_post_url: string | null;
  error_code: string | null;
  error_message: string | null;
  manual_share_data: Record<string, unknown> | null;
  scheduled_for: string | null;
  requested_at?: string | null;
  started_at: string | null;
  upload_started_at?: string | null;
  upload_completed_at?: string | null;
  published_at?: string | null;
  completed_at: string | null;
  upload_progress_pct?: number | null;
  processing_stage?: string | null;
  status_message?: string | null;
  provider_upload_status?: string | null;
  provider_processing_status?: string | null;
  provider_visibility_status?: string | null;
  verify_attempts?: number;
  next_verify_at?: string | null;
  created_at: string;
  updated_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
  account_username?: string | null;
  account_display_name?: string | null;
  account_profile_image_url?: string | null;
  post_format?: 'post' | 'reel' | 'story' | 'shorts' | 'video' | null;
  content_type?: string | null;
  first_comment_status?: string | null;
  first_comment_id?: string | null;
  first_comment_error?: string | null;
  comment_control_status?: string | null;
  comment_control_error?: string | null;
}

export interface PublishAttemptOut {
  id: string;
  job_id: string;
  user_id: string;
  post_id: string;
  social_account_id: string;
  platform: BackendSocialPlatform;
  attempt_number: number;
  status: string;
  http_status: number | null;
  provider_request_id: string | null;
  external_post_id: string | null;
  error_code: string | null;
  error_message: string | null;
  duration_ms: number | null;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
  updated_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface PublishStatusResponse {
  post_id: string;
  post_status: BackendPostStatus;
  operation_id: string | null;
  total_jobs: number;
  completed_jobs: number;
  processing_jobs?: number;
  failed_jobs: number;
  pending_jobs: number;
  skipped_jobs: number;
  requested_at?: string | null;
  updated_at?: string | null;
  jobs: PublishJobOut[];
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface ScheduledPostOut {
  id: string;
  post_id: string;
  user_id: string;
  scheduled_at_utc: string;
  scheduled_date_ist: string | null;
  scheduled_time_ist: string | null;
  scheduled_at_ist: string | null;
  user_timezone: string;
  status: BackendScheduledPostStatus;
  schedule_version: number;
  operation_id: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface PostAnalyticsOut {
  id: string;
  publication_id?: string | null;
  social_account_id: string;
  platform: BackendSocialPlatform;
  post_id: string | null;
  external_post_id: string;
  post_format?: string | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves?: number | null;
  reposts?: number | null;
  views: number | null;
  impressions: number | null;
  reach: number | null;
  engagement: number | null;
  total_interactions?: number | null;
  profile_visits?: number | null;
  follows?: number | null;
  supported: boolean;
  unsupported_reason: string | null;
  data_freshness?: string | null;
  synced_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface NotificationOut {
  id: string;
  user_id: string;
  type: BackendNotificationType;
  channel: 'in_app' | 'email';
  title: string;
  message: string;
  is_read: boolean;
  read_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface NotificationsListResponse {
  items: NotificationOut[];
  unread_count: number;
  pagination: PageMeta;
}

export interface DashboardSummaryOut {
  generated_at: string | null;
  generated_at_ist?: string;
  generated_date_ist?: string;
  generated_time_ist?: string;
  total_connected_accounts: number;
  total_drafts: number;
  total_published_posts: number;
  total_scheduled_posts: number;
  total_failed_posts: number;
  platform_publishing_counts: Array<{
    platform: BackendSocialPlatform;
    published_count: number;
    failed_count: number;
  }>;
  account_health: Array<{
    id: string;
    platform: BackendSocialPlatform;
    account_type: BackendAccountType;
    username: string;
    display_name: string;
    status: BackendConnectionStatus;
    token_expires_at?: string | null;
    last_error?: string | null;
    display_timezone?: string;
    display_times?: Record<string, DisplayTimeEntry>;
  }>;
  recent_publishing_activity: Array<{
    id: string;
    post_id: string;
    platform: BackendSocialPlatform;
    status: BackendPublishJobStatus;
    external_post_url?: string | null;
    error_message?: string | null;
    created_at: string;
    display_timezone?: string;
    display_times?: Record<string, DisplayTimeEntry>;
  }>;
  upcoming_scheduled_posts: ScheduledPostOut[];
  recent_notifications: NotificationOut[];
  is_verified?: boolean;
  verification_required?: boolean;
  show_verification_popup?: boolean;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface UserSettingsOut {
  user_id: string;
  timezone: string;
  language: string;
  default_ai_tone: string;
  email_notifications_enabled: boolean;
  publish_failure_alerts: boolean;
  token_expiry_alerts: boolean;
  scheduled_reminders: boolean;
  updated_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export interface ActivityLogOut {
  id: string;
  user_id: string;
  action: string;
  resource_type: string | null;
  resource_id: string | null;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
  updated_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
}

export type MetricAvailabilityStatus =
  | 'available'
  | 'unavailable'
  | 'unsupported'
  | 'pending'
  | 'processing'
  | 'permission_required'
  | 'expired'
  | 'temporarily_failed'
  | 'stale';

export interface MetricAvailabilityEntry {
  status: MetricAvailabilityStatus;
  reason: string | null;
  source_metric: string | null;
}

export interface HistoryMediaItemOut {
  id: string | null;
  media_type: string;
  mime_type: string | null;
  filename: string | null;
  preview_url: string | null;
  original_url?: string | null;
  published_url?: string | null;
  thumbnail_url: string | null;
  provider_url: string | null;
  variant_kind?: string;
  is_archived?: boolean;
  width: number | null;
  height: number | null;
  duration_seconds: number | null;
  file_size_bytes?: number | null;
}

export interface HistoryAnalyticsPreviewOut {
  views: number | null;
  reach: number | null;
  impressions?: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  clicks?: number | null;
  total_interactions: number | null;
  replies: number | null;
  synced_at: string | null;
  last_attempted_at?: string | null;
  story_status: string | null;
  data_freshness: string | null;
}

export interface HistoryPublicationOut {
  id: string;
  publication_id: string;
  post_id: string;
  variant_id: string;
  operation_id: string;
  social_account_id: string;
  platform: BackendSocialPlatform;
  account_username: string | null;
  account_display_name: string | null;
  account_profile_image_url: string | null;
  account_status?: string | null;
  account_disconnected?: boolean;
  disconnected_message?: string | null;
  content_type: 'post' | 'carousel' | 'reel' | 'story' | 'shorts' | 'video' | 'image' | 'text' | string;
  post_format: string | null;
  status: BackendPublishJobStatus;
  publication_status?: string;
  provider_status?: string | null;
  publication_status_reason?: string | null;
  publication_status_checked_at?: string | null;
  analytics_sync_status?: string;
  analytics_permission_status?: string | null;
  visibility?: string | null;
  deleted_at?: string | null;
  deleted_at_ist?: string | null;
  deletion_source?: string | null;
  deletion_supported?: boolean;
  external_post_id: string | null;
  creation_id: string | null;
  external_post_url: string | null;
  caption: string;
  media_items: HistoryMediaItemOut[];
  first_comment_status: string | null;
  first_comment_error: string | null;
  comment_control_status: string | null;
  comment_control_error: string | null;
  error_code: string | null;
  error_message: string | null;
  attempt_count: number;
  insights_eligible: boolean;
  insights_ineligible_reason: string | null;
  story_status: string | null;
  requested_at?: string | null;
  upload_started_at?: string | null;
  upload_completed_at?: string | null;
  upload_progress_pct?: number | null;
  processing_stage?: string | null;
  status_message?: string | null;
  provider_upload_status?: string | null;
  provider_processing_status?: string | null;
  provider_visibility_status?: string | null;
  published_at: string | null;
  published_date_ist: string | null;
  published_time_ist: string | null;
  last_successful_sync_at?: string | null;
  last_attempted_sync_at?: string | null;
  created_at: string;
  updated_at: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
  analytics_preview: HistoryAnalyticsPreviewOut | null;
  provider_ids?: Record<string, unknown>;
  whatsapp_details?: {
    sender_business_name?: string | null;
    sender_phone?: string | null;
    phone_number_id?: string | null;
    waba_id?: string | null;
    recipient_masked?: string | null;
    message_type?: string | null;
    template_name?: string | null;
    message_status?: string | null;
    provider_message_id?: string | null;
    accepted_at?: string | null;
    sent_at_ist?: string | null;
    delivered_at?: string | null;
    delivered_at_ist?: string | null;
    read_at?: string | null;
    read_at_ist?: string | null;
    failed_at?: string | null;
    failed_reason?: string | null;
    last_sync_ist?: string | null;
    campaign_summary?: {
      total?: number;
      sent?: number;
      delivered?: number;
      read?: number;
      failed?: number;
    } | null;
  } | null;
  telegram_details?: {
    chat_id?: string | null;
    chat_name?: string | null;
    chat_username?: string | null;
    chat_type?: string | null;
    message_id?: string | null;
    message_ids?: string[];
    message_link?: string | null;
    parse_mode?: string | null;
    reactions?: Record<string, number>;
    reactions_total?: number;
    reactions_updated_ist?: string | null;
    last_edited_ist?: string | null;
    bot_api_limitation_note?: string | null;
  } | null;
  linkedin_details?: {
    author_urn?: string | null;
    account_type?: string | null;
    is_organization?: boolean;
    analytics_supported?: boolean;
    required_scope?: string | null;
    granted_scopes?: string[];
    analytics_access_note?: string | null;
    unsupported_reason?: string | null;
  } | null;
}

export interface FollowerBreakdownOut {
  supported: boolean;
  followers: number | null;
  non_followers: number | null;
  followers_pct: number | null;
  non_followers_pct: number | null;
  reason: string | null;
}

export interface SourceMetricRow {
  label: string;
  value: number;
  pct: number | null;
}

export interface DemographicRow {
  label: string;
  value: number;
  pct: number;
}

export interface InstagramInsightsOut {
  publication_id: string;
  post_id: string;
  platform: BackendSocialPlatform;
  connected_account: {
    id: string;
    platform_account_id?: string | null;
    username?: string | null;
    display_name?: string | null;
    profile_image_url?: string | null;
    account_type?: string | null;
    status?: string | null;
    scopes?: string[];
  };
  external_post_id: string | null;
  creation_id: string | null;
  content_type: 'post' | 'carousel' | 'reel' | 'story' | string;
  post_format: 'post' | 'reel' | 'story' | null;
  published_at: string | null;
  published_date_ist: string | null;
  published_time_ist: string | null;
  caption: string;
  media_items: HistoryMediaItemOut[];
  provider_media: {
    id?: string;
    media_type?: string | null;
    media_product_type?: string | null;
    permalink?: string | null;
    media_url?: string | null;
    thumbnail_url?: string | null;
    caption?: string | null;
    timestamp?: string | null;
    children?: Array<{
      id: string;
      media_type: string;
      media_url?: string | null;
      thumbnail_url?: string | null;
    }>;
  };
  permalink: string | null;
  publishing_status: string;
  publication_status?: string;
  provider_status?: string | null;
  publication_status_reason?: string | null;
  publication_status_checked_at?: string | null;
  analytics_sync_status?: string;
  analytics_permission_status?: string | null;
  visibility?: string | null;
  deleted_at?: string | null;
  deleted_at_ist?: string | null;
  deletion_source?: string | null;
  account_disconnected?: boolean;
  disconnected_message?: string | null;
  deletion_supported?: boolean;
  is_shorts?: boolean;
  story_status: 'active' | 'expired' | string | null;
  overview: {
    views: number | null;
    impressions?: number | null;
    accounts_reached: number | null;
    total_interactions: number | null;
    interactions_label?: string;
    interactions_is_calculated: boolean;
    interactions_included_metrics?: string[];
    interactions_formula_note: string | null;
    profile_activity: number | null;
    replies: number | null;
    clicks?: number | null;
    total_watch_time_ms: number | null;
    avg_watch_time_ms: number | null;
    navigation_actions: number | null;
  };
  engagement: {
    likes: number | null;
    comments: number | null;
    shares: number | null;
    saves: number | null;
    reposts: number | null;
    replies: number | null;
  };
  views_breakdown: {
    total_views: number | null;
    accounts_reached: number | null;
    follower_breakdown: FollowerBreakdownOut;
    top_sources: SourceMetricRow[];
    top_sources_supported: boolean;
    top_sources_reason: string | null;
  };
  interactions_breakdown: {
    total_interactions: number | null;
    interactions_label?: string;
    is_calculated: boolean;
    included_metrics?: string[];
    formula_note: string | null;
    follower_breakdown: FollowerBreakdownOut;
    items: SourceMetricRow[];
  };
  profile_activity: {
    attribution: string;
    total: number | null;
    profile_visits: number | null;
    follows: number | null;
    action_breakdown: Record<string, number>;
    supported: boolean;
    reason: string | null;
  };
  reel_performance: {
    applicable: boolean;
    total_watch_time_ms: number | null;
    total_watch_time_formatted: string | null;
    avg_watch_time_ms: number | null;
    avg_watch_time_formatted: string | null;
    skip_rate: number | null;
    replays: number | null;
    retention_curve_supported: boolean;
    retention_curve_note: string;
  };
  story_navigation: {
    applicable: boolean;
    story_status: string | null;
    total_navigation: number | null;
    taps_forward: number | null;
    taps_back: number | null;
    swipe_forward: number | null;
    exits: number | null;
    viewer_list_supported: boolean;
    viewer_list_note: string;
  };
  audience_demographics: {
    account_level: boolean;
    disclaimer: string;
    eligible: boolean;
    status?: string | null;
    metric_source: string | null;
    timeframe: string | null;
    reason: string | null;
    gender: DemographicRow[];
    age: DemographicRow[];
    country: DemographicRow[];
    city: DemographicRow[];
  };
  youtube_metrics?: {
    is_shorts?: boolean;
    views: number | null;
    likes: number | null;
    comments: number | null;
    shares: number | null;
    engaged_views?: number | null;
    estimated_minutes_watched: number | null;
    average_view_duration_seconds: number | null;
    average_view_percentage: number | null;
    subscribers_gained: number | null;
    subscribers_lost: number | null;
    net_subscribers: number | null;
  } | null;
  platform_metrics?: {
    impressions?: number | null;
    clicks?: number | null;
    pin_clicks?: number | null;
    outbound_clicks?: number | null;
    engaged_views?: number | null;
    estimated_minutes_watched?: number | null;
    average_view_duration_seconds?: number | null;
    average_view_percentage?: number | null;
    subscribers_gained?: number | null;
    subscribers_lost?: number | null;
    replays?: number | null;
    video_3s_views?: number | null;
    reactions_breakdown?: Record<string, number>;
  };
  reactions_breakdown?: Record<string, number>;
  processing_delay_note?: string | null;
  metric_availability: Record<string, MetricAvailabilityEntry>;
  last_updated_at: string | null;
  last_updated_ist: string | null;
  last_attempted_at?: string | null;
  last_attempted_ist?: string | null;
  data_freshness: string;
  snapshot_count: number;
  stale_warning: string | null;
  safe_error: string | null;
  permission_required: boolean;
  missing_permissions: string[];
  refresh_cooldown_remaining_seconds: number;
  provider_api_version: string;
  display_timezone: string;
  display_times: Record<string, DisplayTimeEntry>;
  provider_ids?: Record<string, unknown>;
  whatsapp_details?: HistoryPublicationOut['whatsapp_details'];
  telegram_details?: HistoryPublicationOut['telegram_details'];
  linkedin_details?: HistoryPublicationOut['linkedin_details'];
}

export interface InsightsTrendPointOut {
  collected_at: string;
  label_ist: string;
  date_ist: string;
  time_ist: string;
  views: number | null;
  reach: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  reposts: number | null;
  total_interactions: number | null;
  profile_visits: number | null;
  follows: number | null;
  replies: number | null;
  avg_watch_time_ms: number | null;
  total_watch_time_ms: number | null;
}

export interface InsightsTrendsOut {
  publication_id: string;
  content_type: string;
  range: string;
  metric_type: string;
  has_enough_points: boolean;
  note: string;
  points: InsightsTrendPointOut[];
}

export interface InstagramCommentReplyOut {
  id: string;
  username: string | null;
  text: string;
  timestamp: string | null;
  timestamp_ist: string | null;
  hidden: boolean;
}

export interface InstagramCommentOut {
  id: string;
  username: string | null;
  text: string;
  timestamp: string | null;
  timestamp_ist: string | null;
  hidden: boolean;
  replies: InstagramCommentReplyOut[];
}

export interface InstagramCommentsListOut {
  publication_id: string;
  external_post_id: string | null;
  supported: boolean;
  can_moderate: boolean;
  permission_required: boolean;
  reason: string | null;
  total_count: number | null;
  next_cursor: string | null;
  has_more: boolean;
  items: InstagramCommentOut[];
}

export type DeletePublicationMode = 'delete_from_social' | 'remove_from_history' | 'delete_both';

export interface DeletePublicationOut {
  publication_id: string;
  platform: BackendSocialPlatform;
  mode: string;
  supports_api_delete: boolean;
  deleted_from_provider: boolean;
  removed_from_history: boolean;
  publication_status: string;
  external_post_url: string | null;
  message: string;
}

export interface SyncPublicationStatusOut {
  publication_id: string;
  platform: BackendSocialPlatform;
  publication_status: string;
  provider_status?: string | null;
  reason: string | null;
  checked_at: string;
  checked_at_ist: string | null;
  deleted_at?: string | null;
  deleted_at_ist?: string | null;
  deletion_source?: string | null;
  external_post_url: string | null;
}
