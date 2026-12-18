import type {
  MediaAttachment,
  MediaEditSpec,
  PlatformContentType,
  PlatformVariantDraft,
  PublishablePlatform,
  SharedMainContentType,
  SocialAccount,
} from '../../types';
import { PLATFORM_LABELS } from '../ui/PlatformIcon';

export const MAX_SHARED_IMAGES = 5;

export const SHARED_CONTENT_TYPES: Array<{ id: SharedMainContentType; label: string }> = [
  { id: 'text', label: 'Text' },
  { id: 'post', label: 'Post' },
  { id: 'reel', label: 'Reel' },
  { id: 'story', label: 'Story' },
  { id: 'video', label: 'Video' },
];

export const PLATFORM_MAX_MEDIA: Record<PublishablePlatform, number> = {
  instagram: 10,
  facebook: 10,
  youtube: 1,
  linkedin: 9,
  x: 4,
  pinterest: 1,
  whatsapp: 1,
  telegram: 10,
};

export interface SyncedPlatformResolution {
  contentType: PlatformContentType | null;
  supported: boolean;
  message: string | null;
}

/**
 * Central platform capability registry mapping a single shared content type into
 * each platform's native content type without silent lossy downgrades.
 */
export function resolveSyncedPlatformContent(
  sharedType: SharedMainContentType,
  platform: PublishablePlatform,
  sharedMedia: MediaAttachment[],
): SyncedPlatformResolution {
  const imgCount = sharedMedia.filter((m) => m.type === 'image').length;
  const vidCount = sharedMedia.filter((m) => m.type === 'video').length;
  const docCount = sharedMedia.filter((m) => m.type === 'document').length;
  const audCount = sharedMedia.filter((m) => m.type === 'audio').length;
  const mediaCount = sharedMedia.length;

  if (docCount > 0) {
    if (platform === 'whatsapp' || platform === 'telegram' || platform === 'linkedin') {
      return { contentType: 'document', supported: true, message: null };
    }
    return {
      contentType: null,
      supported: false,
      message: `${PLATFORM_LABELS[platform]} does not support document file attachments.`,
    };
  }

  if (audCount > 0) {
    if (platform === 'whatsapp' || platform === 'telegram') {
      return { contentType: 'audio', supported: true, message: null };
    }
    return {
      contentType: null,
      supported: false,
      message: `${PLATFORM_LABELS[platform]} does not support standalone audio files.`,
    };
  }

  if (sharedType === 'text') {
    if (
      platform === 'facebook' ||
      platform === 'linkedin' ||
      platform === 'x' ||
      platform === 'whatsapp' ||
      platform === 'telegram'
    ) {
      return { contentType: 'text', supported: true, message: null };
    }
    if (platform === 'instagram') {
      return {
        contentType: null,
        supported: false,
        message: 'Instagram requires at least 1 image or video; text-only posts are unsupported.',
      };
    }
    if (platform === 'youtube') {
      return {
        contentType: null,
        supported: false,
        message: 'YouTube requires a video file (Community text posts have no official publishing API).',
      };
    }
    return {
      contentType: null,
      supported: false,
      message: 'Pinterest Pins require an image or video.',
    };
  }

  if (sharedType === 'post') {
    if (platform === 'instagram') {
      return {
        contentType: mediaCount >= 2 ? 'carousel' : 'post',
        supported: true,
        message: null,
      };
    }
    if (platform === 'facebook') {
      return {
        contentType: imgCount > 0 || mediaCount > 0 ? 'photo' : 'text',
        supported: true,
        message: null,
      };
    }
    if (platform === 'linkedin') {
      return {
        contentType: vidCount > 0 ? 'video' : imgCount >= 2 ? 'carousel' : imgCount === 1 ? 'image' : 'text',
        supported: true,
        message: null,
      };
    }
    if (platform === 'x') {
      return { contentType: vidCount > 0 ? 'video' : imgCount > 0 ? 'image' : 'text', supported: true, message: null };
    }
    if (platform === 'whatsapp') {
      if (vidCount > 0) return { contentType: 'video', supported: true, message: null };
      if (imgCount > 0) return { contentType: 'image', supported: true, message: null };
      return { contentType: 'text', supported: true, message: null };
    }
    if (platform === 'telegram') {
      if (mediaCount >= 2) return { contentType: 'album', supported: true, message: null };
      if (vidCount > 0) return { contentType: 'video', supported: true, message: null };
      if (imgCount === 1) return { contentType: 'image', supported: true, message: null };
      return { contentType: 'text', supported: true, message: null };
    }
    if (platform === 'pinterest') {
      return { contentType: 'image_pin', supported: true, message: null };
    }
    return {
      contentType: null,
      supported: false,
      message: 'YouTube does not support image-only Posts. Upload a video or switch to Video / Shorts.',
    };
  }

  if (sharedType === 'reel') {
    if (platform === 'instagram' || platform === 'facebook') {
      return { contentType: 'reel', supported: true, message: null };
    }
    if (platform === 'youtube') {
      return { contentType: 'shorts', supported: true, message: null };
    }
    if (platform === 'linkedin' || platform === 'x') {
      return { contentType: 'video', supported: true, message: null };
    }
    if (platform === 'pinterest') {
      return { contentType: 'video_pin', supported: true, message: null };
    }
    return {
      contentType: null,
      supported: false,
      message: `${PLATFORM_LABELS[platform]} does not support the Reel format via official API.`,
    };
  }

  if (sharedType === 'story') {
    if (platform === 'instagram' || platform === 'facebook') {
      return { contentType: 'story', supported: true, message: null };
    }
    return {
      contentType: null,
      supported: false,
      message: `${PLATFORM_LABELS[platform]} does not support the Story format via official API.`,
    };
  }

  if (platform === 'instagram') {
    return { contentType: 'reel', supported: true, message: null };
  }
  if (platform === 'pinterest') {
    return { contentType: 'video_pin', supported: true, message: null };
  }
  return { contentType: 'video', supported: true, message: null };
}

