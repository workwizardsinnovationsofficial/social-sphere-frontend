import { AlertTriangle, ExternalLink, Loader2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { DeletePublicationMode } from '../../types/api';
import type { SocialPlatform } from '../../types';
import { Modal } from '../ui/Modal';
import { PLATFORM_LABELS } from '../ui/PlatformIcon';
import { PlatformPill } from './PublicationStatusBadges';

interface PublicationDeleteModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (mode: DeletePublicationMode) => Promise<void>;
  platform: SocialPlatform;
  accountDisplayName?: string | null;
  accountUsername?: string | null;
  caption?: string;
  externalPostId?: string | null;
  externalPostUrl?: string | null;
  deletionSupported: boolean;
  accountDisconnected: boolean;
  alreadyDeletedFromProvider: boolean;
}

export function PublicationDeleteModal({
  open,
  onClose,
  onConfirm,
  platform,
  accountDisplayName,
  accountUsername,
  caption,
  externalPostId,
  externalPostUrl,
  deletionSupported,
  accountDisconnected,
  alreadyDeletedFromProvider,
}: PublicationDeleteModalProps) {
  const canDeleteSocial = deletionSupported && !accountDisconnected && !alreadyDeletedFromProvider;
  const [selectedMode, setSelectedMode] = useState<DeletePublicationMode>(
    canDeleteSocial ? 'delete_from_social' : 'remove_from_history',
  );
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!confirmed || submitting) return;
    setSubmitting(true);
    try {
      await onConfirm(selectedMode);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Delete Publication" maxWidthClass="max-w-lg">
      <div className="space-y-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <PlatformPill platform={platform} />
            <span className="font-semibold text-[var(--fg-ink)]">
              {accountDisplayName || PLATFORM_LABELS[platform]}
            </span>
            {accountUsername && (
              <span className="text-[var(--fg-muted)]">@{accountUsername.replace(/^@/, '')}</span>
            )}
          </div>
          {caption && (
            <p className="mt-2 line-clamp-2 text-[var(--fg-ink)]">{caption}</p>
          )}
          {externalPostId && (
            <p className="mt-1 text-[10px] text-[var(--fg-muted)]">Publication ID: {externalPostId}</p>
          )}
        </div>

        <div className="space-y-2.5">
          {/* Option 1: Delete from social media */}
          <label
            className={`block rounded-xl border p-3 transition ${
              !canDeleteSocial
                ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 opacity-75'
                : selectedMode === 'delete_from_social'
                  ? 'cursor-pointer border-red-500/60 bg-red-500/10'
                  : 'cursor-pointer border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <input
                type="radio"
                name="deleteMode"
                value="delete_from_social"
                disabled={!canDeleteSocial}
                checked={selectedMode === 'delete_from_social'}
                onChange={() => setSelectedMode('delete_from_social')}
                className="mt-1"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-bold text-[var(--fg-ink)]">
                  Delete from {PLATFORM_LABELS[platform]}
                </p>
                {canDeleteSocial ? (
                  <p className="text-[11px] leading-relaxed text-[var(--fg-muted)]">
                    Permanently deletes this single publication on {PLATFORM_LABELS[platform]} via the official API while preserving other accounts in multi-platform posts.
                  </p>
                ) : alreadyDeletedFromProvider ? (
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    This post is already marked deleted on {PLATFORM_LABELS[platform]}.
                  </p>
                ) : accountDisconnected ? (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300">
                    Account disconnected. Reconnect this account to delete directly from social media, or remove only from SocialSphere History.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      {PLATFORM_LABELS[platform]} does not support deleting published posts through its official API. Manual deletion on {PLATFORM_LABELS[platform]} is required.
                    </p>
                    {externalPostUrl && (
                      <a
                        href={externalPostUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)]"
                      >
                        <span>Open Original Post</span>
                        <ExternalLink size={11} />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </label>

          {/* Option 2: Remove from SocialSphere History only */}
          <label
            className={`block cursor-pointer rounded-xl border p-3 transition ${
              selectedMode === 'remove_from_history'
                ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <input
                type="radio"
                name="deleteMode"
                value="remove_from_history"
                checked={selectedMode === 'remove_from_history'}
                onChange={() => setSelectedMode('remove_from_history')}
                className="mt-1"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-bold text-[var(--fg-ink)]">
                  Remove from SocialSphere History only
                </p>
                <p className="text-[11px] leading-relaxed text-[var(--fg-muted)]">
                  Removes this destination record from your SocialSphere History view only. The live post on {PLATFORM_LABELS[platform]} will not be touched.
                </p>
              </div>
            </div>
          </label>
        </div>

        <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2.5 text-xs">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="mt-0.5"
          />
          <span className="text-[11px] text-[var(--fg-ink)]">
            {selectedMode === 'delete_from_social'
              ? `I confirm I want to permanently delete this publication on ${PLATFORM_LABELS[platform]} for this account only.`
              : 'I confirm I want to remove this record from SocialSphere History.'}
          </span>
        </label>

        {selectedMode === 'delete_from_social' && (
          <div className="flex items-start gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-[11px] text-red-700 dark:text-red-300">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            <span>Deleting from social media is permanent and only updates status after confirmed API success.</span>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[var(--border-strong)] px-4 text-xs font-semibold text-[var(--fg-ink)] hover:bg-[var(--surface-hover)] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!confirmed || submitting}
            onClick={() => void handleSubmit()}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold disabled:opacity-45 ${
              selectedMode === 'delete_from_social'
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-[var(--accent)] text-[#1B1B1B] hover:opacity-95'
            }`}
          >
            {submitting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
            <span>
              {submitting
                ? 'Processing...'
                : selectedMode === 'delete_from_social'
                  ? `Delete from ${PLATFORM_LABELS[platform]}`
                  : 'Remove from History'}
            </span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
