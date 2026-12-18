import type { PlatformContent, PublishablePlatform } from '../types';
import type { BackendSocialPlatform, PostOut, PostVariantOut } from '../types/api';
import { ApiError, apiClient } from './apiClient';
import { toBackendAiTone, toBackendLanguageCode } from '../utils/istTime';

export interface AiStatusOut {
  configured: boolean;
  enabled?: boolean;
  provider: string;
  model: string;
  daily_limit: number;
  supported_modalities?: string[];
}

export interface GeneratedPlatformDescription {
  caption?: string;
  title?: string | null;
  hashtags?: string[];
  tags?: string[];
  keywords?: string[];
  alt_text?: string | null;
  call_to_action?: string | null;
  privacy_status?: string | null;
}

export interface GenerateDescriptionsInput {
  platforms: PublishablePlatform[];
  targetAccountIds?: string[];
  mediaIds?: string[];
  description: string;
  preferredLanguage?: string;
  tone?: string;
  targetAudience?: string | null;
  keywords?: string[];
  callToAction?: string | null;
  postFormat?: 'post' | 'reel' | 'story';
  platformFormats?: Record<string, string>;
  instructions?: string | null;
}

export interface GenerateDescriptionsResponse {
  provider: string;
  model: string;
  language: string;
  platforms: PublishablePlatform[];
  descriptions_by_platform: Partial<Record<PublishablePlatform, GeneratedPlatformDescription>>;
  variants_by_account_id: Record<string, GeneratedPlatformDescription>;
  confirmation_required_before_publish: boolean;
}

export interface StandaloneAiInput {
  description: string;
  mediaIds?: string[];
  targetAccountIds: string[];
  preferredLanguage?: string;
  tone?: string;
  targetAudience?: string | null;
  keywords?: string[];
  callToAction?: string | null;
  postFormat?: 'post' | 'reel' | 'story';
}

export function mapVariantToUiContent(variant: PostVariantOut): PlatformContent | null {
  const plat = variant.platform as string;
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
  const caption = variant.caption || '';
  const title = variant.title ?? undefined;
  const cta = variant.call_to_action ?? undefined;
  const altText = variant.alt_text ?? undefined;
  const hashtags = Array.isArray(variant.hashtags) ? variant.hashtags : [];
  const tags = Array.isArray(variant.tags) ? variant.tags : [];

  if (p === 'instagram') {
    return {
      platform: p,
      caption,
      hashtags,
      altText,
      editedAt: variant.updated_at,
    };
  }
  if (p === 'linkedin') {
    return {
      platform: p,
      caption,
      professionalDescription: caption,
      hashtags,
      cta,
      editedAt: variant.updated_at,
    };
  }
  if (p === 'x') {
    return {
      platform: p,
      caption,
      concisePost: caption,
      hashtags,
      editedAt: variant.updated_at,
    };
  }
  if (p === 'youtube') {
    return {
      platform: p,
      title: title || caption.slice(0, 80),
      description: caption,
      caption,
      tags,
      cta,
      editedAt: variant.updated_at,
    };
  }
  if (p === 'pinterest') {
    return {
      platform: p,
      pinTitle: title || caption.slice(0, 80),
      pinDescription: caption,
      title,
      caption,
      hashtags,
      editedAt: variant.updated_at,
    };
  }
  if (p === 'whatsapp') {
    return {
      platform: p,
      caption,
      recipientPhone: variant.recipient_phone ?? '',
      templateName: variant.template_name ?? '',
      templateLanguage: variant.template_language ?? 'en_US',
      templateComponents: variant.template_components ?? [],
      whatsappConsentConfirmed: Boolean(variant.whatsapp_consent_confirmed),
      whatsappWindowConfirmed: Boolean(variant.whatsapp_window_confirmed),
      editedAt: variant.updated_at,
    };
  }
  if (p === 'telegram') {
    return {
      platform: p,
      caption,
      parseMode: variant.parse_mode ?? 'HTML',
      editedAt: variant.updated_at,
    };
  }
  return {
    platform: p,
    caption,
    hashtags,
    cta,
    editedAt: variant.updated_at,
  };
}

export interface StreamDescriptionsCallbacks {
  signal?: AbortSignal;
  onStatus?: (status: { stage: string; message: string }) => void;
  onPlatformDelta?: (delta: {
    platform: PublishablePlatform;
    caption?: string;
    title?: string;
  }) => void;
  onPlatformComplete?: (payload: {
    platform: PublishablePlatform;
    data: GeneratedPlatformDescription;
  }) => void;
}

function buildGenerateDescriptionsBody(input: GenerateDescriptionsInput) {
  return {
    platforms: input.platforms,
    target_account_ids: input.targetAccountIds ?? [],
    media_ids: input.mediaIds ?? [],
    description: input.description.trim(),
    preferred_language: toBackendLanguageCode(input.preferredLanguage),
    tone: toBackendAiTone(input.tone),
    target_audience: input.targetAudience ?? null,
    keywords: input.keywords ?? [],
    call_to_action: input.callToAction ?? null,
    post_format: input.postFormat ?? 'post',
    platform_formats: input.platformFormats ?? {},
    instructions: input.instructions?.trim() || null,
  };
}