/**
 * Bidirectional reverse mapping: changing a platform-specific content type from any
 * platform tab updates the shared main content type to keep all platforms in sync.
 */
export function sharedMainTypeFromPlatformContent(
  contentType: PlatformContentType | string,
  platform: PublishablePlatform,
): SharedMainContentType {
  const ct = String(contentType || '').toLowerCase();
  if (ct === 'text') return 'text';
  if (ct === 'story') return 'story';
  if (ct === 'reel' || ct === 'shorts') return 'reel';
  if (ct === 'video' || ct === 'video_pin') return 'video';
  if (platform === 'youtube') return 'video';
  return 'post';
}

/**
 * Resolves the active media array for a given platform from the shared originals
 * plus any platform-specific derived crops/trims and optional subset selection.
 */
export function resolvePlatformMediaSelection(
  platform: PublishablePlatform,
  sharedMedia: MediaAttachment[],
  derivedByPlatform: Partial<Record<PublishablePlatform, Record<string, MediaAttachment>>>,
  mediaEditsByPlatform: Partial<Record<PublishablePlatform, Record<string, MediaEditSpec>>>,
  selectedMediaIdsByPlatform: Partial<Record<PublishablePlatform, string[]>>,
  resolvedContentType: PlatformContentType | null,
): {
  mediaGallery: MediaAttachment[];
  mediaEdits: Record<string, MediaEditSpec>;
  originalsByMediaId: Record<string, MediaAttachment>;
  limitWarning: string | null;
} {
  const maxForPlatform =
    resolvedContentType === 'story' || resolvedContentType === 'reel' || resolvedContentType === 'shorts'
      ? 1
      : PLATFORM_MAX_MEDIA[platform];

  const derivedMap = derivedByPlatform[platform] ?? {};
  const editMap = mediaEditsByPlatform[platform] ?? {};

  const explicitIds = selectedMediaIdsByPlatform[platform];
  let chosenOriginals: MediaAttachment[];
  if (explicitIds && explicitIds.length > 0) {
    const idSet = new Set(explicitIds);
    const filtered = sharedMedia.filter((m) => idSet.has(m.id));
    chosenOriginals =
      filtered.length > 0 ? filtered.slice(0, maxForPlatform) : sharedMedia.slice(0, maxForPlatform);
  } else {
    chosenOriginals = sharedMedia.slice(0, maxForPlatform);
  }

  let limitWarning: string | null = null;
  if (platform === 'youtube') {
    const imgCount = sharedMedia.filter((m) => m.type === 'image').length;
    const vidCount = sharedMedia.filter((m) => m.type === 'video').length;
    if (imgCount > 0 && vidCount === 0) {
      limitWarning = 'YouTube only accepts video files; shared images will not be uploaded to YouTube.';
      chosenOriginals = [];
    } else if (sharedMedia.length > 1) {
      chosenOriginals = sharedMedia.filter((m) => m.type === 'video').slice(0, 1);
      limitWarning = 'YouTube accepts 1 video file per upload.';
    }
  } else if (sharedMedia.length > maxForPlatform && (!explicitIds || explicitIds.length === 0)) {
    limitWarning = `${PLATFORM_LABELS[platform]} ${
      resolvedContentType === 'story'
        ? 'Stories allow 1 item'
        : resolvedContentType === 'reel'
          ? 'Reels allow 1 video'
          : `supports up to ${maxForPlatform} item${maxForPlatform === 1 ? '' : 's'}`
    } — using the first ${maxForPlatform} from your shared collection. Choose an explicit subset if needed.`;
  }

  const originalsByMediaId: Record<string, MediaAttachment> = {};
  const resolvedEdits: Record<string, MediaEditSpec> = {};
  const gallery = chosenOriginals.map((orig) => {
    const derived = derivedMap[orig.id];
    const finalItem = derived ?? orig;
    originalsByMediaId[finalItem.id] = orig;
    originalsByMediaId[orig.id] = orig;
    const spec = editMap[orig.id] ?? editMap[finalItem.id] ?? finalItem.editSpec;
    if (spec) {
      resolvedEdits[finalItem.id] = spec;
      resolvedEdits[orig.id] = spec;
    }
    return finalItem;
  });

  return {
    mediaGallery: gallery,
    mediaEdits: resolvedEdits,
    originalsByMediaId,
    limitWarning,
  };
}

