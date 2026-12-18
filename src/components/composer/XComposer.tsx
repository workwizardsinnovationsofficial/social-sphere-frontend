import { AlertTriangle, ChevronDown, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import type { MediaAttachment, PlatformVariantDraft, SocialAccount } from '../../types';
import { PLATFORM_BRAND_COLORS, PlatformIcon } from '../ui/PlatformIcon';
import { SharedMediaGallery } from './SharedMediaGallery';
import { getPlatformCharLimit, PLATFORM_CONTENT_TYPE_OPTIONS } from './composerUtils';

interface XComposerProps {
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

export function XComposer({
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
}: XComposerProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const brand = PLATFORM_BRAND_COLORS.x;
  const charLimit = getPlatformCharLimit('x', selectedAccounts);
  const ctype = draft.contentType;
  const acceptAttr =
    ctype === 'video' ? 'video/mp4,video/quicktime' : 'image/jpeg,image/png,image/webp,image/gif';
  const maxItems = ctype === 'image' ? 4 : 1;

  const capNote = selectedAccounts.find((a) => a.accountCapabilities?.api_tier)?.accountCapabilities
    ?.api_tier;

  return (
    <div className="space-y-3">
      {/* Header & Content Type Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-md"
            style={{ backgroundColor: brand.bg, color: brand.fg }}
          >
            <PlatformIcon platform="x" variant="glyph" size={13} />
          </span>
          <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="X post content type">
            {PLATFORM_CONTENT_TYPE_OPTIONS.x.map((opt) => {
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
          X (Twitter) ({selectedAccounts.length}){capNote ? ` • ${capNote}` : ''}
        </span>
      </div>

      {validationErrors.map((err, i) => (
        <div
          key={`x-err-${i}`}
          className="flex items-start gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400"
        >
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      ))}
      {validationWarnings.map((warn, i) => (
        <div
          key={`x-warn-${i}`}
          className="flex items-start gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300"
        >
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          <span>{warn}</span>
        </div>
      ))}

      {/* Post Text */}
      {!hideSharedInputs && (
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
              Post Text
            </label>
            <span
              className={`text-[11px] font-semibold tabular-nums ${
                draft.caption.length > charLimit
                  ? 'text-red-500'
                  : charLimit - draft.caption.length <= 25
                    ? 'text-amber-500'
                    : 'text-[var(--fg-muted)]'
              }`}
            >
              {draft.caption.length} / {charLimit}
            </span>
          </div>
          <textarea
            rows={4}
            value={draft.caption}
            onChange={(e) => onChangeDraft((prev) => ({ ...prev, caption: e.target.value }))}
            placeholder="What's happening?"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--fg-ink)] outline-none transition focus:border-[var(--accent)]"
          />
        </div>
      )}

      {/* Media Section */}
      {!hideSharedInputs &&
        (ctype !== 'text' ? (
          <SharedMediaGallery
            platform="x"
            mediaGallery={draft.mediaGallery}
            sharedOriginals={sharedOriginals}
            mediaEdits={draft.mediaEdits}
            isUploading={isUploading}
            uploadingCount={uploadingCount}
            mediaError={mediaError}
            maxItems={maxItems}
            acceptAttr={acceptAttr}
            helperText={
              ctype === 'video'
                ? 'MP4 / MOV video (max 140 sec on standard API access tier). Trim and crop independently for X.'
                : 'Up to 4 images (JPEG, PNG, WEBP, GIF). Crop independently without altering other platforms.'
            }
            onUploadFiles={onUploadFiles}
            onOpenEditor={onOpenEditor}
            onRemoveItem={onRemoveMedia}
            onMoveItem={onMoveMedia}
            onImportFromSharedOriginal={onImportSharedMedia}
          />
        ) : (
          <div className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px] text-[var(--fg-muted)]">
            Text-only post selected. Choose Image or Video above to attach media to X.
          </div>
        ))}

      {/* Image Alt Text */}
      {ctype === 'image' && draft.mediaGallery.length > 0 && (
        <div className="space-y-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5">
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
            Image Alt Text (up to 1,000 chars)
          </label>
          {draft.mediaGallery.length === 1 ? (
            <input
              type="text"
              maxLength={1000}
              value={draft.mediaAltTexts[draft.mediaGallery[0].id] ?? draft.altText}
              onChange={(e) => {
                const v = e.target.value;
                const firstId = draft.mediaGallery[0].id;
                onChangeDraft((prev) => ({
                  ...prev,
                  altText: v,
                  mediaAltTexts: { ...prev.mediaAltTexts, [firstId]: v },
                }));
              }}
              placeholder="Describe the image for X accessibility..."
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
            />
          ) : (
            <div className="grid gap-1.5 sm:grid-cols-2">
              {draft.mediaGallery.map((m, idx) => (
                <input
                  key={m.id}
                  type="text"
                  maxLength={1000}
                  value={draft.mediaAltTexts[m.id] ?? ''}
                  onChange={(e) =>
                    onChangeDraft((prev) => ({
                      ...prev,
                      mediaAltTexts: { ...prev.mediaAltTexts, [m.id]: e.target.value },
                    }))
                  }
                  placeholder={`Image ${idx + 1} alt text...`}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1 text-[11px] text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Reply & Advanced Settings */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="flex w-full items-center justify-between px-3 py-2 text-left text-[11px] font-semibold text-[var(--fg-ink)]"
        >
          <span className="flex items-center gap-1.5">
            <MessageCircle size={13} className="text-[var(--fg-muted)]" /> Who Can Reply & Options
          </span>
          <ChevronDown size={14} className={`transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
        </button>
        {showAdvanced && (
          <div className="space-y-2 border-t border-[var(--border-subtle)] px-3 py-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--fg-muted)]">
                Reply Settings
              </label>
              <select
                value={draft.replySettings || 'everyone'}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    replySettings: e.target.value as PlatformVariantDraft['replySettings'],
                  }))
                }
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
              >
                <option value="everyone">Everyone</option>
                <option value="following">Accounts you follow</option>
                <option value="mentionedUsers">Only accounts you mention</option>
                <option value="verified">Verified accounts</option>
                <option value="subscribers">Subscribers only</option>
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
