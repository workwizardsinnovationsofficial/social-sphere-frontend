import {
  BarChart2,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Globe,
  Heart,
  MapPin,
  MessageCircle,
  MessageSquareOff,
  MoreHorizontal,
  Pause,
  Play,
  Repeat2,
  Send,
  Share2,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  MediaAttachment,
  PlatformContent,
  PlatformContentType,
  PublishablePlatform,
} from '../../types';
import { PLATFORM_LABELS, PlatformIcon } from './PlatformIcon';

interface PlatformPostPreviewProps {
  platform: PublishablePlatform;
  authorName: string;
  authorHandle?: string;
  authorAvatarUrl?: string | null;
  mediaItems?: MediaAttachment[];
  location?: string;
  firstComment?: string;
  collaborators?: string[];
  isAiGenerated?: boolean;
  disableComments?: boolean;
  coverPreviewUrl?: string | null;
  caption: string;
  title?: string;
  hashtags?: string[];
  cta?: string;
  media?: MediaAttachment | null;
  postFormat?: 'post' | 'reel' | 'story';
  contentType?: PlatformContentType | string;
  linkUrl?: string;
  visibility?: string;
  replySettings?: string;
  recipientPhone?: string;
  templateName?: string;
  templateLanguage?: string;
  parseMode?: 'HTML' | 'MarkdownV2' | null;
  platformContent?: PlatformContent;
  typedText?: (text?: string) => string;
  editable?: boolean;
  onFocusEdit?: () => void;
  onChangeCaption?: (value: string) => void;
  onChangeTitle?: (value: string) => void;
  onChangeHashtags?: (value: string) => void;
  onChangeCta?: (value: string) => void;
}

