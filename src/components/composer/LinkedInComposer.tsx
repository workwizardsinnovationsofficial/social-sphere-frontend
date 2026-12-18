import { AlertTriangle, ChevronDown, Eye, Link2, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import type { MediaAttachment, PlatformVariantDraft, SocialAccount } from '../../types';
import { PLATFORM_BRAND_COLORS, PlatformIcon } from '../ui/PlatformIcon';
import { SharedMediaGallery } from './SharedMediaGallery';
import { getPlatformCharLimit, PLATFORM_CONTENT_TYPE_OPTIONS } from './composerUtils';

interface LinkedInComposerProps {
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

export function LinkedInComposer({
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
}: LinkedInComposerProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const brand = PLATFORM_BRAND_COLORS.linkedin;
  const charLimit = getPlatformCharLimit('linkedin', selectedAccounts);
  const ctype = draft.contentType;
  const hasOrgSelected = selectedAccounts.some(
    (a) => a.accountType === 'linkedin_organization',
  );
  const hasPersonalSelected = selectedAccounts.some(
    (a) => a.accountType !== 'linkedin_organization',
  );
  const acceptAttr =
    ctype === 'video'
      ? 'video/mp4,video/quicktime,video/webm'
      : ctype === 'document'
        ? 'application/pdf,.doc,.docx,.ppt,.pptx'
        : 'image/jpeg,image/png,image/webp';
  const maxItems = ctype === 'carousel' ? 9 : 1;

  return (
    <div className="space-y-3">
      {/* Header & Content Type Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-md"
            style={{ backgroundColor: brand.bg, color: brand.fg }}
          >
            <PlatformIcon platform="linkedin" variant="glyph" size={13} />
          </span>
          <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="LinkedIn content type">
            {PLATFORM_CONTENT_TYPE_OPTIONS.linkedin.map((opt) => {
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
        <div className="flex flex-wrap items-center gap-2">
          {selectedAccounts.length > 0 && (
            <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">
              {hasOrgSelected && hasPersonalSelected
                ? 'Personal + Organization'
                : hasOrgSelected
                  ? 'Organization Page'
                  : 'Personal Profile (w_member_social)'}
            </span>
          )}
          <span className="text-[11px] font-semibold text-[var(--fg-muted)]">
            LinkedIn ({selectedAccounts.length})
          </span>
        </div>
      </div>

      {validationErrors.map((err, i) => (
        <div
          key={`li-err-${i}`}
          className="flex items-start gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400"
        >
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      ))}
      {validationWarnings.map((warn, i) => (
        <div
          key={`li-warn-${i}`}
          className="flex items-start gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300"
        >
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          <span>{warn}</span>
        </div>
      ))}

      {/* Post Commentary */}
      {!hideSharedInputs && (
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
              Post Commentary
            </label>
            <span
              className={`text-[11px] font-medium ${
                draft.caption.length > charLimit ? 'text-red-500' : 'text-[var(--fg-muted)]'
              }`}
            >
              {draft.caption.length} / {charLimit}
            </span>
          </div>
          <textarea
            rows={4}
            value={draft.caption}
            onChange={(e) => onChangeDraft((prev) => ({ ...prev, caption: e.target.value }))}
            placeholder="Write a professional LinkedIn update..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--fg-ink)] outline-none transition focus:border-[var(--accent)]"
          />
        </div>
      )}

      {/* Media Section */}
      {!hideSharedInputs &&
        (ctype !== 'text' ? (
          <SharedMediaGallery
            platform="linkedin"
            mediaGallery={draft.mediaGallery}
            sharedOriginals={sharedOriginals}
            mediaEdits={draft.mediaEdits}
            isUploading={isUploading}
            uploadingCount={uploadingCount}
            mediaError={mediaError}
            maxItems={maxItems}
            acceptAttr={acceptAttr}
            helperText={
              ctype === 'carousel'
                ? 'Upload up to 9 images for a LinkedIn multi-image post. Ratio options: Original, 1:1, 4:5, 16:9.'
                : ctype === 'video'
                  ? 'Upload MP4 video (3 sec – 10 min, max 200 MB). Trim and crop independently for LinkedIn.'
                  : 'Upload an image (JPEG/PNG). Crop ratio applies only to LinkedIn.'
            }
            onUploadFiles={onUploadFiles}
            onOpenEditor={onOpenEditor}
            onRemoveItem={onRemoveMedia}
            onMoveItem={onMoveMedia}
            onImportFromSharedOriginal={onImportSharedMedia}
          />
        ) : (
          <div className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px] text-[var(--fg-muted)]">
            Text post selected. Switch to Image, Carousel, or Video above if you want to attach media, or add a link card below.
          </div>
        ))}

      {/* Link Attachment (for text/article share) */}
      {(ctype === 'text' || draft.mediaGallery.length === 0) && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
              <Link2 size={12} /> Article / Link URL
            </label>
            <input
              type="url"
              value={draft.linkUrl}
              onChange={(e) => onChangeDraft((prev) => ({ ...prev, linkUrl: e.target.value }))}
              placeholder="https://example.com/article"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
              Link Card Title
            </label>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => onChangeDraft((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Optional headline for link preview"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>
      )}

      {/* Visibility & Accessibility */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
            <Eye size={12} /> Visibility
          </label>
          <select
            value={hasOrgSelected ? 'PUBLIC' : draft.visibility || 'PUBLIC'}
            onChange={(e) =>
              onChangeDraft((prev) => ({
                ...prev,
                visibility: e.target.value as 'PUBLIC' | 'CONNECTIONS',
              }))
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
          >
            <option value="PUBLIC">Anyone (Public)</option>
            <option value="CONNECTIONS" disabled={hasOrgSelected}>
              Connections only {hasOrgSelected ? '(Member profiles only)' : ''}
            </option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
            Image Alt Text (Accessibility)
          </label>
          <input
            type="text"
            value={draft.altText}
            onChange={(e) => onChangeDraft((prev) => ({ ...prev, altText: e.target.value }))}
            disabled={ctype === 'text' || ctype === 'video'}
            placeholder={
              ctype === 'text' || ctype === 'video'
                ? 'Available for Image / Carousel posts'
                : 'Describe the image for screen readers...'
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)] disabled:opacity-50"
          />
        </div>
      </div>

      {/* Per-image Alt Text for Carousels */}
      {ctype === 'carousel' && draft.mediaGallery.length > 1 && (
        <div className="space-y-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5">
          <p className="text-[11px] font-semibold text-[var(--fg-ink)]">Carousel Slide Alt Text</p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {draft.mediaGallery.map((m, idx) => (
              <input
                key={m.id}
                type="text"
                value={draft.mediaAltTexts[m.id] ?? ''}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    mediaAltTexts: { ...prev.mediaAltTexts, [m.id]: e.target.value },
                  }))
                }
                placeholder={`Slide ${idx + 1} description...`}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1 text-[11px] text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
              />
            ))}
          </div>
        </div>
      )}

      {/* Advanced Settings */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="flex w-full items-center justify-between px-3 py-2 text-left text-[11px] font-semibold text-[var(--fg-ink)]"
        >
          <span>LinkedIn Publishing Controls</span>
          <ChevronDown size={14} className={`transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
        </button>
        {showAdvanced && (
          <div className="space-y-2 border-t border-[var(--border-subtle)] px-3 py-2.5">
            <label className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-2">
              <div className="flex items-start gap-2">
                <ShieldAlert size={14} className="mt-0.5 text-[var(--fg-muted)]" />
                <div>
                  <span className="block text-[11px] font-semibold text-[var(--fg-ink)]">
                    Disable Resharing
                  </span>
                  <span className="block text-[10px] text-[var(--fg-muted)]">
                    Prevent other LinkedIn members from resharing this post via API.
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={draft.disableReshare}
                onChange={(e) => onChangeDraft((prev) => ({ ...prev, disableReshare: e.target.checked }))}
                className="h-4 w-4 accent-[var(--accent)]"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
