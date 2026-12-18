import type {
  InstagramPostFormat,
  MediaAttachment,
  PlatformContent,
  Post,
  PostWorkflowStatus,
  PublishablePlatform,
  PublishingJob,
  PublishingJobStatus,
  SocialAccount,
} from '../types';
import type {
  InstagramLocationSearchResult,
  PaginatedData,
  PlatformPreviewOut,
  PostOut,
  PostValidationResult,
  PublishAttemptOut,
  PublishJobOut,
  PublishStatusResponse,
} from '../types/api';
import { mapVariantToUiContent } from './aiContentService';
import { apiClient, buildApiUrl } from './apiClient';

export function extractPlatformPreviewText(content: PlatformContent | undefined): string {
  if (!content) return '';
  return (
    content.caption ||
    content.professionalDescription ||
    content.concisePost ||
    content.title ||
    content.pinTitle ||
    content.description ||
    content.pinDescription ||
    ''
  );
}

function mapBackendPostStatus(status: PostOut['status']): PostWorkflowStatus {
  if (status === 'partially_published') return 'partial_failure';
  if (status === 'publishing') return 'pending_approval';
  return status;
}

function mapBackendJobStatus(status: PublishJobOut['status']): PublishingJobStatus {
  switch (status) {
    case 'published':
      return 'published';
    case 'failed':
    case 'unknown':
      return 'failed';
    case 'cancelled':
    case 'skipped':
      return 'cancelled';
    default:
      return 'queued';
  }
}

export function mapPostOutToUi(doc: PostOut): Post {
  const platformContent: Partial<Record<PublishablePlatform, PlatformContent>> = {};
  const variantIdsByPlatform: Partial<Record<PublishablePlatform, string>> = {};
  const variantAccountIdsByPlatform: Partial<Record<PublishablePlatform, string>> = {};
  const variantContentByAccount: Record<string, PlatformContent> = {};
  const variantIdsByAccount: Record<string, string> = {};
  const variantMediaIdsByAccount: Record<string, string[]> = {};
  const platforms: PublishablePlatform[] = [];

  for (const variant of doc.variants ?? []) {
    const mapped = mapVariantToUiContent(variant);
    if (mapped) {
      if (!platforms.includes(mapped.platform)) {
        platforms.push(mapped.platform);
      }
      if (!platformContent[mapped.platform]) {
        platformContent[mapped.platform] = mapped;
        variantIdsByPlatform[mapped.platform] = variant.id;
        variantAccountIdsByPlatform[mapped.platform] = variant.social_account_id;
      }
      variantContentByAccount[variant.social_account_id] = mapped;
      variantIdsByAccount[variant.social_account_id] = variant.id;
      variantMediaIdsByAccount[variant.social_account_id] = variant.media_ids ?? [];
    }
  }

  return {
    id: doc.id,
    title: doc.title || doc.description?.slice(0, 60) || 'Untitled Post',
    summary: doc.description || '',
    objective: 'launch',
    targetAudience: doc.target_audience || '',
    language: doc.preferred_language || 'en',
    brandVoice: doc.tone || 'professional',
    media: null,
    platforms,
    platformContent,
    status: mapBackendPostStatus(doc.status),
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
    scheduledFor: doc.scheduled_at ?? undefined,
    version: doc.version,
    confirmedVersion: doc.confirmed_version,
    targetAccountIds: doc.target_account_ids,
    mediaIds: doc.media_ids,
    keywords: doc.keywords ?? [],
    variantIdsByPlatform,
    variantAccountIdsByPlatform,
    postFormat: doc.post_format ?? 'post',
    firstComment: doc.first_comment ?? undefined,
    location: doc.location ?? undefined,
    locationId: doc.location_id ?? undefined,
    shareToFeed: doc.share_to_feed ?? true,
    collaborators: doc.collaborators ?? [],
    isAiGenerated: doc.is_ai_generated ?? false,
    disableComments: doc.disable_comments ?? false,
    hideLikeAndViewCounts: doc.hide_like_and_view_counts ?? false,
    thumbOffsetMs: doc.thumb_offset_ms ?? null,
    coverMediaId: doc.cover_media_id ?? null,
    mediaAltTexts: doc.media_alt_texts ?? {},
    mediaEdits: (doc.media_edits as Post['mediaEdits']) ?? {},
    platformConfigs: doc.platform_configs ?? {},
    variantContentByAccount,
    variantIdsByAccount,
    variantMediaIdsByAccount,
  };
}

