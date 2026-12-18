import {
  AlertTriangle,
  ChevronDown,
  Eye,
  Film,
  Globe,
  ImagePlus,
  ListVideo,
  Lock,
  ShieldAlert,
  Tag,
  X,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import {
  youtubeConnectionService,
  type YouTubeCategory,
  type YouTubePlaylist,
} from '../../services/connections/youtube';
import { mediaService } from '../../services/mediaService';
import { getApiErrorMessage } from '../../services/apiClient';
import { useToastStore } from '../../store/toastStore';
import type { MediaAttachment, PlatformVariantDraft, SocialAccount } from '../../types';
import { PLATFORM_BRAND_COLORS, PlatformIcon } from '../ui/PlatformIcon';
import { SharedMediaGallery } from './SharedMediaGallery';
import {
  getPlatformCharLimit,
  PLATFORM_CONTENT_TYPE_OPTIONS,
  YOUTUBE_DEFAULT_CATEGORIES,
} from './composerUtils';

interface YouTubeComposerProps {
  draft: PlatformVariantDraft;
  selectedAccounts: SocialAccount[];
  sharedOriginals: MediaAttachment[];
  isUploading: boolean;
  uploadingCount: number;
  mediaError: string | null;
  validationErrors: string[];
  validationWarnings: string[];
  onChangeDraft: (updater: (prev: PlatformVariantDraft) => PlatformVariantDraft) => void;
  onUploadFiles: (files: FileList | null) => void;
  onOpenEditor: (index: number) => void;
  onRemoveMedia: (id: string) => void;
  onMoveMedia: (index: number, delta: -1 | 1) => void;
  onImportSharedMedia: (item: MediaAttachment) => void;
  hideSharedInputs?: boolean;
}

const YOUTUBE_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
  { code: 'kn', label: 'Kannada' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'bn', label: 'Bengali' },
  { code: 'mr', label: 'Marathi' },
  { code: 'gu', label: 'Gujarati' },
  { code: 'pa', label: 'Punjabi' },
  { code: 'es', label: 'Spanish' },
];

