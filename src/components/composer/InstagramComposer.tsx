import { AlertTriangle } from 'lucide-react';
import type {
  InstagramPostFormat,
  MediaAttachment,
  PlatformVariantDraft,
  PublishablePlatform,
  SocialAccount,
} from '../../types';
import { PLATFORM_BRAND_COLORS, PlatformIcon } from '../ui/PlatformIcon';
import { InstagramOptionsPanel } from './InstagramOptionsPanel';
import { SharedMediaGallery } from './SharedMediaGallery';
import { getPlatformCharLimit } from './composerUtils';

interface InstagramComposerProps {
  draft: PlatformVariantDraft;
  selectedIgAccounts: SocialAccount[];
  connectedFacebookAccounts: SocialAccount[];
  facebookCrossPostEnabled: boolean;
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
  onToggleFacebookCrossPost: () => void;
  hideSharedInputs?: boolean;
}

export function InstagramComposer({
  draft,
  selectedIgAccounts,
  connectedFacebookAccounts,
  facebookCrossPostEnabled,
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
  onToggleFacebookCrossPost,
  hideSharedInputs = false,
}: InstagramComposerProps) {
  const igFormat: InstagramPostFormat =
    draft.contentType === 'reel'
      ? 'reel'
      : draft.contentType === 'story'
        ? 'story'
        : 'post';
  const charLimit = getPlatformCharLimit('instagram', selectedIgAccounts);
  const brand = PLATFORM_BRAND_COLORS.instagram;

  return (
    <div className="space-y-3">
      {/* Header & Content Type Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-md"
            style={{ backgroundColor: brand.bg, color: brand.fg }}
          >
            <PlatformIcon platform="instagram" variant="glyph" size={13} />
          </span>
          <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="Instagram content type">
            {(
              [
                { id: 'post', label: 'Feed Post' },
                { id: 'carousel', label: 'Carousel' },
                { id: 'reel', label: 'Reel' },
                { id: 'story', label: 'Story' },
              ] as const
            ).map((opt) => {
              const active = draft.contentType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() =>
                    onChangeDraft((prev) => ({
                      ...prev,
                      contentType: opt.id,
                    }))
                  }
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
          {selectedIgAccounts.length} account(s)
        </span>
      </div>

      {/* Validation Alerts */}
      {validationErrors.map((err, i) => (
        <div
          key={`ig-err-${i}`}
          className="flex items-start gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400"
        >
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      ))}
      {validationWarnings.map((warn, i) => (
        <div
          key={`ig-warn-${i}`}
          className="flex items-start gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-[var(--fg-ink)]"
        >
          <AlertTriangle size={13} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{warn}</span>
        </div>
      ))}

      {igFormat === 'story' ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px] text-[var(--fg-muted)]">
          Instagram Stories Graph API publishes 1 image or 1 video (&le; 60s) without API captions, hashtags, music, interactive stickers, collaborators, or location tags.
        </div>
      ) : !hideSharedInputs ? (
        <div className="space-y-1">
          <textarea
            rows={4}
            value={draft.caption}
            onChange={(e) =>
              onChangeDraft((prev) => ({
                ...prev,
                caption: e.target.value,
              }))
            }
            placeholder={
              igFormat === 'reel'
                ? 'Write an engaging Reel caption and hashtags...'
                : 'Write your Instagram caption and hashtags...'
            }
            aria-label="Instagram caption"
            className="w-full resize-y rounded-xl border border-[var(--border-strong)]/40 bg-[var(--bg-canvas)] p-2.5 text-xs leading-relaxed text-[var(--fg-ink)] placeholder:text-[var(--fg-muted)] focus:border-[var(--border-strong)] focus:outline-none"
          />
          <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
            <span>Supports up to 30 hashtags and 2,200 characters</span>
            <span className={draft.caption.length > charLimit ? 'font-bold text-red-500' : 'tabular-nums'}>
              {draft.caption.length.toLocaleString()} / {charLimit.toLocaleString()}
            </span>
          </div>
        </div>
      ) : null}

      {/* Instagram Media Gallery */}
      {!hideSharedInputs && (
        <SharedMediaGallery
          platform={'instagram' as PublishablePlatform}
          mediaGallery={draft.mediaGallery}
          sharedOriginals={sharedOriginals}
          mediaEdits={draft.mediaEdits}
          isUploading={isUploading}
          uploadingCount={uploadingCount}
          mediaError={mediaError}
          maxItems={igFormat === 'reel' || igFormat === 'story' ? 1 : 10}
          acceptAttr={
            igFormat === 'reel'
              ? 'video/mp4,video/quicktime'
              : igFormat === 'story'
                ? 'image/jpeg,image/png,image/webp,video/mp4,video/quicktime'
                : 'image/jpeg,image/png,image/webp,video/mp4,video/quicktime'
          }
          helperText={
            igFormat === 'reel'
              ? 'Upload 1 MP4 or MOV video (3s–15m). Click scissors to trim or crop to 9:16.'
              : igFormat === 'story'
                ? 'Upload 1 vertical image or video (≤ 60s). Click crop/trim to adjust 9:16.'
                : 'Upload JPEG/PNG/WEBP (≤ 8 MB, 4:5 to 1.91:1) or 2–10 items for a Carousel.'
          }
          onUploadFiles={onUploadFiles}
          onOpenEditor={onOpenEditor}
          onRemoveItem={onRemoveMedia}
          onMoveItem={onMoveMedia}
          onImportFromSharedOriginal={onImportSharedMedia}
        />
      )}

      {/* Instagram-specific Options */}
      <div className="border-t border-[var(--border-subtle)] pt-2">
        <InstagramOptionsPanel
          postFormat={igFormat}
          selectedIgAccounts={selectedIgAccounts}
          mediaGallery={draft.mediaGallery}
          location={draft.location}
          locationId={draft.locationId}
          onChangeLocation={(label, id) =>
            onChangeDraft((prev) => ({ ...prev, location: label, locationId: id }))
          }
          collaborators={draft.collaborators}
          onChangeCollaborators={(next) =>
            onChangeDraft((prev) => ({ ...prev, collaborators: next }))
          }
          isAiGenerated={draft.isAiGenerated}
          onChangeAiGenerated={(val) =>
            onChangeDraft((prev) => ({ ...prev, isAiGenerated: val }))
          }
          altText={draft.altText}
          onChangeAltText={(val) =>
            onChangeDraft((prev) => ({ ...prev, altText: val }))
          }
          mediaAltTexts={draft.mediaAltTexts}
          onChangeMediaAltText={(mId, nextAlt) =>
            onChangeDraft((prev) => {
              const copy = { ...prev.mediaAltTexts };
              if (nextAlt.trim()) copy[mId] = nextAlt;
              else delete copy[mId];
              return { ...prev, mediaAltTexts: copy };
            })
          }
          firstComment={draft.firstComment}
          onChangeFirstComment={(val) =>
            onChangeDraft((prev) => ({ ...prev, firstComment: val }))
          }
          disableComments={draft.disableComments}
          onChangeDisableComments={(val) =>
            onChangeDraft((prev) => ({ ...prev, disableComments: val }))
          }
          shareToFeed={draft.shareToFeed}
          onChangeShareToFeed={(val) =>
            onChangeDraft((prev) => ({ ...prev, shareToFeed: val }))
          }
          coverMedia={draft.coverMedia}
          onChangeCoverMedia={(media) =>
            onChangeDraft((prev) => ({ ...prev, coverMedia: media }))
          }
          thumbOffsetMs={draft.thumbOffsetMs}
          onChangeThumbOffsetMs={(ms) =>
            onChangeDraft((prev) => ({ ...prev, thumbOffsetMs: ms }))
          }
          connectedFacebookAccounts={connectedFacebookAccounts}
          facebookCrossPostEnabled={facebookCrossPostEnabled}
          onToggleFacebookCrossPost={onToggleFacebookCrossPost}
        />
      </div>
    </div>
  );
}