export const STUDIO_PLATFORMS: PublishablePlatform[] = [
  'instagram',
  'facebook',
  'youtube',
  'linkedin',
  'x',
  'pinterest',
  'whatsapp',
  'telegram',
];

export const PLATFORM_CONTENT_TYPE_OPTIONS: Record<
  PublishablePlatform,
  Array<{ id: PlatformContentType; label: string }>
> = {
  instagram: [
    { id: 'post', label: 'Feed Post' },
    { id: 'carousel', label: 'Carousel' },
    { id: 'reel', label: 'Reel' },
    { id: 'story', label: 'Story' },
  ],
  facebook: [
    { id: 'text', label: 'Text Post' },
    { id: 'photo', label: 'Photo Post' },
    { id: 'video', label: 'Video Post' },
    { id: 'reel', label: 'Reel' },
    { id: 'story', label: 'Story' },
  ],
  youtube: [
    { id: 'video', label: 'Video' },
    { id: 'shorts', label: 'Shorts' },
  ],
  linkedin: [
    { id: 'text', label: 'Text' },
    { id: 'image', label: 'Image' },
    { id: 'carousel', label: 'Carousel' },
    { id: 'video', label: 'Video' },
    { id: 'document', label: 'Document' },
  ],
  x: [
    { id: 'text', label: 'Text' },
    { id: 'image', label: 'Image' },
    { id: 'video', label: 'Video' },
  ],
  pinterest: [
    { id: 'image_pin', label: 'Image Pin' },
    { id: 'video_pin', label: 'Video Pin' },
  ],
  whatsapp: [
    { id: 'text', label: 'Text Message' },
    { id: 'image', label: 'Image' },
    { id: 'video', label: 'Video' },
    { id: 'document', label: 'Document' },
    { id: 'audio', label: 'Audio' },
    { id: 'template', label: 'Approved Template' },
  ],
  telegram: [
    { id: 'text', label: 'Text' },
    { id: 'image', label: 'Photo' },
    { id: 'album', label: 'Album' },
    { id: 'video', label: 'Video' },
    { id: 'document', label: 'Document' },
    { id: 'audio', label: 'Audio' },
  ],
};

