import { AlertTriangle, FolderKanban, Link2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  pinterestConnectionService,
  type PinterestBoard,
  type PinterestBoardSection,
} from '../../services/connections/pinterest';
import type { MediaAttachment, PlatformVariantDraft, SocialAccount } from '../../types';
import { PLATFORM_BRAND_COLORS, PlatformIcon } from '../ui/PlatformIcon';
import { SharedMediaGallery } from './SharedMediaGallery';
import { PLATFORM_CONTENT_TYPE_OPTIONS } from './composerUtils';

interface PinterestComposerProps {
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

export function PinterestComposer({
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
}: PinterestComposerProps) {
  const brand = PLATFORM_BRAND_COLORS.pinterest;
  const ctype = draft.contentType;
  const primaryAccountId = selectedAccounts[0]?.id ?? null;

  const [boards, setBoards] = useState<PinterestBoard[]>([]);
  const [sections, setSections] = useState<PinterestBoardSection[]>([]);
  const [loadingBoards, setLoadingBoards] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);
  const [boardError, setBoardError] = useState<string | null>(null);

  const loadBoards = useCallback(async () => {
    if (!primaryAccountId) {
      setBoards([]);
      return;
    }
    setLoadingBoards(true);
    setBoardError(null);
    try {
      const list = await pinterestConnectionService.getBoards(primaryAccountId);
      setBoards(list);
    } catch (err) {
      setBoardError(err instanceof Error ? err.message : 'Unable to fetch Pinterest boards.');
      setBoards([]);
    } finally {
      setLoadingBoards(false);
    }
  }, [primaryAccountId]);

  useEffect(() => {
    void loadBoards();
  }, [loadBoards]);

  useEffect(() => {
    let active = true;
    if (!primaryAccountId || !draft.boardId) {
      setSections([]);
      return;
    }
    setLoadingSections(true);
    pinterestConnectionService
      .getBoardSections(primaryAccountId, draft.boardId)
      .then((list) => {
        if (active) setSections(list);
      })
      .catch(() => {
        if (active) setSections([]);
      })
      .finally(() => {
        if (active) setLoadingSections(false);
      });
    return () => {
      active = false;
    };
  }, [primaryAccountId, draft.boardId]);

  const acceptAttr =
    ctype === 'video_pin' ? 'video/mp4,video/quicktime' : 'image/jpeg,image/png,image/webp';

  return (
    <div className="space-y-3">
      {/* Header & Content Type Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-md"
            style={{ backgroundColor: brand.bg, color: brand.fg }}
          >
            <PlatformIcon platform="pinterest" variant="glyph" size={13} />
          </span>
          <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="Pinterest Pin type">
            {PLATFORM_CONTENT_TYPE_OPTIONS.pinterest.map((opt) => {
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
          Pinterest ({selectedAccounts.length})
        </span>
      </div>

      {validationErrors.map((err, i) => (
        <div
          key={`pin-err-${i}`}
          className="flex items-start gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400"
        >
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      ))}
      {validationWarnings.map((warn, i) => (
        <div
          key={`pin-warn-${i}`}
          className="flex items-start gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300"
        >
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          <span>{warn}</span>
        </div>
      ))}

      {/* Required Pin Media */}
      {!hideSharedInputs && (
        <SharedMediaGallery
          platform="pinterest"
          mediaGallery={draft.mediaGallery}
          sharedOriginals={sharedOriginals}
          mediaEdits={draft.mediaEdits}
          isUploading={isUploading}
          uploadingCount={uploadingCount}
          mediaError={mediaError}
          maxItems={1}
          acceptAttr={acceptAttr}
          helperText={
            ctype === 'video_pin'
              ? 'Video Pin: 4 sec – 15 min MP4/MOV. Recommended 2:3 or 9:16 vertical.'
              : 'Image Pin: Recommended 2:3 vertical crop (e.g. 1000×1500). Independent from other platforms.'
          }
          onUploadFiles={onUploadFiles}
          onOpenEditor={onOpenEditor}
          onRemoveItem={onRemoveMedia}
          onMoveItem={onMoveMedia}
          onImportFromSharedOriginal={onImportSharedMedia}
        />
      )}

      {/* Board & Section */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
              <FolderKanban size={12} /> Board *
            </label>
            {primaryAccountId && (
              <button
                type="button"
                onClick={() => void loadBoards()}
                disabled={loadingBoards}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
              >
                <RefreshCw size={10} className={loadingBoards ? 'animate-spin' : ''} />
                Refresh
              </button>
            )}
          </div>
          <select
            value={draft.boardId}
            onChange={(e) =>
              onChangeDraft((prev) => ({
                ...prev,
                boardId: e.target.value,
                boardSectionId: '',
              }))
            }
            disabled={!primaryAccountId || loadingBoards}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)] disabled:opacity-60"
          >
            <option value="">
              {!primaryAccountId
                ? 'Select a Pinterest account to load boards'
                : loadingBoards
                  ? 'Loading Pinterest boards...'
                  : boards.length === 0
                    ? 'No boards found on this account'
                    : 'Select a Pinterest board...'}
            </option>
            {boards.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} {b.privacy ? `(${b.privacy})` : ''}
              </option>
            ))}
          </select>
          {boardError && <p className="text-[10px] text-red-500">{boardError}</p>}
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
            Board Section (Optional)
          </label>
          <select
            value={draft.boardSectionId}
            onChange={(e) => onChangeDraft((prev) => ({ ...prev, boardSectionId: e.target.value }))}
            disabled={!draft.boardId || loadingSections || sections.length === 0}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)] disabled:opacity-60"
          >
            <option value="">
              {!draft.boardId
                ? 'Select a board first'
                : loadingSections
                  ? 'Loading sections...'
                  : sections.length === 0
                    ? 'No sections in this board'
                    : 'Pin to board root (no section)'}
            </option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Pin Title */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
            Pin Title
          </label>
          <span
            className={`text-[11px] ${draft.title.length > 100 ? 'text-red-500' : 'text-[var(--fg-muted)]'}`}
          >
            {draft.title.length} / 100
          </span>
        </div>
        <input
          type="text"
          value={draft.title}
          onChange={(e) => onChangeDraft((prev) => ({ ...prev, title: e.target.value }))}
          placeholder="Give your Pin a clear title..."
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
        />
      </div>

      {/* Pin Description */}
      {!hideSharedInputs && (
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
              Description
            </label>
            <span
              className={`text-[11px] ${draft.caption.length > 500 ? 'text-red-500' : 'text-[var(--fg-muted)]'}`}
            >
              {draft.caption.length} / 500
            </span>
          </div>
          <textarea
            rows={3}
            value={draft.caption}
            onChange={(e) => onChangeDraft((prev) => ({ ...prev, caption: e.target.value }))}
            placeholder="Tell people what your Pin is about..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
          />
        </div>
      )}

      {/* Destination URL & Alt Text */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
            <Link2 size={12} /> Destination Link URL
          </label>
          <input
            type="url"
            value={draft.linkUrl}
            onChange={(e) => onChangeDraft((prev) => ({ ...prev, linkUrl: e.target.value }))}
            placeholder="https://your-site.com/page"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
            Alt Text
          </label>
          <input
            type="text"
            maxLength={500}
            value={draft.altText}
            onChange={(e) => onChangeDraft((prev) => ({ ...prev, altText: e.target.value }))}
            placeholder="Explain what people can see in the Pin..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>
    </div>
  );
}