export function mapPublishJobOutToUi(
  job: PublishJobOut,
  relatedPost?: Post,
  accounts?: SocialAccount[],
  media?: MediaAttachment | null,
): PublishingJob | null {
  const plat = job.platform as string;
  if (
    plat !== 'instagram' &&
    plat !== 'facebook' &&
    plat !== 'linkedin' &&
    plat !== 'x' &&
    plat !== 'youtube' &&
    plat !== 'pinterest' &&
    plat !== 'whatsapp' &&
    plat !== 'telegram'
  ) {
    return null;
  }

  const p = plat as PublishablePlatform;
  const account = accounts?.find((a) => a.id === job.social_account_id);
  const accountVariant = relatedPost?.variantContentByAccount?.[job.social_account_id];
  const contentText = relatedPost
    ? extractPlatformPreviewText(accountVariant ?? relatedPost.platformContent[p]) ||
      relatedPost.summary
    : '';
  const hasMedia = Boolean(media || (relatedPost?.mediaIds?.length ?? 0) > 0);
  const mediaType = media ? media.type : hasMedia ? 'image' : 'text';

  let resultMessage = '';
  if (job.status === 'published') {
    if (p === 'whatsapp') {
      resultMessage = job.external_post_id
        ? `Accepted by WhatsApp Cloud API (WAMID: ${job.external_post_id}). Delivery & read statuses update via webhook.`
        : 'Accepted by WhatsApp Cloud API. Delivery updates arrive via webhook.';
    } else {
      resultMessage = job.external_post_url
        ? `Published cleanly (${job.external_post_url})`
        : job.external_post_id
          ? `Published (External ID: ${job.external_post_id})`
          : 'Published successfully.';
    }
    if (job.first_comment_status === 'failed') {
      resultMessage += ` First comment failed: ${job.first_comment_error || 'permission or API error'}.`;
    }
  } else if (job.status === 'failed' || job.status === 'unknown') {
    resultMessage = job.error_message || job.error_code || 'Publishing failed.';
  } else if (job.status === 'cancelled') {
    resultMessage = 'Publishing job cancelled.';
  } else if (job.status === 'skipped') {
    resultMessage = job.error_message || 'Destination skipped.';
  } else {
    resultMessage = `Status: ${job.status}`;
  }

  return {
    id: job.id,
    postId: job.post_id,
    platform: p,
    accountUsername: job.account_username || account?.username || account?.accountName || `@${p}`,
    captionSnapshot: contentText,
    media: media ?? relatedPost?.media ?? null,
    mediaType,
    status: mapBackendJobStatus(job.status),
    resultMessage,
    executedAt: job.completed_at || job.started_at || job.updated_at || job.created_at,
    externalPostId: job.external_post_id,
    externalPostUrl: job.external_post_url,
    backendStatus: job.status,
    accountDisplayName: job.account_display_name ?? account?.accountName,
    postFormat: job.post_format ?? null,
    firstCommentStatus: job.first_comment_status ?? null,
    firstCommentError: job.first_comment_error ?? null,
    commentControlStatus: job.comment_control_status ?? null,
    commentControlError: job.comment_control_error ?? null,
    operationId: job.operation_id,
    socialAccountId: job.social_account_id,
    errorCode: job.error_code,
    isDemo: false,
    retryCount: Math.max(0, (job.attempt_count ?? 1) - 1),
  };
}