export const aiContentService = {
  async getStatus(): Promise<AiStatusOut> {
    return apiClient.get<AiStatusOut>('/ai/status');
  },

  async generateForPost(
    postId: string,
    params?: {
      media_ids?: string[];
      description?: string;
      target_account_ids?: string[];
      preferred_language?: string;
      tone?: string;
      target_audience?: string | null;
      keywords?: string[];
      call_to_action?: string | null;
      post_format?: 'post' | 'reel' | 'story';
      content_type?: string | null;
      platform_formats?: Record<string, string>;
    },
  ): Promise<PostOut> {
    return apiClient.post<PostOut>(`/posts/${encodeURIComponent(postId)}/generate`, {
      ...params,
      preferred_language: params?.preferred_language
        ? toBackendLanguageCode(params.preferred_language)
        : undefined,
      tone: params?.tone ? toBackendAiTone(params.tone) : undefined,
    });
  },

  async regenerateVariant(
    postId: string,
    params: {
      social_account_id?: string | null;
      platform?: BackendSocialPlatform | null;
      tone?: string | null;
      preferred_language?: string | null;
      instructions?: string | null;
      post_format?: 'post' | 'reel' | 'story' | null;
      content_type?: string | null;
    },
  ): Promise<PostOut> {
    return apiClient.post<PostOut>(`/posts/${encodeURIComponent(postId)}/regenerate`, {
      ...params,
      tone: params.tone ? toBackendAiTone(params.tone) : undefined,
      preferred_language: params.preferred_language
        ? toBackendLanguageCode(params.preferred_language)
        : undefined,
    });
  },

  async generateDescriptions(
    input: GenerateDescriptionsInput,
  ): Promise<GenerateDescriptionsResponse> {
    return apiClient.post<GenerateDescriptionsResponse>(
      '/ai/generate-descriptions',
      buildGenerateDescriptionsBody(input),
    );
  },

  async generateDescriptionsStream(
    input: GenerateDescriptionsInput,
    callbacks: StreamDescriptionsCallbacks = {},
  ): Promise<GenerateDescriptionsResponse> {
    const body = buildGenerateDescriptionsBody(input);
    let finalResponse: GenerateDescriptionsResponse | null = null;
    let streamError: ApiError | null = null;

    try {
      await apiClient.postStream('/ai/generate-descriptions/stream', body, {
        signal: callbacks.signal,
        onEvent: (eventName, raw) => {
          if (!raw || typeof raw !== 'object') return;
          const payload = raw as Record<string, unknown>;
          if (eventName === 'status') {
            callbacks.onStatus?.({
              stage: String(payload.stage ?? 'generating'),
              message: String(payload.message ?? 'Generating...'),
            });
          } else if (eventName === 'platform.delta') {
            const plat = payload.platform as PublishablePlatform | undefined;
            if (!plat) return;
            callbacks.onPlatformDelta?.({
              platform: plat,
              caption: typeof payload.caption === 'string' ? payload.caption : undefined,
              title: typeof payload.title === 'string' ? payload.title : undefined,
            });
          } else if (eventName === 'platform.complete') {
            const plat = payload.platform as PublishablePlatform | undefined;
            const data = payload.data as GeneratedPlatformDescription | undefined;
            if (!plat || !data) return;
            callbacks.onPlatformComplete?.({ platform: plat, data });
          } else if (eventName === 'complete') {
            finalResponse = payload as unknown as GenerateDescriptionsResponse;
          } else if (eventName === 'error') {
            streamError = new ApiError({
              status: typeof payload.status === 'number' ? payload.status : 502,
              code: typeof payload.code === 'string' ? payload.code : 'PROVIDER_ERROR',
              message:
                typeof payload.message === 'string'
                  ? payload.message
                  : 'AI generation failed.',
              details: payload.details ?? null,
            });
          }
        },
      });
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.code === 'STREAM_UNSUPPORTED' || err.status === 404 || err.status === 405)
      ) {
        return aiContentService.generateDescriptions(input);
      }
      throw err;
    }

    if (streamError) {
      throw streamError;
    }
    if (!finalResponse) {
      throw new ApiError({
        status: 502,
        code: 'STREAM_INCOMPLETE',
        message: 'AI stream ended before completion.',
      });
    }
    return finalResponse;
  },

  async generateStandalone(input: StandaloneAiInput): Promise<{
    variants_by_account_id: Record<string, Record<string, unknown>>;
    confirmation_required_before_publish: boolean;
  }> {
    return apiClient.post('/ai/generate', {
      media_ids: input.mediaIds ?? [],
      description: input.description.trim(),
      target_account_ids: input.targetAccountIds,
      preferred_language: toBackendLanguageCode(input.preferredLanguage),
      tone: toBackendAiTone(input.tone),
      target_audience: input.targetAudience ?? null,
      keywords: input.keywords ?? [],
      call_to_action: input.callToAction ?? null,
      post_format: input.postFormat,
    });
  },
};
