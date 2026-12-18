import type { PlatformContent, PublishablePlatform } from '../types';
import type { BackendSocialPlatform, PostOut, PostVariantOut } from '../types/api';
import { apiClient } from './apiClient';
import { toBackendAiTone, toBackendLanguageCode } from '../utils/istTime';

export interface AiStatusOut {
  configured: boolean;
  provider: string;
  model: string;
  daily_limit: number;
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