export const postingService = {
  async listPosts(params?: {
    page?: number;
    page_size?: number;
    status?: string;
    search?: string;
  }): Promise<PaginatedData<PostOut>> {
    return apiClient.get<PaginatedData<PostOut>>('/posts', {
      params: {
        page: params?.page ?? 1,
        page_size: params?.page_size ?? 50,
        status: params?.status,
        search: params?.search,
      },
    });
  },

  async getPost(postId: string): Promise<PostOut> {
    return apiClient.get<PostOut>(`/posts/${encodeURIComponent(postId)}`);
  },

  async createPost(payload: {
    title?: string | null;
    description?: string;
    media_ids?: string[];
    target_account_ids?: string[];
    preferred_language?: string;
    tone?: string;
    target_audience?: string | null;
    keywords?: string[];
    call_to_action?: string | null;
    shared_content_type?: 'text' | 'post' | 'reel' | 'story' | 'video' | null;
    post_format?: InstagramPostFormat;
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
    media_edits?: Record<string, unknown>;
    platform_configs?: Record<string, Record<string, unknown>>;
  }): Promise<PostOut> {
    return apiClient.post<PostOut>('/posts', payload);
  },

  async updatePost(
    postId: string,
    payload: {
      version: number;
      title?: string | null;
      description?: string;
      media_ids?: string[];
      target_account_ids?: string[];
      preferred_language?: string;
      tone?: string;
      target_audience?: string | null;
      keywords?: string[];
      call_to_action?: string | null;
      shared_content_type?:
        | 'text'
        | 'post'
        | 'reel'
        | 'story'
        | 'video'
        | 'image'
        | 'document'
        | 'audio'
        | 'album'
        | 'template'
        | 'photo'
        | 'carousel'
        | 'shorts'
        | 'image_pin'
        | 'video_pin'
        | null;
      post_format?: InstagramPostFormat;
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
      media_edits?: Record<string, unknown>;
      platform_configs?: Record<string, Record<string, unknown>>;
    },
  ): Promise<PostOut> {
    return apiClient.patch<PostOut>(`/posts/${encodeURIComponent(postId)}`, payload);
  },

  async searchInstagramLocations(
    query: string,
    accountId?: string | null,
  ): Promise<InstagramLocationSearchResult> {
    return apiClient.get<InstagramLocationSearchResult>('/integrations/instagram/locations/search', {
      params: {
        q: query.trim(),
        account_id: accountId || undefined,
      },
    });
  },

  async deletePost(postId: string): Promise<void> {
    await apiClient.delete(`/posts/${encodeURIComponent(postId)}`);
  },

  async duplicatePost(postId: string): Promise<PostOut> {
    return apiClient.post<PostOut>(`/posts/${encodeURIComponent(postId)}/duplicate`);
  },

  async getPreviews(postId: string): Promise<PlatformPreviewOut[]> {
    return apiClient.get<PlatformPreviewOut[]>(`/posts/${encodeURIComponent(postId)}/previews`);
  },

  async updateVariant(
    postId: string,
    variantId: string,
    payload: {
      version?: number | null;
      caption?: string | null;
      title?: string | null;
      hashtags?: string[] | null;
      tags?: string[] | null;
      alt_text?: string | null;
      call_to_action?: string | null;
      privacy_status?: 'public' | 'unlisted' | 'private' | null;
      recipient_phone?: string | null;
      template_name?: string | null;
      template_language?: string | null;
      template_components?: unknown[] | null;
      whatsapp_consent_confirmed?: boolean | null;
      whatsapp_window_confirmed?: boolean | null;
      parse_mode?: 'HTML' | 'MarkdownV2' | null;
      media_ids?: string[] | null;
      enabled?: boolean | null;
      post_format?: InstagramPostFormat | null;
      first_comment?: string | null;
      location?: string | null;
      location_id?: string | null;
      share_to_feed?: boolean | null;
      collaborators?: string[] | null;
      is_ai_generated?: boolean | null;
      disable_comments?: boolean | null;
      hide_like_and_view_counts?: boolean | null;
      thumb_offset_ms?: number | null;
      cover_media_id?: string | null;
      media_alt_texts?: Record<string, string> | null;
      content_type?: string | null;
      link_url?: string | null;
      board_id?: string | null;
      board_section_id?: string | null;
      category_id?: string | null;
      default_language?: string | null;
      recording_date?: string | null;
      playlist_id?: string | null;
      made_for_kids?: boolean | null;
      embeddable?: boolean | null;
      public_stats_viewable?: boolean | null;
      license?: 'youtube' | 'creativeCommon' | null;
      visibility?: 'PUBLIC' | 'CONNECTIONS' | null;
      disable_reshare?: boolean | null;
      reply_settings?: 'everyone' | 'mentionedUsers' | 'following' | 'subscribers' | 'verified' | null;
      platform_settings?: Record<string, unknown> | null;
    },
  ): Promise<PostOut> {
    return apiClient.patch<PostOut>(
      `/posts/${encodeURIComponent(postId)}/variants/${encodeURIComponent(variantId)}`,
      payload,
    );
  },

  async validatePost(postId: string): Promise<PostValidationResult> {
    return apiClient.post<PostValidationResult>(`/posts/${encodeURIComponent(postId)}/validate`);
  },

  async publishPost(
    postId: string,
    payload: {
      confirm_publish: true;
      expected_version?: number | null;
      platforms?: string[] | null;
      account_ids?: string[] | null;
      idempotency_key?: string | null;
    },
  ): Promise<PublishStatusResponse> {
    return apiClient.post<PublishStatusResponse>(
      `/posts/${encodeURIComponent(postId)}/publish`,
      payload,
    );
  },

  async getPublishStatus(postId: string): Promise<PublishStatusResponse> {
    return apiClient.get<PublishStatusResponse>(`/posts/${encodeURIComponent(postId)}/status`);
  },

  async retryJobs(postId: string, jobIds?: string[] | null): Promise<PublishStatusResponse> {
    return apiClient.post<PublishStatusResponse>(
      `/posts/${encodeURIComponent(postId)}/retry`,
      jobIds ? { job_ids: jobIds } : {},
    );
  },

  async cancelPublishing(postId: string): Promise<PublishStatusResponse> {
    return apiClient.post<PublishStatusResponse>(`/posts/${encodeURIComponent(postId)}/cancel`);
  },

  async getJobAttempts(jobId: string): Promise<PublishAttemptOut[]> {
    return apiClient.get<PublishAttemptOut[]>(`/jobs/${encodeURIComponent(jobId)}/attempts`);
  },

  subscribePostEvents(
    postId: string,
    handlers: {
      onSnapshot?: (status: PublishStatusResponse) => void;
      onEvent?: (eventName: string, payload: Record<string, unknown>) => void;
      onError?: () => void;
    },
  ): () => void {
    const url = buildApiUrl(`/publishing/posts/${encodeURIComponent(postId)}/events`);
    const es = new EventSource(url, { withCredentials: true });
    let closed = false;

    const handleNamed = (name: string) => (evt: MessageEvent) => {
      try {
        const parsed = JSON.parse(evt.data) as Record<string, unknown>;
        if (name === 'snapshot') {
          handlers.onSnapshot?.(parsed as unknown as PublishStatusResponse);
        } else {
          handlers.onEvent?.(name, parsed);
        }
        if (name === 'post.completed' || name === 'post.partially_published') {
          closed = true;
          es.close();
        }
      } catch {
        // Ignore malformed SSE chunk
      }
    };

    const eventNames = [
      'snapshot',
      'post.queued',
      'post.processing',
      'media.uploading',
      'media.upload_progress',
      'platform.publishing',
      'platform.processing',
      'platform.retrying',
      'platform.published',
      'platform.failed',
      'post.completed',
      'post.partially_published',
    ];
    for (const evName of eventNames) {
      es.addEventListener(evName, handleNamed(evName));
    }

    es.onerror = () => {
      if (!closed) {
        closed = true;
        es.close();
        handlers.onError?.();
      }
    };

    return () => {
      closed = true;
      es.close();
    };
  },

  subscribeUserPublishingEvents(handlers: {
    onEvent?: (eventName: string, payload: Record<string, unknown>) => void;
    onError?: () => void;
  }): () => void {
    const url = buildApiUrl('/publishing/events');
    const es = new EventSource(url, { withCredentials: true });
    let closed = false;

    const eventNames = [
      'connected',
      'post.queued',
      'post.processing',
      'media.uploading',
      'media.upload_progress',
      'platform.publishing',
      'platform.processing',
      'platform.retrying',
      'platform.published',
      'platform.failed',
      'post.completed',
      'post.partially_published',
    ];
    for (const evName of eventNames) {
      es.addEventListener(evName, (evt: MessageEvent) => {
        try {
          const parsed = JSON.parse(evt.data) as Record<string, unknown>;
          handlers.onEvent?.(evName, parsed);
        } catch {
          // Ignore malformed SSE chunk
        }
      });
    }

    es.onerror = () => {
      if (!closed) {
        closed = true;
        es.close();
        handlers.onError?.();
      }
    };

    return () => {
      closed = true;
      es.close();
    };
  },
};
