import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type {
  MediaAttachment,
  PlatformContentType,
  PlatformVariantDraft,
  SocialAccount,
} from '../../types';
import {
  getPlatformCharLimit,
  PLATFORM_CONTENT_TYPE_OPTIONS,
  PLATFORM_MAX_MEDIA,
} from './composerUtils';
import { SharedMediaGallery } from './SharedMediaGallery';

interface TelegramComposerProps {
  hideSharedInputs?: boolean;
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
}

export function TelegramComposer({
  hideSharedInputs = false,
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
}: TelegramComposerProps) {
  const maxChars = getPlatformCharLimit('telegram', selectedAccounts);
  const acceptAttr =
    draft.contentType === 'document'
      ? 'application/pdf,.doc,.docx,.ppt,.pptx,.txt'
      : draft.contentType === 'audio'
        ? 'audio/mpeg,audio/mp4,audio/ogg,audio/aac,audio/wav,.mp3,.m4a,.ogg,.wav'
        : draft.contentType === 'video'
          ? 'video/mp4,video/quicktime,video/webm'
          : 'image/jpeg,image/png,image/webp,image/gif,video/mp4,application/pdf,audio/mpeg';

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-xl border border-[#229ED9]/35 bg-[#229ED9]/10 px-3 py-2 text-[11px] text-[var(--fg-ink)]">
        <Info size={14} className="mt-0.5 shrink-0 text-[#229ED9]" />
        <div className="min-w-0">
          <p className="font-semibold">Telegram Bot API Destination</p>
          <p className="text-[var(--fg-muted)]">
            Publishes via your verified bot to selected Telegram channels, groups, or initiated
            private bot chats. Supports up to {PLATFORM_MAX_MEDIA.telegram} album photos/videos, or
            single documents and audio files.
          </p>
        </div>
      </div>

      {/* Format Selector */}
      <div>
        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
          Telegram Message Format
        </span>
        <div className="flex flex-wrap gap-1.5">
          {PLATFORM_CONTENT_TYPE_OPTIONS.telegram.map((opt) => {
            const active = draft.contentType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    contentType: opt.id as PlatformContentType,
                  }))
                }
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-[#229ED9] bg-[#229ED9]/15 text-[var(--fg-ink)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:border-[var(--border-strong)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Parse Mode Selector */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="tg-parse-mode"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]"
          >
            Text Formatting Mode
          </label>
          <select
            id="tg-parse-mode"
            value={draft.parseMode ?? 'HTML'}
            onChange={(e) => {
              const val = e.target.value;
              onChangeDraft((prev) => ({
                ...prev,
                parseMode: val === 'NONE' ? null : (val as 'HTML' | 'MarkdownV2'),
              }));
            }}
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--fg-ink)] outline-none focus:border-[#229ED9]"
          >
            <option value="HTML">HTML (escaped safely)</option>
            <option value="MarkdownV2">MarkdownV2 (escaped safely)</option>
            <option value="NONE">Plain Text</option>
          </select>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-[11px]">
          <span className="font-semibold text-[var(--fg-ink)]">Selected Destinations</span>
          <p className="mt-0.5 text-[var(--fg-muted)]">
            {selectedAccounts.length > 0
              ? selectedAccounts.map((a) => a.accountName).join(', ')
              : 'Select at least one verified Telegram channel, group, or chat.'}
          </p>
        </div>
      </div>

      {!hideSharedInputs && (
        <div className="space-y-3">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="tg-caption-input"
                className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]"
              >
                {draft.mediaGallery.length > 0 ? 'Media Caption' : 'Message Text'}
              </label>
              <span className="text-[10px] text-[var(--fg-muted)]">
                {draft.caption.length}/{draft.mediaGallery.length > 0 ? 1024 : maxChars}
              </span>
            </div>
            <textarea
              id="tg-caption-input"
              rows={3}
              value={draft.caption}
              onChange={(e) => onChangeDraft((prev) => ({ ...prev, caption: e.target.value }))}
              placeholder="Write your Telegram channel post or message..."
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--fg-ink)] outline-none focus:border-[#229ED9]"
            />
          </div>

          <SharedMediaGallery
            platform="telegram"
            mediaGallery={draft.mediaGallery}
            sharedOriginals={sharedOriginals}
            mediaEdits={draft.mediaEdits}
            isUploading={isUploading}
            uploadingCount={uploadingCount}
            mediaError={mediaError}
            maxItems={PLATFORM_MAX_MEDIA.telegram}
            acceptAttr={acceptAttr}
            helperText="Up to 5 shared images (or video, document, or audio). Captions with media are limited to 1,024 chars by Telegram."
            onUploadFiles={onUploadFiles}
            onOpenEditor={onOpenEditor}
            onRemoveItem={onRemoveMedia}
            onMoveItem={onMoveMedia}
            onImportFromSharedOriginal={onImportSharedMedia}
          />
        </div>
      )}

      {(validationErrors.length > 0 || validationWarnings.length > 0) && (
        <div className="space-y-1.5">
          {validationErrors.map((err) => (
            <p
              key={err}
              role="alert"
              className="flex items-start gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-medium text-red-700 dark:text-red-300"
            >
              <AlertCircle size={13} className="mt-0.5 shrink-0" />
              <span>{err}</span>
            </p>
          ))}
          {validationWarnings.map((warn) => (
            <p
              key={warn}
              className="flex items-start gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300"
            >
              <CheckCircle2 size={13} className="mt-0.5 shrink-0" />
              <span>{warn}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