export const YOUTUBE_DEFAULT_CATEGORIES: Array<{ id: string; title: string }> = [
  { id: '22', title: 'People & Blogs' },
  { id: '24', title: 'Entertainment' },
  { id: '28', title: 'Science & Technology' },
  { id: '27', title: 'Education' },
  { id: '26', title: 'Howto & Style' },
  { id: '10', title: 'Music' },
  { id: '20', title: 'Gaming' },
  { id: '1', title: 'Film & Animation' },
  { id: '25', title: 'News & Politics' },
  { id: '17', title: 'Sports' },
  { id: '19', title: 'Travel & Events' },
  { id: '23', title: 'Comedy' },
];

export function createDefaultPlatformDraft(platform: PublishablePlatform): PlatformVariantDraft {
  const defaultType: PlatformContentType =
    platform === 'instagram'
      ? 'post'
      : platform === 'facebook'
        ? 'text'
        : platform === 'youtube'
          ? 'video'
          : platform === 'linkedin' || platform === 'x' || platform === 'whatsapp' || platform === 'telegram'
            ? 'text'
            : 'image_pin';

  return {
    contentType: defaultType,
    caption: '',
    title: '',
    hashtags: [],
    tags: [],
    mediaGallery: [],
    mediaEdits: {},
    originalsByMediaId: {},
    coverMedia: null,
    thumbOffsetMs: null,
    altText: '',
    mediaAltTexts: {},
    firstComment: '',
    location: '',
    locationId: '',
    shareToFeed: true,
    collaborators: [],
    isAiGenerated: false,
    disableComments: false,
    linkUrl: '',
    categoryId: '22',
    defaultLanguage: 'en',
    recordingDate: '',
    playlistId: '',
    madeForKids: null,
    privacyStatus: 'private',
    embeddable: true,
    publicStatsViewable: true,
    license: 'youtube',
    visibility: 'PUBLIC',
    disableReshare: false,
    replySettings: 'everyone',
    boardId: '',
    boardSectionId: '',
    recipientPhone: '',
    templateName: '',
    templateLanguage: 'en_US',
    whatsappConsentConfirmed: false,
    whatsappWindowConfirmed: false,
    parseMode: platform === 'telegram' ? 'HTML' : null,
  };
}

export function createAllDefaultPlatformDrafts(): Record<PublishablePlatform, PlatformVariantDraft> {
  return {
    instagram: createDefaultPlatformDraft('instagram'),
    facebook: createDefaultPlatformDraft('facebook'),
    youtube: createDefaultPlatformDraft('youtube'),
    linkedin: createDefaultPlatformDraft('linkedin'),
    x: createDefaultPlatformDraft('x'),
    pinterest: createDefaultPlatformDraft('pinterest'),
    whatsapp: createDefaultPlatformDraft('whatsapp'),
    telegram: createDefaultPlatformDraft('telegram'),
  };
}

export function getPlatformCharLimit(
  platform: PublishablePlatform,
  selectedAccounts: SocialAccount[],
): number {
  if (platform === 'instagram') return 2200;
  if (platform === 'facebook') return 63206;
  if (platform === 'youtube') return 5000;
  if (platform === 'linkedin') return 3000;
  if (platform === 'pinterest') return 500;
  if (platform === 'whatsapp' || platform === 'telegram') return 4096;
  if (platform === 'x') {
    const customMax = selectedAccounts
      .map((a) => Number(a.accountCapabilities?.supported_settings?.caption_max_length ?? 280))
      .filter((n) => Number.isFinite(n) && n > 0);
    return customMax.length > 0 ? Math.min(...customMax) : 280;
  }
  return 2200;
}

export function isMediaCompatibleWithPlatform(
  platform: PublishablePlatform,
  item: MediaAttachment,
): boolean {
  if (platform === 'youtube') return item.type === 'video';
  if (item.type === 'document') {
    return platform === 'whatsapp' || platform === 'telegram' || platform === 'linkedin';
  }
  if (item.type === 'audio') {
    return platform === 'whatsapp' || platform === 'telegram';
  }
  if (platform === 'instagram') {
    if (item.type === 'image') {
      return ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(
        item.mimeType.toLowerCase(),
      );
    }
    return ['video/mp4', 'video/quicktime'].includes(item.mimeType.toLowerCase());
  }
  return true;
}