export function PlatformPostPreview({
  platform,
  authorName,
  authorHandle,
  authorAvatarUrl,
  mediaItems,
  location,
  firstComment,
  collaborators = [],
  isAiGenerated = false,
  disableComments = false,
  coverPreviewUrl,
  caption,
  title,
  hashtags = [],
  cta: _cta,
  media,
  postFormat = 'post',
  contentType,
  linkUrl,
  visibility,
  replySettings,
  recipientPhone,
  templateName,
  templateLanguage,
  parseMode,
  platformContent,
  typedText = (t = '') => t,
  editable = false,
  onFocusEdit,
  onChangeCaption,
  onChangeTitle,
}: PlatformPostPreviewProps) {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const verticalVideoRef = useRef<HTMLVideoElement | null>(null);

  const allMedia =
    mediaItems && mediaItems.length > 0 ? mediaItems : media ? [media] : [];
  const safeIndex = Math.min(carouselIndex, Math.max(0, allMedia.length - 1));
  const activeMedia = allMedia[safeIndex] ?? media ?? null;

  useEffect(() => {
    setIsPlaying(false);
    if (verticalVideoRef.current) {
      verticalVideoRef.current.pause();
    }
  }, [postFormat, activeMedia?.id]);

  const resolvedContentType = String(contentType || postFormat || 'post').toLowerCase();

  // Compute exact output aspect ratio from active media dimensions without stretching
  const rawMediaAspect = (() => {
    const w = activeMedia?.width;
    const h = activeMedia?.height;
    if (w && h && w > 0 && h > 0) {
      return Math.max(0.45, Math.min(2.2, w / h));
    }
    return null;
  })();

  const feedMediaAspect = rawMediaAspect
    ? Math.max(0.75, Math.min(1.91, rawMediaAspect))
    : 1;

  const initials =
    authorName
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'SS';

  const handle =
    authorHandle || `@${authorName.toLowerCase().replace(/[^a-z0-9]/g, '') || platform}`;

  const renderAvatar = (sizeClass: string, badgeClass: string) =>
    authorAvatarUrl && failedAvatarUrl !== authorAvatarUrl ? (
      <img
        src={authorAvatarUrl}
        alt={authorName}
        referrerPolicy="no-referrer"
        onError={() => setFailedAvatarUrl(authorAvatarUrl)}
        className={`${sizeClass} shrink-0 rounded-full object-cover border border-[var(--border-subtle)]`}
      />
    ) : (
      <span className={`inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-full font-bold ${badgeClass}`}>
        {initials}
      </span>
    );

  const toggleVerticalVideoPlay = () => {
    const vid = verticalVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play().catch(() => undefined);
      setIsPlaying(true);
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const resolvedCaption = (() => {
    if (!platformContent) return typedText(caption);
    if (platformContent.platform === 'instagram') return typedText(platformContent.caption);
    if (platformContent.platform === 'facebook') {
      return typedText(
        [platformContent.caption, platformContent.communityText].filter(Boolean).join('\n\n'),
      );
    }
    if (platformContent.platform === 'linkedin') {
      return typedText(platformContent.professionalDescription);
    }
    if (platformContent.platform === 'x') return typedText(platformContent.concisePost);
    if (platformContent.platform === 'youtube') return typedText(platformContent.description);
    return typedText(platformContent.pinDescription);
  })();

  const resolvedTitle = (() => {
    if (platformContent?.platform === 'youtube') return typedText(platformContent.title);
    if (platformContent?.platform === 'pinterest') return typedText(platformContent.pinTitle);
    return typedText(title);
  })();

  const resolvedHashtags =
    platformContent?.platform === 'instagram' ? (platformContent.hashtags ?? hashtags) : hashtags;

  const renderMedia = (fallbackAspect = 16 / 9) => {
    if (allMedia.length === 0) return null;
    if (allMedia.length > 1 && allMedia.every((m) => m.type === 'image')) {
      return (
        <div
          className={`grid gap-1 overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] ${
            allMedia.length >= 2 ? 'grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {allMedia.slice(0, 4).map((item, idx) => {
            const itemRatio =
              item.width && item.height ? Math.max(0.6, Math.min(1.91, item.width / item.height)) : 1;
            return (
              <div
                key={item.id}
                style={{ aspectRatio: String(itemRatio) }}
                className="relative max-h-[220px] overflow-hidden bg-black/5"
              >
                <img
                  src={item.previewUrl}
                  alt={item.name}
                  className="h-full w-full object-contain"
                />
                {idx === 3 && allMedia.length > 4 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-bold text-white">
                    +{allMedia.length - 4}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    const item = activeMedia ?? allMedia[0];
    if (!item) return null;
    if (item.type === 'document') {
      return (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2.5 text-xs">
          <div className="min-w-0">
            <p className="truncate font-semibold text-[var(--fg-ink)]">{item.name}</p>
            <p className="text-[10px] text-[var(--fg-muted)]">
              Document ({item.mimeType || 'PDF/Office'})
            </p>
          </div>
          <span className="rounded bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--fg-muted)]">
            DOC
          </span>
        </div>
      );
    }
    if (item.type === 'audio') {
      return (
        <div className="space-y-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs">
          <p className="truncate text-[11px] font-semibold text-[var(--fg-ink)]">{item.name}</p>
          <audio src={item.previewUrl} controls className="w-full" />
        </div>
      );
    }
    const containerAspect = rawMediaAspect ?? fallbackAspect;
    if (item.type === 'video') {
      return (
        <div
          style={{ aspectRatio: String(containerAspect) }}
          className="relative max-h-[340px] w-full overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[#1B1B1B]"
        >
          <video
            src={item.previewUrl}
            poster={coverPreviewUrl || item.thumbnailUrl || undefined}
            controls
            playsInline
            className="h-full w-full object-contain"
          />
        </div>
      );
    }
    return (
      <div
        style={{ aspectRatio: String(containerAspect) }}
        className="relative max-h-[340px] w-full overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-black/5"
      >
        <img
          src={item.previewUrl}
          alt={item.name}
          className="h-full w-full object-contain"
        />
      </div>
    );
  };

  const renderInlineCaption = (rows = 3, placeholder = 'Write caption...') => {
    if (editable && onChangeCaption) {
      return (
        <textarea
          rows={rows}
          value={resolvedCaption}
          placeholder={placeholder}
          onFocus={onFocusEdit}
          onChange={(e) => onChangeCaption(e.target.value)}
          className="w-full resize-none rounded-lg border border-transparent bg-transparent p-1 text-xs leading-relaxed text-[var(--fg-ink)] placeholder:text-[var(--fg-muted)] transition hover:border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:bg-[var(--surface-muted)] focus:outline-none"
        />
      );
    }
    return (
      <p className="whitespace-pre-line leading-relaxed">
        {resolvedCaption || placeholder}
      </p>
    );
  };

  const renderInlineTitle = (placeholder = 'Title') => {
    if (editable && onChangeTitle) {
      return (
        <input
          type="text"
          value={resolvedTitle}
          placeholder={placeholder}
          onFocus={onFocusEdit}
          onChange={(e) => onChangeTitle(e.target.value)}
          className="w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-xs font-bold text-[var(--fg-ink)] transition hover:border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:bg-[var(--surface-muted)]/50 focus:outline-none"
        />
      );
    }
    return <p className="font-bold">{resolvedTitle || placeholder}</p>;
  };

  const isReel =
    (platform === 'instagram' || platform === 'facebook') && resolvedContentType === 'reel';
  const isStory =
    (platform === 'instagram' || platform === 'facebook') && resolvedContentType === 'story';

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-[var(--border-strong)]/40 bg-[var(--bg-canvas)] text-[var(--fg-ink)] shadow-sm">
      {/* Preview Card Header */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2">
        <div className="flex items-center gap-2">
          <PlatformIcon platform={platform} size={14} />
          <span className="text-xs font-semibold text-[var(--fg-ink)]">
            {platform === 'x' ? 'Twitter / X' : PLATFORM_LABELS[platform]} Preview
            {resolvedContentType ? ` • ${resolvedContentType.replace('_', ' ').toUpperCase()}` : ''}
          </span>
        </div>
      </div>

      {/* Platform-native body */}
      <div className="space-y-2.5 p-3 text-xs text-[var(--fg-ink)]">
        {isStory ? (
          /* Instagram Story vertical 9:16 preview */
          <div className="relative mx-auto flex aspect-[9/16] w-full max-w-[260px] flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-b from-[#2E2E32] via-[#3A3A3F] to-[#1F1F23] p-3 text-white shadow-sm">
            {activeMedia?.type === 'video' ? (
              <video
                ref={verticalVideoRef}
                src={activeMedia.previewUrl}
                muted={isMuted}
                playsInline
                loop
                onClick={toggleVerticalVideoPlay}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                className="absolute inset-0 h-full w-full cursor-pointer bg-black object-contain"
              />
            ) : activeMedia ? (
              <img
                src={activeMedia.previewUrl}
                alt={activeMedia.name}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center opacity-70">
                <PlatformIcon platform="instagram" variant="glyph" size={28} className="text-white" />
                <span className="text-[11px] text-white/80">
                  Add 1 image or video to preview Story
                </span>
              </div>
            )}

            {/* Top Story progress bars & header */}
            <div className="relative z-20 space-y-2 bg-gradient-to-b from-black/70 via-black/30 to-transparent -m-3 p-3 pb-5 pointer-events-none">
              <div className="flex gap-1">
                {(allMedia.length > 0 ? allMedia.slice(0, 1) : [null]).map((_, i) => (
                  <span
                    key={i}
                    className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/35"
                  >
                    <span className="block h-full w-full bg-white" />
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  {renderAvatar('h-6 w-6 text-[9px]', 'bg-[#A5B4FC] text-[#1E1B4B]')}
                  <span className="truncate text-[11px] font-semibold !text-white drop-shadow">
                    {handle.replace(/^@/, '')}
                  </span>
                  <span className="shrink-0 text-[10px] !text-white/75">Story</span>
                  {isAiGenerated && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-black/55 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                      <Sparkles size={8} /> AI info
                    </span>
                  )}
                </div>
                <div className="pointer-events-auto flex items-center gap-1">
                  {activeMedia?.type === 'video' && (
                    <>
                      <button
                        type="button"
                        onClick={toggleVerticalVideoPlay}
                        aria-label={isPlaying ? 'Pause Story video' : 'Play Story video'}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/80"
                      >
                        {isPlaying ? <Pause size={11} /> : <Play size={11} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsMuted((m) => !m)}
                        aria-label={isMuted ? 'Unmute Story video' : 'Mute Story video'}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/80"
                      >
                        {isMuted ? <VolumeX size={11} /> : <Volume2 size={11} />}
                      </button>
                    </>
                  )}
                  <X size={14} className="text-white/80" aria-hidden="true" />
                </div>
              </div>
              {allMedia.length > 1 && (
                <p className="rounded bg-amber-500/85 px-2 py-0.5 text-[10px] font-semibold text-black">
                  Stories publish 1 media item only
                </p>
              )}
            </div>

            {/* Bottom Story reply bar */}
            <div className="pointer-events-none relative z-10 -m-3 mt-auto flex items-center gap-2 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-3 pt-6">
              <div className="flex-1 rounded-full border border-white/40 px-3 py-1.5 text-[10px] !text-white/80">
                Send message...
              </div>
              <Heart size={16} className="shrink-0 text-white" />
              <Send size={16} className="shrink-0 text-white" />
            </div>
          </div>
        ) : isReel ? (
          /* Instagram Reel vertical 9:16 preview */
          <div className="space-y-2">
            <div className="relative mx-auto flex aspect-[9/16] w-full max-w-[260px] flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-b from-[#4B4B4F] via-[#5A5A5E] to-[#3A3A3D] p-3 text-white shadow-sm">
              {allMedia.length === 1 && activeMedia?.type === 'video' ? (
                <video
                  ref={verticalVideoRef}
                  src={activeMedia.previewUrl}
                  poster={coverPreviewUrl || activeMedia.thumbnailUrl || undefined}
                  muted={isMuted}
                  playsInline
                  loop
                  onClick={toggleVerticalVideoPlay}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  className="absolute inset-0 h-full w-full cursor-pointer bg-black object-contain"
                />
              ) : activeMedia ? (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <img
                    src={activeMedia.previewUrl}
                    alt={activeMedia.name}
                    className="h-full w-full object-contain opacity-50"
                  />
                  <span className="absolute mx-3 rounded-lg bg-amber-500/90 px-2.5 py-1 text-center text-[10px] font-semibold text-black">
                    {allMedia.length > 1
                      ? 'Instagram Reels publish 1 video file only'
                      : 'Reels require 1 video file (MP4/MOV)'}
                  </span>
                </div>
              ) : (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center opacity-70">
                  <PlatformIcon platform="instagram" variant="glyph" size={28} className="text-white" />
                  <span className="text-[11px] text-white/80">Upload a vertical video for Reel</span>
                </div>
              )}

              {/* Unobstructed top Reels header + playback controls */}
              <div className="pointer-events-none relative z-20 -m-3 flex items-center justify-between bg-gradient-to-b from-black/65 to-transparent p-3 pb-4">
                <span className="text-[11px] font-bold tracking-wide !text-white drop-shadow">
                  Reels
                </span>
                {activeMedia?.type === 'video' && (
                  <div className="pointer-events-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={toggleVerticalVideoPlay}
                      aria-label={isPlaying ? 'Pause Reel video' : 'Play Reel video'}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/80"
                    >
                      {isPlaying ? <Pause size={11} /> : <Play size={11} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      aria-label={isMuted ? 'Unmute Reel video' : 'Mute Reel video'}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/80"
                    >
                      {isMuted ? <VolumeX size={11} /> : <Volume2 size={11} />}
                    </button>
                  </div>
                )}
              </div>

              {/* Bottom caption + right action column (non-blocking) */}
              <div className="pointer-events-none relative z-10 -m-3 mt-auto flex items-end justify-between gap-2 rounded-b-xl bg-gradient-to-t from-black/85 via-black/50 to-transparent p-2.5 pt-6">
                <div className="min-w-0 flex-1 space-y-1 drop-shadow">
                  <div className="flex items-center gap-1.5">
                    {renderAvatar('h-6 w-6 text-[9px]', 'bg-[#A5B4FC] text-[#1E1B4B]')}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="block truncate text-[11px] font-semibold !text-white">
                          {handle.replace(/^@/, '')}
                          {collaborators.length > 0 && (
                            <span className="font-normal text-white/80">
                              {' '}and {collaborators.slice(0, 2).map((c) => `@${c}`).join(', ')}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {location && (
                          <span className="inline-flex items-center gap-0.5 truncate text-[9px] !text-white/80">
                            <MapPin size={9} /> {location}
                          </span>
                        )}
                        {isAiGenerated && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-black/55 px-1.5 py-0.5 text-[9px] font-semibold !text-white">
                            <Sparkles size={8} /> AI info
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {editable && onChangeCaption ? (
                    <textarea
                      rows={2}
                      value={resolvedCaption}
                      onFocus={onFocusEdit}
                      onChange={(e) => onChangeCaption(e.target.value)}
                      placeholder="Reel caption..."
                      className="pointer-events-auto w-full resize-none rounded border border-white/20 bg-black/55 p-1.5 text-[11px] leading-snug !text-white placeholder:!text-white/75 focus:border-white/50 focus:bg-black/75 focus:outline-none"
                    />
                  ) : (
                    <p className="line-clamp-2 text-[11px] !text-white">
                      {resolvedCaption || 'Reel caption...'}
                    </p>
                  )}
                  {resolvedHashtags.length > 0 && (
                    <p className="line-clamp-1 text-[10px] font-medium !text-white/85">
                      {resolvedHashtags
                        .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
                        .join(' ')}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-col items-center gap-3 text-white drop-shadow">
                  <Heart size={16} />
                  <MessageCircle size={16} />
                  <Send size={16} />
                  <Bookmark size={16} />
                  <MoreHorizontal size={15} />
                  {renderAvatar('h-6 w-6 text-[9px]', 'bg-[#A5B4FC] text-[#1E1B4B]')}
                </div>
              </div>
            </div>
            {firstComment && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-1.5 text-[11px]">
                <span className="font-semibold">{handle.replace(/^@/, '')}</span>{' '}
                <span className="text-[var(--fg-muted)]">{firstComment}</span>
              </div>
            )}
          </div>
        ) : platform === 'instagram' ? (
          <>
            <div className="flex items-center justify-between">
              <div className="flex min-w-0 items-center gap-2">
                {renderAvatar('h-7 w-7 text-[10px]', 'bg-[var(--accent)] text-[#1B1B1B]')}
                <div className="min-w-0">
                  <span className="block truncate font-semibold">
                    {handle.replace(/^@/, '')}
                    {collaborators.length > 0 && (
                      <span className="font-normal text-[var(--fg-muted)]">
                        {' '}and {collaborators.map((c) => `@${c}`).join(', ')}
                      </span>
                    )}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {location && (
                      <span className="inline-flex items-center gap-0.5 truncate text-[10px] text-[var(--fg-muted)]">
                        <MapPin size={9} /> {location}
                      </span>
                    )}
                    {isAiGenerated && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--fg-muted)]">
                        <Sparkles size={8} /> AI info
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <MoreHorizontal size={14} className="text-[var(--fg-muted)]" />
            </div>

            {activeMedia ? (
              <div className="space-y-1.5">
                <div
                  style={{ aspectRatio: String(feedMediaAspect) }}
                  className="relative max-h-[340px] w-full overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-black/90"
                >
                  {activeMedia.type === 'video' ? (
                    <video
                      src={activeMedia.previewUrl}
                      poster={activeMedia.thumbnailUrl || undefined}
                      controls
                      playsInline
                      className="h-full w-full bg-black object-contain"
                    />
                  ) : (
                    <img
                      src={activeMedia.previewUrl}
                      alt={activeMedia.name}
                      className="h-full w-full object-contain"
                    />
                  )}
                  {allMedia.length > 1 && (
                    <>
                      <span className="absolute top-2 right-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white">
                        {safeIndex + 1}/{allMedia.length}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCarouselIndex((idx) => (idx <= 0 ? allMedia.length - 1 : idx - 1))
                        }
                        aria-label="Previous carousel item"
                        className="absolute top-1/2 left-1.5 -translate-y-1/2 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCarouselIndex((idx) => (idx >= allMedia.length - 1 ? 0 : idx + 1))
                        }
                        aria-label="Next carousel item"
                        className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </>
                  )}
                </div>
                {allMedia.length > 1 && (
                  <div className="flex items-center justify-center gap-1">
                    {allMedia.map((m, idx) => (
                      <button
                        key={m.id}
                        type="button"
                        aria-label={`View slide ${idx + 1}`}
                        onClick={() => setCarouselIndex(idx)}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === safeIndex ? 'w-3 bg-[var(--accent)]' : 'w-1.5 bg-[var(--border-strong)]'
                        }`}
                      />
                    ))}
                  </div>
                )}
                {allMedia.length === 1 && allMedia[0].type === 'video' && (
                  <p className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] font-medium text-amber-600 dark:text-amber-300">
                    Instagram Graph v22.0 requires standalone videos to be published as a Reel or Story.
                  </p>
                )}
              </div>
            ) : (
              <div className="flex h-36 w-full items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] text-[11px] text-[var(--fg-muted)]">
                Add photo or video to preview Instagram post
              </div>
            )}

            <div className="flex items-center justify-between text-[var(--fg-muted)]">
              <div className="flex items-center gap-3">
                <Heart size={15} />
                <MessageCircle size={15} />
                <Send size={15} />
              </div>
              <Bookmark size={15} />
            </div>

            <div className="space-y-1">
              {renderInlineCaption(3, 'Add a caption...')}
              {resolvedHashtags.length > 0 && (
                <p className="whitespace-pre-wrap break-words text-[11px] font-medium text-[var(--accent)]">
                  {typedText(
                    resolvedHashtags
                      .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
                      .join(' '),
                  )}
                </p>
              )}
              {collaborators.length > 0 && (
                <p className="inline-flex items-center gap-1 text-[10px] text-[var(--fg-muted)]">
                  <UserPlus size={10} /> Co-author invites queued for {collaborators.map((c) => `@${c}`).join(', ')}
                </p>
              )}
              {disableComments && (
                <p className="inline-flex items-center gap-1 text-[10px] text-[var(--fg-muted)]">
                  <MessageSquareOff size={10} /> Comments turned off after publish
                </p>
              )}
              {!disableComments && firstComment && (
                <div className="mt-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2 py-1 text-[11px]">
                  <span className="font-semibold">{handle.replace(/^@/, '')}</span>{' '}
                  <span className="text-[var(--fg-muted)]">{firstComment}</span>
                </div>
              )}
            </div>
          </>
        ) : platform === 'youtube' ? (
          resolvedContentType === 'shorts' ? (
            <div className="relative mx-auto flex aspect-[9/16] w-full max-w-[260px] flex-col justify-between overflow-hidden rounded-xl bg-[#18181B] p-3 text-white">
              {activeMedia?.type === 'video' ? (
                <video
                  src={activeMedia.previewUrl}
                  poster={coverPreviewUrl || activeMedia.thumbnailUrl || undefined}
                  controls
                  playsInline
                  className="absolute inset-0 h-full w-full bg-black object-contain"
                />
              ) : (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
                  <span className="inline-flex h-10 w-14 items-center justify-center rounded-xl bg-red-600 text-white shadow">
                    <Play size={20} fill="currentColor" />
                  </span>
                  <span className="text-[11px] text-white/80">
                    Upload a vertical/square video for YouTube Shorts
                  </span>
                </div>
              )}

              <div className="relative z-10 -m-3 mt-auto flex items-end justify-between gap-2 rounded-b-xl bg-gradient-to-t from-black/85 via-black/50 to-transparent p-2.5">
                <div className="min-w-0 flex-1 space-y-1.5 drop-shadow">
                  <div className="flex items-center gap-1.5">
                    {renderAvatar('h-6 w-6 text-[9px]', 'bg-[#A5B4FC] text-[#1E1B4B]')}
                    <span className="truncate text-[11px] font-semibold !text-white">{handle}</span>
                    <span className="rounded-full bg-[#1B1B1B]/90 px-2 py-0.5 text-[10px] font-semibold !text-white">
                      Shorts
                    </span>
                  </div>
                  <p className="line-clamp-2 text-[11px] font-semibold !text-white">
                    {resolvedTitle || resolvedCaption || 'YouTube Short title'}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-center gap-2.5 text-[9px] font-medium text-white drop-shadow">
                  <span className="flex flex-col items-center gap-0.5"><ThumbsUp size={15} /> Like</span>
                  <span className="flex flex-col items-center gap-0.5"><ThumbsDown size={15} /> Dislike</span>
                  <span className="flex flex-col items-center gap-0.5"><MessageCircle size={15} /> Comment</span>
                  <span className="flex flex-col items-center gap-0.5"><Share2 size={15} /> Share</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#141414]">
                {activeMedia?.type === 'video' ? (
                  <video
                    src={activeMedia.previewUrl}
                    poster={coverPreviewUrl || activeMedia.thumbnailUrl || undefined}
                    controls
                    playsInline
                    className="h-full w-full object-contain"
                  />
                ) : coverPreviewUrl ? (
                  <img
                    src={coverPreviewUrl}
                    alt={resolvedTitle || 'Video thumbnail'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-white/75">
                    <span className="inline-flex h-10 w-14 items-center justify-center rounded-xl bg-red-600 text-white shadow">
                      <Play size={20} fill="currentColor" />
                    </span>
                    <span className="text-[11px]">
                      Upload a video to preview the 16:9 YouTube player
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                {renderInlineTitle('YouTube Video Title')}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    {renderAvatar('h-7 w-7 text-[10px]', 'bg-red-600 text-white')}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--fg-ink)]">{authorName}</p>
                      <p className="truncate text-[10px] text-[var(--fg-muted)]">{handle}</p>
                    </div>
                  </div>
                  {visibility && (
                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--fg-muted)]">
                      {visibility}
                    </span>
                  )}
                </div>
                <div className="rounded-lg bg-[var(--surface-muted)] p-2 text-[11px] text-[var(--fg-muted)]">
                  {renderInlineCaption(3, 'YouTube video description...')}
                </div>
              </div>
            </div>
          )
        ) : platform === 'pinterest' ? (
          <div className="mx-auto max-w-[280px] space-y-2">
            <div className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]">
              {allMedia.length > 0 ? (
                renderMedia(2 / 3)
              ) : (
                <div className="flex aspect-[2/3] w-full items-center justify-center px-3 text-center text-[11px] text-[var(--fg-muted)]">
                  Add Pin image (recommended 2:3) or video
                </div>
              )}
              <span className="pointer-events-none absolute top-2 right-2 rounded-full bg-[#E60023] px-2.5 py-1 text-[10px] font-bold text-white">
                Save
              </span>
            </div>
            {renderInlineTitle('Pinterest Pin Title')}
            {renderInlineCaption(3, 'Pin description...')}
            {linkUrl && (
              <p className="truncate text-[10px] font-medium text-[var(--fg-muted)]">
                ↗ {linkUrl}
              </p>
            )}
            <div className="flex items-center gap-2 pt-1">
              {renderAvatar('h-6 w-6 text-[9px]', 'bg-[#E60023] text-white')}
              <span className="truncate text-[11px] font-semibold">{authorName}</span>
            </div>
          </div>
        ) : platform === 'x' ? (
          <div className="flex items-start gap-2.5">
            {renderAvatar('h-8 w-8 text-[10px]', 'bg-[#A5B4FC] text-[#1E1B4B]')}
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-1.5 truncate">
                <span className="font-semibold text-[var(--fg-ink)]">{authorName}</span>
                <span className="truncate text-[11px] text-[var(--fg-muted)]">{handle}</span>
              </div>

              <div className="space-y-1.5">
                {renderInlineCaption(3, 'Your X post text will appear here...')}
                {renderMedia(16 / 9)}
              </div>

              {replySettings && replySettings !== 'everyone' && (
                <p className="text-[10px] font-medium text-[#1D9BF0]">
                  Replies restricted: {replySettings}
                </p>
              )}

              <div className="flex items-center justify-between pt-1.5 text-[var(--fg-muted)]">
                <MessageCircle size={13} />
                <Repeat2 size={13} />
                <Heart size={13} />
                <BarChart2 size={13} />
                <Bookmark size={13} />
                <Share2 size={13} />
              </div>
            </div>
          </div>
        ) : platform === 'facebook' ? (
          /* Facebook Page Feed / Photo / Video Preview */
          <>
            <div className="flex items-center justify-between">
              <div className="flex min-w-0 items-center gap-2.5">
                {renderAvatar('h-8 w-8 text-[11px]', 'bg-[#1877F2] text-white')}
                <div className="min-w-0">
                  <p className="truncate font-semibold">{authorName}</p>
                  <p className="flex flex-wrap items-center gap-1 text-[10px] text-[var(--fg-muted)]">
                    <span>Just now</span>
                    <span>•</span>
                    <Globe size={10} />
                    {location && (
                      <>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin size={9} /> {location}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>
              <MoreHorizontal size={14} className="text-[var(--fg-muted)]" />
            </div>

            <div className="space-y-1.5">
              {resolvedTitle && <p className="text-xs font-bold text-[var(--fg-ink)]">{resolvedTitle}</p>}
              {renderInlineCaption(4, 'Your Facebook Page post text will appear here...')}
            </div>

            {renderMedia(1.25)}

            {linkUrl && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-2 text-[11px]">
                <p className="truncate font-semibold text-[var(--fg-ink)]">{linkUrl}</p>
              </div>
            )}

            <div className="flex items-center justify-around border-t border-[var(--border-subtle)] pt-2 text-[11px] font-medium text-[var(--fg-muted)]">
              <span className="inline-flex items-center gap-1"><ThumbsUp size={13} /> Like</span>
              <span className="inline-flex items-center gap-1"><MessageCircle size={13} /> Comment</span>
              <span className="inline-flex items-center gap-1"><Share2 size={13} /> Share</span>
            </div>
          </>
        ) : platform === 'whatsapp' ? (
          /* WhatsApp Business Cloud API Message Preview */
          <>
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
              <div className="flex min-w-0 items-center gap-2.5">
                {renderAvatar('h-8 w-8 text-[11px]', 'bg-[#25D366] text-white')}
                <div className="min-w-0">
                  <p className="truncate font-semibold">{authorName}</p>
                  <p className="truncate text-[10px] text-[var(--fg-muted)]">
                    To: {recipientPhone?.trim() || 'Recipient phone required'}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#25D366]/15 px-2 py-0.5 text-[10px] font-bold text-[#15803D] dark:text-[#4ADE80]">
                WhatsApp Business
              </span>
            </div>

            {resolvedContentType === 'template' && (
              <div className="rounded-lg border border-[#25D366]/35 bg-[#25D366]/10 px-2.5 py-1.5 text-[11px]">
                <span className="font-semibold">Approved Template:</span>{' '}
                <code className="font-mono">{templateName || 'unset'}</code> ({templateLanguage || 'en_US'})
              </div>
            )}

            <div className="ml-auto max-w-[92%] space-y-2 rounded-2xl rounded-tr-sm border border-[#25D366]/30 bg-[#DCF8C6]/65 p-2.5 text-[var(--fg-ink)] dark:bg-[#054640]/55">
              {renderMedia(1.25)}
              {renderInlineCaption(
                4,
                resolvedContentType === 'template'
                  ? 'Optional template variable preview / summary...'
                  : 'Your WhatsApp message will appear here...',
              )}
              <div className="flex items-center justify-end gap-1 text-[10px] text-[var(--fg-muted)]">
                <span>Cloud API Send · Status updates via webhook</span>
              </div>
            </div>
          </>
        ) : platform === 'telegram' ? (
          /* Telegram Channel / Group / Bot Chat Preview */
          <>
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
              <div className="flex min-w-0 items-center gap-2.5">
                {renderAvatar('h-8 w-8 text-[11px]', 'bg-[#229ED9] text-white')}
                <div className="min-w-0">
                  <p className="truncate font-semibold">{authorName}</p>
                  <p className="truncate text-[10px] text-[var(--fg-muted)]">
                    {authorHandle ? `${authorHandle} · ` : ''}Telegram {parseMode ? `(${parseMode})` : 'Plain'}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#229ED9]/15 px-2 py-0.5 text-[10px] font-bold text-[#0369A1] dark:text-[#38BDF8]">
                Bot API
              </span>
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2.5">
              {renderMedia(1.25)}
              {renderInlineCaption(4, 'Your Telegram channel or group post will appear here...')}
              <div className="flex items-center justify-between text-[10px] text-[var(--fg-muted)]">
                <span>No synthetic views or reach shown</span>
                <span>{allMedia.length > 1 ? `Album (${allMedia.length})` : resolvedContentType || 'message'}</span>
              </div>
            </div>
          </>
        ) : (
          /* LinkedIn Professional Post Preview */
          <>
            <div className="flex items-center justify-between">
              <div className="flex min-w-0 items-center gap-2.5">
                {renderAvatar('h-8 w-8 text-[11px]', 'bg-[#0A66C2] text-white')}
                <div className="min-w-0">
                  <p className="truncate font-semibold">{authorName}</p>
                  <p className="flex items-center gap-1 text-[10px] text-[var(--fg-muted)]">
                    {visibility === 'CONNECTIONS' ? 'Connections' : 'Anyone'} • <Globe size={10} />
                  </p>
                </div>
              </div>
              <MoreHorizontal size={14} className="text-[var(--fg-muted)]" />
            </div>

            <div className="space-y-1">
              {renderInlineCaption(4, 'Your LinkedIn post text will appear here...')}
            </div>

            {renderMedia(1.25)}

            {linkUrl && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-2 text-[11px]">
                {resolvedTitle && (
                  <p className="truncate font-semibold text-[var(--fg-ink)]">{resolvedTitle}</p>
                )}
                <p className="truncate text-[10px] text-[var(--fg-muted)]">{linkUrl}</p>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[11px] font-medium text-[var(--fg-muted)]">
              <span className="inline-flex items-center gap-1"><ThumbsUp size={13} /> Like</span>
              <span className="inline-flex items-center gap-1"><MessageCircle size={13} /> Comment</span>
              <span className="inline-flex items-center gap-1"><Repeat2 size={13} /> Repost</span>
              <span className="inline-flex items-center gap-1"><Send size={13} /> Send</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