export function YouTubeComposer({
  draft,
  selectedAccounts,
  sharedOriginals,
  isUploading,
  uploadingCount,
  mediaError,
  validationErrors,
  validationWarnings,
  onChangeDraft,
  onUploadFiles,
  onOpenEditor,
  onRemoveMedia,
  onMoveMedia,
  onImportSharedMedia,
  hideSharedInputs = false,
}: YouTubeComposerProps) {
  const addToast = useToastStore((s) => s.addToast);
  const [tagInput, setTagInput] = useState('');
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [playlists, setPlaylists] = useState<YouTubePlaylist[]>([]);
  const [categories, setCategories] = useState<YouTubeCategory[]>(YOUTUBE_DEFAULT_CATEGORIES);
  const [loadingChannelMeta, setLoadingChannelMeta] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);

  const primaryChannelId = selectedAccounts[0]?.id ?? null;

  useEffect(() => {
    if (!primaryChannelId) {
      setPlaylists([]);
      return;
    }
    let active = true;
    setLoadingChannelMeta(true);
    void Promise.allSettled([
      youtubeConnectionService.getPlaylists(primaryChannelId),
      youtubeConnectionService.getCategories(primaryChannelId, 'IN'),
    ]).then(([plRes, catRes]) => {
      if (!active) return;
      if (plRes.status === 'fulfilled') {
        setPlaylists(plRes.value);
      }
      if (catRes.status === 'fulfilled' && catRes.value.length > 0) {
        setCategories(catRes.value);
      }
      setLoadingChannelMeta(false);
    });
    return () => {
      active = false;
    };
  }, [primaryChannelId]);

  const brand = PLATFORM_BRAND_COLORS.youtube;
  const charLimit = getPlatformCharLimit('youtube', selectedAccounts);
  const isShorts = draft.contentType === 'shorts';
  const tagsTotalChars = draft.tags.reduce((acc, t) => acc + t.length, 0);

  const addTagsFromString = (raw: string) => {
    const items = raw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (items.length === 0) return;
    onChangeDraft((prev) => {
      const merged = Array.from(new Set([...prev.tags, ...items])).slice(0, 30);
      return { ...prev, tags: merged };
    });
    setTagInput('');
  };

  const handleUploadThumbnail = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type.toLowerCase())) {
      addToast({
        title: 'Invalid thumbnail format',
        description: 'YouTube custom thumbnails accept JPEG or PNG (max 2 MB).',
        variant: 'error',
      });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      addToast({
        title: 'Thumbnail too large',
        description: 'YouTube custom thumbnails cannot exceed 2 MB.',
        variant: 'error',
      });
      return;
    }
    setUploadingThumb(true);
    try {
      const uploaded = await mediaService.uploadFileToR2(file);
      onChangeDraft((prev) => ({ ...prev, coverMedia: uploaded }));
      addToast({ title: 'Thumbnail uploaded', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Thumbnail upload failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setUploadingThumb(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Header & Video / Shorts Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-md"
            style={{ backgroundColor: brand.bg, color: brand.fg }}
          >
            <PlatformIcon platform="youtube" variant="glyph" size={13} />
          </span>
          <div className="flex items-center gap-1" role="radiogroup" aria-label="YouTube format">
            {PLATFORM_CONTENT_TYPE_OPTIONS.youtube.map((opt) => {
              const active = draft.contentType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChangeDraft((prev) => ({ ...prev, contentType: opt.id }))}
                  className={`rounded-lg border px-3 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
        <span className="text-[11px] font-semibold text-[var(--fg-muted)]">
          YouTube Studio ({selectedAccounts.length} channel{selectedAccounts.length === 1 ? '' : 's'})
        </span>
      </div>

      {isShorts && (
        <div className="flex items-start gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px] text-[var(--fg-muted)]">
          <Film size={13} className="mt-0.5 shrink-0 text-[var(--accent)]" />
          <span>
            YouTube automatically classifies vertical (9:16) or square (1:1) videos &le; 3 minutes uploaded via the standard Data API v3 as Shorts.
          </span>
        </div>
      )}

      {validationErrors.map((err, i) => (
        <div
          key={`yt-err-${i}`}
          className="flex items-start gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400"
        >
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      ))}
      {validationWarnings.map((warn, i) => (
        <div
          key={`yt-warn-${i}`}
          className="flex items-start gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-[var(--fg-ink)]"
        >
          <AlertTriangle size={13} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{warn}</span>
        </div>
      ))}

      {/* Required Video Upload */}
      {!hideSharedInputs && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 space-y-1.5">
          <p className="text-[11px] font-bold text-[var(--fg-ink)]">
            Video File <span className="text-red-500">*</span>
          </p>
          <SharedMediaGallery
            platform="youtube"
            mediaGallery={draft.mediaGallery}
            sharedOriginals={sharedOriginals}
            mediaEdits={draft.mediaEdits}
            isUploading={isUploading}
            uploadingCount={uploadingCount}
            mediaError={mediaError}
            maxItems={1}
            acceptAttr="video/mp4,video/quicktime,video/webm"
            helperText={
              isShorts
                ? 'Upload 1 vertical (9:16) or square (1:1) video up to 3 minutes. Standalone images are not supported.'
                : 'Upload 1 video file (MP4, MOV, or WebM). Standalone images cannot be uploaded as YouTube videos.'
            }
            onUploadFiles={onUploadFiles}
            onOpenEditor={onOpenEditor}
            onRemoveItem={onRemoveMedia}
            onMoveItem={onMoveMedia}
            onImportFromSharedOriginal={onImportSharedMedia}
          />
        </div>
      )}

      {/* Required Title */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <label htmlFor="yt-title-input" className="font-bold text-[var(--fg-ink)]">
            Title <span className="text-red-500">*</span>
          </label>
          <span className={draft.title.length > 100 ? 'font-bold text-red-500' : 'text-[var(--fg-muted)]'}>
            {draft.title.length} / 100
          </span>
        </div>
        <input
          id="yt-title-input"
          type="text"
          maxLength={120}
          value={draft.title}
          onChange={(e) => onChangeDraft((prev) => ({ ...prev, title: e.target.value }))}
          placeholder="Add a title that describes your video"
          className="w-full rounded-xl border border-[var(--border-strong)]/40 bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--fg-ink)] focus:border-[var(--border-strong)] focus:outline-none"
        />
      </div>

      {/* Description */}
      {!hideSharedInputs && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="yt-desc-input" className="font-bold text-[var(--fg-ink)]">
              Description
            </label>
            <span className={draft.caption.length > charLimit ? 'font-bold text-red-500' : 'text-[var(--fg-muted)]'}>
              {draft.caption.length.toLocaleString()} / {charLimit.toLocaleString()}
            </span>
          </div>
          <textarea
            id="yt-desc-input"
            rows={4}
            value={draft.caption}
            onChange={(e) => onChangeDraft((prev) => ({ ...prev, caption: e.target.value }))}
            placeholder="Tell viewers about your video..."
            className="w-full resize-y rounded-xl border border-[var(--border-strong)]/40 bg-[var(--bg-canvas)] p-2.5 text-xs leading-relaxed text-[var(--fg-ink)] focus:border-[var(--border-strong)] focus:outline-none"
          />
        </div>
      )}

      {/* Custom Thumbnail & Playlist */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 space-y-1.5">
          <span className="block text-[11px] font-bold text-[var(--fg-ink)]">Thumbnail</span>
          <div className="flex items-center gap-2">
            {draft.coverMedia ? (
              <div className="relative h-14 w-24 overflow-hidden rounded-lg border border-[var(--border-strong)]">
                <img
                  src={draft.coverMedia.previewUrl}
                  alt="Custom thumbnail"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  aria-label="Remove thumbnail"
                  onClick={() => onChangeDraft((prev) => ({ ...prev, coverMedia: null }))}
                  className="absolute top-0.5 right-0.5 rounded-full bg-black/80 p-0.5 text-white"
                >
                  <X size={10} />
                </button>
              </div>
            ) : (
              <label className="flex h-14 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] px-2 text-[11px] font-semibold text-[var(--fg-muted)] hover:text-[var(--fg-ink)]">
                <ImagePlus size={13} />
                {uploadingThumb ? 'Uploading...' : 'Upload JPEG/PNG'}
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  disabled={uploadingThumb}
                  onChange={handleUploadThumbnail}
                  className="hidden"
                />
              </label>
            )}
          </div>
          {draft.mediaGallery[0]?.type === 'video' && (
            <button
              type="button"
              onClick={() => onOpenEditor(0)}
              className="text-[10px] font-semibold text-[var(--accent)] hover:underline"
            >
              Or select frame in Video Editor →
            </button>
          )}
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 space-y-1.5">
          <label htmlFor="yt-playlist-select" className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--fg-ink)]">
            <ListVideo size={12} /> Playlist
          </label>
          <select
            id="yt-playlist-select"
            value={draft.playlistId}
            disabled={!primaryChannelId || loadingChannelMeta}
            onChange={(e) => onChangeDraft((prev) => ({ ...prev, playlistId: e.target.value }))}
            className="w-full rounded-lg border border-[var(--border-strong)]/40 bg-[var(--surface-muted)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)]"
          >
            <option value="">
              {!primaryChannelId
                ? 'Connect a YouTube channel to load playlists'
                : loadingChannelMeta
                  ? 'Loading playlists...'
                  : 'None (do not add to playlist)'}
            </option>
            {playlists.map((pl) => (
              <option key={pl.id} value={pl.id}>
                {pl.title} ({pl.item_count} videos)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Explicit Audience Selection (Never silently defaulted!) */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--fg-ink)]">
            <ShieldAlert size={12} className="text-[var(--accent)]" />
            Audience <span className="text-red-500">*</span>
          </span>
          {draft.madeForKids === null && (
            <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
              Selection required
            </span>
          )}
        </div>
        <p className="text-[10px] text-[var(--fg-muted)]">
          Is this video made for kids? (Required by COPPA &amp; YouTube Data API v3)
        </p>
        <div className="grid gap-1.5 sm:grid-cols-2" role="radiogroup" aria-label="Made for kids">
          {[
            { val: true, label: "Yes, it's made for kids" },
            { val: false, label: "No, it's not made for kids" },
          ].map((opt) => {
            const active = draft.madeForKids === opt.val;
            return (
              <button
                key={String(opt.val)}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChangeDraft((prev) => ({ ...prev, madeForKids: opt.val }))}
                className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold transition ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg-ink)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Visibility */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 space-y-1.5">
        <span className="block text-[11px] font-bold text-[var(--fg-ink)]">Visibility</span>
        <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="YouTube visibility">
          {(
            [
              { id: 'private', label: 'Private', icon: Lock },
              { id: 'unlisted', label: 'Unlisted', icon: Eye },
              { id: 'public', label: 'Public', icon: Globe },
            ] as const
          ).map((vis) => {
            const Icon = vis.icon;
            const active = draft.privacyStatus === vis.id;
            return (
              <button
                key={vis.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChangeDraft((prev) => ({ ...prev, privacyStatus: vis.id }))}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
                }`}
              >
                <Icon size={12} />
                {vis.label}
              </button>
            );
          })}
        </div>
        {draft.privacyStatus === 'public' && (
          <p className="text-[10px] text-[var(--fg-muted)]">
            Note: Unaudited YouTube API projects restrict uploads to Private until Google API compliance audit approval.
          </p>
        )}
      </div>

      {/* Expandable Studio Details: Tags, Category, Language, Recording Date */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <button
          type="button"
          onClick={() => setShowMoreDetails((v) => !v)}
          aria-expanded={showMoreDetails}
          className="flex w-full items-center justify-between px-3 py-2 text-[11px] font-semibold text-[var(--fg-ink)]"
        >
          <span>Tags, Category, Language &amp; Recording Details</span>
          <ChevronDown size={13} className={`transition-transform ${showMoreDetails ? 'rotate-180' : ''}`} />
        </button>
        {showMoreDetails && (
          <div className="space-y-2.5 border-t border-[var(--border-subtle)] px-3 py-2.5 text-xs">
            {/* Tags */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--fg-muted)]">
                  <Tag size={11} /> Tags (comma-separated)
                </span>
                <span className={tagsTotalChars > 500 ? 'font-bold text-red-500' : 'text-[var(--fg-muted)]'}>
                  {tagsTotalChars} / 500 chars
                </span>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addTagsFromString(tagInput);
                    }
                  }}
                  placeholder="Add tag and press Enter"
                  className="flex-1 rounded-lg border border-[var(--border-strong)]/40 bg-[var(--surface-muted)] px-2.5 py-1 text-xs text-[var(--fg-ink)]"
                />
                <button
                  type="button"
                  onClick={() => addTagsFromString(tagInput)}
                  className="rounded-lg border border-[var(--border-strong)] px-2.5 py-1 text-[11px] font-semibold hover:bg-[var(--surface-hover)]"
                >
                  Add
                </button>
              </div>
              {draft.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {draft.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-semibold"
                    >
                      {t}
                      <button
                        type="button"
                        aria-label={`Remove tag ${t}`}
                        onClick={() =>
                          onChangeDraft((prev) => ({
                            ...prev,
                            tags: prev.tags.filter((x) => x !== t),
                          }))
                        }
                      >
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--fg-muted)]">
                  Category
                </label>
                <select
                  value={draft.categoryId}
                  onChange={(e) => onChangeDraft((prev) => ({ ...prev, categoryId: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--border-strong)]/40 bg-[var(--surface-muted)] px-2 py-1.5 text-xs text-[var(--fg-ink)]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--fg-muted)]">
                  Video Language
                </label>
                <select
                  value={draft.defaultLanguage}
                  onChange={(e) =>
                    onChangeDraft((prev) => ({ ...prev, defaultLanguage: e.target.value }))
                  }
                  className="w-full rounded-lg border border-[var(--border-strong)]/40 bg-[var(--surface-muted)] px-2 py-1.5 text-xs text-[var(--fg-ink)]"
                >
                  {YOUTUBE_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--fg-muted)]">
                  Recording Date
                </label>
                <input
                  type="date"
                  value={draft.recordingDate}
                  onChange={(e) =>
                    onChangeDraft((prev) => ({ ...prev, recordingDate: e.target.value }))
                  }
                  className="w-full rounded-lg border border-[var(--border-strong)]/40 bg-[var(--surface-muted)] px-2 py-1.5 text-xs text-[var(--fg-ink)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-[11px]">
              <label className="inline-flex items-center gap-1.5 font-semibold">
                <input
                  type="checkbox"
                  checked={draft.embeddable}
                  onChange={(e) =>
                    onChangeDraft((prev) => ({ ...prev, embeddable: e.target.checked }))
                  }
                  className="h-3.5 w-3.5 accent-[var(--accent)]"
                />
                Allow embedding
              </label>
              <label className="inline-flex items-center gap-1.5 font-semibold">
                <input
                  type="checkbox"
                  checked={draft.publicStatsViewable}
                  onChange={(e) =>
                    onChangeDraft((prev) => ({ ...prev, publicStatsViewable: e.target.checked }))
                  }
                  className="h-3.5 w-3.5 accent-[var(--accent)]"
                />
                Show viewer ratings publicly
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