export function inferContentTypeFromMedia(
  platform: PublishablePlatform,
  currentType: PlatformContentType,
  media: MediaAttachment[],
): PlatformContentType {
  const hasVideo = media.some((m) => m.type === 'video');
  const hasDoc = media.some((m) => m.type === 'document');
  const hasAudio = media.some((m) => m.type === 'audio');
  const imgCount = media.filter((m) => m.type === 'image').length;

  if (platform === 'instagram') {
    if (currentType === 'reel' || currentType === 'story') return currentType;
    return media.length >= 2 ? 'carousel' : 'post';
  }
  if (platform === 'facebook') {
    if (currentType === 'reel' || currentType === 'story') return currentType;
    if (hasVideo) return 'video';
    if (imgCount > 0) return 'photo';
    return 'text';
  }
  if (platform === 'youtube') {
    return currentType === 'shorts' ? 'shorts' : 'video';
  }
  if (platform === 'linkedin') {
    if (hasDoc) return 'document';
    if (hasVideo) return 'video';
    if (imgCount >= 2) return 'carousel';
    if (imgCount === 1) return 'image';
    return 'text';
  }
  if (platform === 'whatsapp') {
    if (currentType === 'template') return 'template';
    if (hasDoc) return 'document';
    if (hasAudio) return 'audio';
    if (hasVideo) return 'video';
    if (imgCount > 0) return 'image';
    return 'text';
  }
  if (platform === 'telegram') {
    if (hasDoc) return 'document';
    if (hasAudio) return 'audio';
    if (media.length >= 2) return 'album';
    if (hasVideo) return 'video';
    if (imgCount === 1) return 'image';
    return 'text';
  }
  if (platform === 'x') {
    if (hasVideo) return 'video';
    if (imgCount > 0) return 'image';
    return 'text';
  }
  if (platform === 'pinterest') {
    return hasVideo ? 'video_pin' : 'image_pin';
  }
  return currentType;
}

