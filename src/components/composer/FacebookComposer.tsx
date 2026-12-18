import { AlertTriangle, ChevronDown, Link2, MapPin, MessageSquarePlus } from 'lucide-react';
import { useState } from 'react';
import type { MediaAttachment, PlatformVariantDraft, SocialAccount } from '../../types';
import { PLATFORM_BRAND_COLORS, PlatformIcon } from '../ui/PlatformIcon';
import { SharedMediaGallery } from './SharedMediaGallery';
import { getPlatformCharLimit, PLATFORM_CONTENT_TYPE_OPTIONS } from './composerUtils';

interface FacebookComposerProps {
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

export function FacebookComposer({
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
}: FacebookComposerProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const brand = PLATFORM_BRAND_COLORS.facebook;
  const charLimit = getPlatformCharLimit('facebook', selectedAccounts);
  const ctype = draft.contentType;
  const isVideo = ctype === 'video' || ctype === 'reel';
  const isStory = ctype === 'story';

  return (
    <div className="space-y-3">
      {/* Header & Content Type Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-md"
            style={{ backgroundColor: brand.bg, color: brand.fg }}
          >
            <PlatformIcon platform="facebook" variant="glyph" size={13} />
          </span>
          <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="Facebook content type">
            {PLATFORM_CONTENT_TYPE_OPTIONS.facebook.map((opt) => {
              const active = ctype === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChangeDraft((prev) => ({ ...prev, contentType: opt.id }))}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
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
          Facebook Pages ({selectedAccounts.length})
        </span>
      </div>

      {validationErrors.map((err, i) => (
        <div
          key={`fb-err-${i}`}
          className="flex items-start gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400"
        >
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      ))}
      {validationWarnings.map((warn, i) => (
        <div
          key={`fb-warn-${i}`}
          className="flex items-start gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-[var(--fg-ink)]"
        >
          <AlertTriangle size={13} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{warn}</span>
        </div>
      ))}

      {/* Video Title for Video / Reel */}
      {isVideo && (
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[var(--fg-muted)]">
            Video Title (optional)
          </label>
          <input
            type="text"
            maxLength={200}
            value={draft.title}
            onChange={(e) => onChangeDraft((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Add a title for your Facebook Page video..."
            className="w-full rounded-xl border border-[var(--border-strong)]/40 bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--fg-ink)] focus:border-[var(--border-strong)] focus:outline-none"
          />
        </div>
      )}

      {/* Post Text */}
      {isStory ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px] text-[var(--fg-muted)]">
          Facebook Page Stories publish 1 photo or 1 video (&le; 60s) directly to your Page Story. Text captions are not shown on Page Stories.
        </div>
      ) : !hideSharedInputs ? (
        <div className="space-y-1">
          <textarea
            rows={4}
            value={draft.caption}
            onChange={(e) => onChangeDraft((prev) => ({ ...prev, caption: e.target.value }))}
            placeholder="Write your Facebook Page post..."
            aria-label="Facebook post text"
            className="w-full resize-y rounded-xl border border-[var(--border-strong)]/40 bg-[var(--bg-canvas)] p-2.5 text-xs leading-relaxed text-[var(--fg-ink)] placeholder:text-[var(--fg-muted)] focus:border-[var(--border-strong)] focus:outline-none"
          />
          <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
            <span>Only Facebook Pages support automated publishing (not personal profiles).</span>
            <span className="tabular-nums">
              {draft.caption.length.toLocaleString()} / {charLimit.toLocaleString()}
            </span>
          </div>
        </div>
      ) : null}

      {/* Link Attachment for Text Post */}
      {ctype === 'text' && (
        <div className="space-y-1">
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--fg-muted)]">
            <Link2 size={12} /> Link Attachment (optional)
          </label>
          <input
            type="url"
            value={draft.linkUrl}
            onChange={(e) => onChangeDraft((prev) => ({ ...prev, linkUrl: e.target.value }))}
            placeholder="https://example.com/article"
            className="w-full rounded-xl border border-[var(--border-strong)]/40 bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--fg-ink)] focus:border-[var(--border-strong)] focus:outline-none"
          />
        </div>
      )}

      {/* Media Upload (for Photo, Video, Reel, Story, or optional on Text) */}
      {!hideSharedInputs && ctype !== 'text' && (
        <SharedMediaGallery
          platform="facebook"
          mediaGallery={draft.mediaGallery}
          sharedOriginals={sharedOriginals}
          mediaEdits={draft.mediaEdits}
          isUploading={isUploading}
          uploadingCount={uploadingCount}
          mediaError={mediaError}
          maxItems={ctype === 'photo' ? 10 : 1}
          acceptAttr={
            ctype === 'photo'
              ? 'image/*'
              : isVideo
                ? 'video/*'
                : 'image/*,video/*'
          }
          helperText={
            ctype === 'photo'
              ? 'Upload 1 or more images (up to 10). Crop independently for Facebook (4:5, 1:1, 16:9, or Original).'
              : ctype === 'reel'
                ? 'Upload 1 vertical video (3s–90s) for Facebook Page Reels.'
                : ctype === 'story'
                  ? 'Upload 1 photo or video (≤ 60s) for Facebook Page Stories.'
                  : 'Upload 1 video for your Facebook Page.'
          }
          onUploadFiles={onUploadFiles}
          onOpenEditor={onOpenEditor}
          onRemoveItem={onRemoveMedia}
          onMoveItem={onMoveMedia}
          onImportFromSharedOriginal={onImportSharedMedia}
        />
      )}

      {/* Expandable Page Settings */}
      {!isStory && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            aria-expanded={showAdvanced}
            className="flex w-full items-center justify-between px-3 py-2 text-[11px] font-semibold text-[var(--fg-ink)]"
          >
            <span>Facebook Page Settings</span>
            <ChevronDown size={13} className={`transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
          </button>
          {showAdvanced && (
            <div className="space-y-2.5 border-t border-[var(--border-subtle)] px-3 py-2.5 text-xs">
              <div>
                <label className="mb-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-muted)]">
                  <MapPin size={11} /> Facebook Place ID (optional numeric Place Page ID)
                </label>
                <input
                  type="text"
                  value={draft.locationId}
                  onChange={(e) => onChangeDraft((prev) => ({ ...prev, locationId: e.target.value }))}
                  placeholder="e.g. 104958162837"
                  className="w-full rounded-lg border border-[var(--border-strong)]/40 bg-[var(--surface-muted)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)]"
                />
              </div>
              <div>
                <label className="mb-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-muted)]">
                  <MessageSquarePlus size={11} /> First Comment on Page Post (optional)
                </label>
                <input
                  type="text"
                  value={draft.firstComment}
                  onChange={(e) => onChangeDraft((prev) => ({ ...prev, firstComment: e.target.value }))}
                  placeholder="Optional first comment posted after Page publish..."
                  className="w-full rounded-lg border border-[var(--border-strong)]/40 bg-[var(--surface-muted)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)]"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