export function validatePlatformDraft(
  platform: PublishablePlatform,
  draft: PlatformVariantDraft,
  selectedAccounts: SocialAccount[],
): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const media = draft.mediaGallery;
  const images = media.filter((m) => m.type === 'image');
  const videos = media.filter((m) => m.type === 'video');
  const caption = draft.caption.trim();
  const limit = getPlatformCharLimit(platform, selectedAccounts);

  if (platform === 'instagram') {
    if (media.length === 0) {
      errors.push('Instagram requires at least 1 image or video.');
    }
    for (const item of media) {
      if (item.width && item.width < 320) {
        errors.push(`${item.name} width (${item.width}px) is below Instagram's 320px minimum.`);
      }
      if (item.type === 'image' && item.sizeBytes > 8 * 1024 * 1024) {
        errors.push(`${item.name} exceeds Instagram's 8 MB image limit.`);
      }
    }
    if (draft.contentType === 'post') {
      if (media.length === 1 && media[0].type === 'video') {
        errors.push('Instagram Feed Posts do not allow standalone videos. Switch to Reel or Story.');
      }
      for (const item of images) {
        if (item.width && item.height) {
          const r = item.width / item.height;
          if (r < 0.78 || r > 1.93) {
            warnings.push(
              `"${item.name}" (${item.width}x${item.height}) is outside Instagram Feed's 4:5 to 1.91:1 range.`,
            );
          }
        }
      }
    } else if (draft.contentType === 'carousel') {
      if (media.length < 2 || media.length > 10) {
        errors.push('Instagram Carousel requires 2 to 10 media items.');
      }
      for (const vid of videos) {
        if (typeof vid.durationSeconds === 'number' && (vid.durationSeconds < 3 || vid.durationSeconds > 60)) {
          errors.push(`Carousel video "${vid.name}" must be 3s–60s (currently ${vid.durationSeconds.toFixed(1)}s).`);
        }
      }
    } else if (draft.contentType === 'reel') {
      if (media.length !== 1 || videos.length !== 1) {
        errors.push('Instagram Reels require exactly 1 MP4/MOV video.');
      } else if (
        typeof videos[0].durationSeconds === 'number' &&
        (videos[0].durationSeconds < 3 || videos[0].durationSeconds > 900)
      ) {
        errors.push('Instagram Reels must be between 3s and 15 minutes.');
      }
    } else if (draft.contentType === 'story') {
      if (media.length !== 1) {
        errors.push('Instagram Stories support exactly 1 image or 1 video.');
      }
      if (videos[0]?.durationSeconds && videos[0].durationSeconds > 60) {
        errors.push('Instagram Story videos cannot exceed 60 seconds.');
      }
      if (draft.collaborators.length > 0) {
        errors.push('Instagram Stories do not support collaborator invites.');
      }
    }
    if (draft.contentType !== 'story') {
      const merged = [caption, ...draft.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`))]
        .filter(Boolean)
        .join(' ')
        .trim();
      if (merged.length > limit) {
        errors.push(`Instagram caption exceeds ${limit} characters (${merged.length}/${limit}).`);
      }
      if (draft.collaborators.length > 3) {
        errors.push('Instagram allows at most 3 collaborators.');
      }
      if (draft.locationId.trim() && !/^\d+$/.test(draft.locationId.trim())) {
        errors.push('Instagram Location ID must be a numeric Facebook Place Page ID.');
      }
      if (draft.firstComment.trim() || draft.disableComments) {
        const blocked = selectedAccounts.find(
          (a) => a.instagramCapabilities && a.instagramCapabilities.can_manage_comments === false,
        );
        if (blocked) {
          errors.push(
            `@${blocked.username} lacks instagram_manage_comments permission for comment controls.`,
          );
        }
      }
    }
  } else if (platform === 'facebook') {
    if (images.length > 0 && videos.length > 0) {
      errors.push('Facebook Page posts cannot mix images and videos.');
    }
    if (draft.contentType === 'text' && !caption && !draft.linkUrl.trim() && media.length === 0) {
      errors.push('Facebook Text posts require post text or a link.');
    }
    if (draft.contentType === 'photo' && images.length === 0) {
      errors.push('Facebook Photo posts require at least 1 image.');
    }
    if (draft.contentType === 'video' && (videos.length !== 1 || images.length > 0)) {
      errors.push('Facebook Video posts require exactly 1 video.');
    }
    if (draft.contentType === 'reel') {
      if (videos.length !== 1 || images.length > 0) {
        errors.push('Facebook Reels require exactly 1 video.');
      } else if (
        typeof videos[0].durationSeconds === 'number' &&
        (videos[0].durationSeconds < 3 || videos[0].durationSeconds > 90)
      ) {
        errors.push('Facebook Reels must be between 3 and 90 seconds.');
      }
    }
    if (draft.contentType === 'story') {
      if (media.length !== 1) {
        errors.push('Facebook Stories require exactly 1 image or 1 video.');
      } else if (videos[0]?.durationSeconds && videos[0].durationSeconds > 60) {
        errors.push('Facebook Story videos cannot exceed 60 seconds.');
      }
    }
    if (
      draft.linkUrl.trim() &&
      !draft.linkUrl.trim().startsWith('http://') &&
      !draft.linkUrl.trim().startsWith('https://')
    ) {
      errors.push('Facebook link attachment must start with http:// or https://.');
    }
    if (caption.length > limit) {
      errors.push(`Facebook text exceeds ${limit.toLocaleString()} characters.`);
    }
  } else if (platform === 'youtube') {
    if (videos.length !== 1 || images.length > 0) {
      errors.push(
        images.length > 0
          ? 'YouTube only accepts video uploads — standalone images cannot be published.'
          : 'YouTube requires exactly 1 video file.',
      );
    }
    if (!draft.title.trim()) {
      errors.push('YouTube requires a video title.');
    } else if (draft.title.trim().length > 100) {
      errors.push(`YouTube title exceeds 100 characters (${draft.title.trim().length}/100).`);
    }
    if (caption.length > limit) {
      errors.push(`YouTube description exceeds ${limit} characters.`);
    }
    if (draft.tags.reduce((acc, t) => acc + t.length, 0) > 500) {
      errors.push('YouTube tags exceed 500 total characters.');
    }
    if (draft.madeForKids === null) {
      errors.push('Select Audience: specify whether this video is made for kids (Yes or No).');
    }
    if (draft.contentType === 'shorts' && videos[0]) {
      const v = videos[0];
      if (typeof v.durationSeconds === 'number' && v.durationSeconds > 180) {
        errors.push(`YouTube Shorts must be 180s or shorter (currently ${v.durationSeconds.toFixed(1)}s).`);
      }
      if (v.width && v.height && v.width / v.height > 1.02) {
        errors.push(`YouTube Shorts require vertical (9:16) or square (1:1) video (${v.width}x${v.height}).`);
      }
    }
  } else if (platform === 'linkedin') {
    if ((draft.contentType as string) === 'story') {
      errors.push('Story format is not supported by the official LinkedIn API.');
    }
    if (images.length > 0 && videos.length > 0) {
      errors.push('LinkedIn posts cannot mix images and videos.');
    }
    if (!caption && media.length === 0 && !draft.linkUrl.trim()) {
      errors.push('LinkedIn posts require text, link, or media.');
    }
    if (draft.contentType === 'image' && images.length !== 1) {
      errors.push('LinkedIn Image post requires 1 image (switch to Carousel for multiple).');
    }
    if (draft.contentType === 'carousel' && images.length < 2) {
      errors.push('LinkedIn Carousel requires 2 to 9 images.');
    }
    if (draft.contentType === 'video' && videos.length !== 1) {
      errors.push('LinkedIn Video post requires 1 video.');
    }
    if (draft.contentType === 'document') {
      const docs = media.filter((m) => m.type === 'document');
      if (docs.length !== 1) {
        errors.push('LinkedIn Document post requires 1 document (PDF, DOC/DOCX, or PPT/PPTX).');
      }
    }
    if (caption.length > limit) {
      errors.push(`LinkedIn post text exceeds ${limit} characters.`);
    }
    if (
      draft.linkUrl.trim() &&
      !draft.linkUrl.trim().startsWith('http://') &&
      !draft.linkUrl.trim().startsWith('https://')
    ) {
      errors.push('LinkedIn link URL must start with http:// or https://.');
    }
  } else if (platform === 'x') {
    if ((draft.contentType as string) === 'story') {
      errors.push('Story format is not supported by the official X API.');
    }
    if (images.length > 0 && videos.length > 0) {
      errors.push('X posts cannot mix images and videos.');
    }
    if (images.length > 4) {
      errors.push('X supports up to 4 images per post.');
    }
    if (!caption && media.length === 0) {
      errors.push('X posts require text or media.');
    }
    if (caption.length > limit) {
      errors.push(`X post exceeds ${limit} characters (${caption.length}/${limit}).`);
    }
    if (videos[0]?.durationSeconds && videos[0].durationSeconds > 140) {
      errors.push('X standard videos cannot exceed 140 seconds.');
    }
  } else if (platform === 'pinterest') {
    if ((draft.contentType as string) === 'story' || (draft.contentType as string) === 'text') {
      errors.push(`Pinterest Pins require image or video media; ${draft.contentType} format is unsupported.`);
    }
    if (media.length !== 1) {
      errors.push('Pinterest Pins require exactly 1 image or 1 video.');
    } else if (draft.contentType === 'video_pin' && videos.length !== 1) {
      errors.push('Pinterest Video Pins require a video file.');
    } else if (draft.contentType === 'image_pin' && images.length !== 1) {
      errors.push('Pinterest Image Pins require an image file.');
    }
    if (!draft.boardId.trim() && selectedAccounts.length > 0) {
      errors.push('Select a Pinterest Board for this Pin.');
    }
    if (draft.title.trim().length > 100) {
      errors.push('Pinterest Pin title cannot exceed 100 characters.');
    }
    if (caption.length > limit) {
      errors.push('Pinterest Pin description cannot exceed 500 characters.');
    }
    if (
      draft.linkUrl.trim() &&
      !draft.linkUrl.trim().startsWith('http://') &&
      !draft.linkUrl.trim().startsWith('https://')
    ) {
      errors.push('Pinterest destination URL must start with http:// or https://.');
    }
  } else if (platform === 'whatsapp') {
    const docs = media.filter((m) => m.type === 'document');
    const audios = media.filter((m) => m.type === 'audio');
    const phone = (draft.recipientPhone || '').trim();
    if (!phone) {
      errors.push('WhatsApp requires a recipient phone number in E.164 format (e.g. +919876543210).');
    } else if (!/^\+[1-9]\d{6,14}$/.test(phone)) {
      errors.push('WhatsApp recipient phone must use international E.164 format (+countrycode...).');
    }
    if (!draft.whatsappConsentConfirmed) {
      errors.push('Confirm recipient opt-in consent before sending a WhatsApp message.');
    }
    if (draft.contentType === 'template') {
      if (!draft.templateName.trim()) {
        errors.push('Approved Meta template name is required when sending a Template message.');
      }
    } else {
      if (!draft.whatsappWindowConfirmed) {
        warnings.push(
          'Outside a 24h customer service window, Meta blocks free-form messages — use an Approved Template if uncertain.',
        );
      }
      if (!caption && media.length === 0) {
        errors.push('WhatsApp free-form message requires text or media.');
      }
    }
    if (media.length > 1) {
      errors.push('WhatsApp supports 1 media attachment per message.');
    }
    if (draft.contentType === 'image' && images.length !== 1) {
      errors.push('WhatsApp Image message requires 1 image (max 5 MB).');
    }
    if (draft.contentType === 'video' && videos.length !== 1) {
      errors.push('WhatsApp Video message requires 1 video (max 16 MB).');
    }
    if (draft.contentType === 'document' && docs.length !== 1) {
      errors.push('WhatsApp Document message requires 1 document (max 100 MB).');
    }
    if (draft.contentType === 'audio' && audios.length !== 1) {
      errors.push('WhatsApp Audio message requires 1 audio file (max 16 MB).');
    }
    if (images[0]?.sizeBytes && images[0].sizeBytes > 5 * 1024 * 1024) {
      errors.push('WhatsApp images cannot exceed 5 MB.');
    }
    if (videos[0]?.sizeBytes && videos[0].sizeBytes > 16 * 1024 * 1024) {
      errors.push('WhatsApp videos cannot exceed 16 MB.');
    }
    if (caption.length > (media.length > 0 ? 1024 : limit)) {
      errors.push(
        `WhatsApp ${media.length > 0 ? 'media caption' : 'message text'} exceeds ${media.length > 0 ? 1024 : limit} characters.`,
      );
    }
  } else if (platform === 'telegram') {
    const docs = media.filter((m) => m.type === 'document');
    const audios = media.filter((m) => m.type === 'audio');
    if (draft.contentType === 'text' && !caption) {
      errors.push('Telegram text message cannot be empty.');
    }
    if (draft.contentType === 'image' && images.length !== 1) {
      errors.push('Telegram Photo post requires 1 image.');
    }
    if (draft.contentType === 'video' && videos.length !== 1) {
      errors.push('Telegram Video post requires 1 video.');
    }
    if (draft.contentType === 'document' && docs.length !== 1) {
      errors.push('Telegram Document post requires 1 document.');
    }
    if (draft.contentType === 'audio' && audios.length !== 1) {
      errors.push('Telegram Audio post requires 1 audio file.');
    }
    if (draft.contentType === 'album') {
      const visualCount = images.length + videos.length;
      if (visualCount < 2 || visualCount > 10 || docs.length > 0 || audios.length > 0) {
        errors.push('Telegram Album requires 2 to 10 photos/videos (cannot mix documents/audio).');
      }
    }
    for (const m of media) {
      if (m.sizeBytes > 50 * 1024 * 1024) {
        errors.push(`${m.name} exceeds Telegram Bot API 50 MB upload limit.`);
      }
    }
    const maxLen = media.length > 0 ? 1024 : limit;
    if (caption.length > maxLen) {
      errors.push(`Telegram ${media.length > 0 ? 'caption' : 'message'} exceeds ${maxLen} characters.`);
    }
  }

  return { errors, warnings };
}
