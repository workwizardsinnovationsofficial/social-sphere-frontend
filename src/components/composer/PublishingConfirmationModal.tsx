import { AlertTriangle, CalendarClock, CheckCircle2, Film, Send, Trash2 } from 'lucide-react';
import type {
  PlatformVariantDraft,
  PublishablePlatform,
  SocialAccount,
} from '../../types';
import { Modal } from '../ui/Modal';
import { PLATFORM_LABELS, PlatformIcon } from '../ui/PlatformIcon';
import { formatIstDate, formatIstTime12h, istInputsToUtcIso } from '../../utils/istTime';
import { validatePlatformDraft } from './composerUtils';

export interface PublishingConfirmationModalProps {
  open: boolean;
  onClose: () => void;
  selectedAccounts: SocialAccount[];
  platformDrafts: Record<PublishablePlatform, PlatformVariantDraft>;
  publishMode: 'now' | 'schedule';
  scheduleDateIst: string;
  scheduleTimeIst: string;
  isSubmitting: boolean;
  onDeselectAccount: (accountId: string) => void;
  onConfirm: () => void;
}

export function PublishingConfirmationModal({
  open,
  onClose,
  selectedAccounts,
  platformDrafts,
  publishMode,
  scheduleDateIst,
  scheduleTimeIst,
  isSubmitting,
  onDeselectAccount,
  onConfirm,
}: PublishingConfirmationModalProps) {
  const scheduledUtcIso =
    publishMode === 'schedule' ? istInputsToUtcIso(scheduleDateIst, scheduleTimeIst) : null;

  const accountRows = selectedAccounts.map((account) => {
    const plat = account.platform as PublishablePlatform;
    const draft = platformDrafts[plat];
    const validation = validatePlatformDraft(plat, draft, [account]);
    const caps = account.accountCapabilities;
    const isLinkedInOrg = caps?.account_type === 'linkedin_organization';
    const capBlocked: string[] =
      caps && !caps.can_publish
        ? plat === 'linkedin' && !isLinkedInOrg
          ? caps.missing_permissions?.includes('w_member_social')
            ? ['Personal LinkedIn profile publishing requires w_member_social permission. Reconnect LinkedIn to grant it.']
            : caps.notes?.length
              ? caps.notes
              : [`LinkedIn profile ${caps.eligibility_status.replace(/_/g, ' ')}.`]
          : plat === 'linkedin' && isLinkedInOrg
            ? [
                caps.notes?.[0] ||
                  'LinkedIn organization page publishing requires Community Management API approval and admin role on the organization.',
              ]
            : caps.notes?.length
              ? caps.notes
              : [`Account ${caps.eligibility_status.replace(/_/g, ' ')}.`]
        : [];
    const errors = [...capBlocked, ...validation.errors];
    const firstMedia = draft.mediaGallery[0];
    const firstEdit = firstMedia ? draft.mediaEdits[firstMedia.id] : undefined;
    const aspectLabel =
      firstEdit?.aspectRatio && firstEdit.aspectRatio !== 'original'
        ? firstEdit.aspectRatio
        : firstMedia?.aspectRatio ||
          (firstMedia?.width && firstMedia?.height
            ? `${firstMedia.width}×${firstMedia.height}`
            : 'Original');

    const visibilityLabel =
      plat === 'youtube'
        ? draft.privacyStatus || 'unselected'
        : plat === 'linkedin'
          ? draft.visibility || 'PUBLIC'
          : plat === 'x'
            ? `Replies: ${draft.replySettings || 'everyone'}`
            : plat === 'whatsapp'
              ? `Recipient: ${draft.recipientPhone || 'Missing'}${draft.contentType === 'template' ? ` · Template: ${draft.templateName || 'Unset'}` : ''}`
              : plat === 'telegram'
                ? `Format: ${draft.parseMode || 'Plain text'}`
                : plat === 'pinterest'
                  ? draft.boardId
                ? `Board selected`
                : 'No board'
              : 'Default';

    return {
      account,
      plat,
      draft,
      errors,
      warnings: validation.warnings,
      firstMedia,
      aspectLabel,
      visibilityLabel,
    };
  });

  const totalErrors = accountRows.reduce((sum, r) => sum + r.errors.length, 0);
  const canSubmit = accountRows.length > 0 && totalErrors === 0 && !isSubmitting;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Confirm Multi-Platform Publication"
      subtitle={`Review exact destination settings, media ratios, and accounts (${accountRows.length} destination${accountRows.length === 1 ? '' : 's'})`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        {publishMode === 'schedule' && scheduledUtcIso && (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--fg-ink)]">
            <CalendarClock size={15} className="text-[var(--accent)]" />
            <span>
              Scheduled for{' '}
              <strong>
                {formatIstDate(scheduledUtcIso)} at {formatIstTime12h(scheduledUtcIso)} IST
              </strong>
            </span>
          </div>
        )}

        {accountRows.length === 0 ? (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
            No publishing accounts remain selected. Select at least one account to continue.
          </div>
        ) : (
          <div className="max-h-[55vh] space-y-2.5 overflow-y-auto pr-1">
            {accountRows.map(
              ({
                account,
                plat,
                draft,
                errors,
                warnings,
                firstMedia,
                aspectLabel,
                visibilityLabel,
              }) => {
                const hasError = errors.length > 0;
                const mediaCount = draft.mediaGallery.length;
                const displayText =
                  draft.title?.trim() || draft.caption?.trim() || '(No caption / title)';

                return (
                  <div
                    key={account.id}
                    className={`rounded-xl border p-3 ${
                      hasError
                        ? 'border-red-500/50 bg-red-500/5'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        {/* Media thumbnail */}
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]">
                          {firstMedia ? (
                            firstMedia.type === 'video' ? (
                              firstMedia.thumbnailUrl ? (
                                <img
                                  src={firstMedia.thumbnailUrl}
                                  alt="Media thumbnail"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <Film size={18} className="text-[var(--fg-muted)]" />
                              )
                            ) : (
                              <img
                                src={firstMedia.previewUrl || firstMedia.thumbnailUrl || ''}
                                alt="Media preview"
                                className="h-full w-full object-cover"
                              />
                            )
                          ) : (
                            <PlatformIcon platform={plat} size={18} />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <PlatformIcon platform={plat} size={14} />
                            <span className="text-xs font-semibold text-[var(--fg-ink)]">
                              {PLATFORM_LABELS[plat]}
                            </span>
                            <span className="text-xs text-[var(--fg-muted)]">
                              @{account.username}
                            </span>
                            <span className="rounded bg-[var(--surface-card)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--fg-ink)]">
                              {draft.contentType.replace('_', ' ')}
                            </span>
                            {mediaCount > 0 && (
                              <span className="rounded bg-[var(--surface-card)] px-1.5 py-0.5 text-[10px] text-[var(--fg-muted)]">
                                {mediaCount} media • Ratio: {aspectLabel}
                              </span>
                            )}
                            <span className="rounded bg-[var(--surface-card)] px-1.5 py-0.5 text-[10px] text-[var(--fg-muted)]">
                              {visibilityLabel}
                            </span>
                          </div>

                          <p className="line-clamp-2 text-[11px] text-[var(--fg-muted)]">
                            {displayText}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {hasError ? (
                          <button
                            type="button"
                            onClick={() => onDeselectAccount(account.id)}
                            title="Remove this destination to fix or proceed without it"
                            className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-2 py-1 text-[11px] font-semibold text-red-600 transition hover:bg-red-500/10 dark:text-red-400"
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 size={13} /> Ready
                          </span>
                        )}
                      </div>
                    </div>

                    {errors.map((err, i) => (
                      <div
                        key={`conf-err-${i}`}
                        className="mt-2 flex items-start gap-1.5 rounded-lg bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400"
                      >
                        <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                        <span>{err}</span>
                      </div>
                    ))}
                    {warnings.map((warn, i) => (
                      <div
                        key={`conf-warn-${i}`}
                        className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-700 dark:text-amber-300"
                      >
                        <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                        <span>{warn}</span>
                      </div>
                    ))}
                  </div>
                );
              },
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
          <div className="text-xs text-[var(--fg-muted)]">
            {totalErrors > 0 ? (
              <span className="font-semibold text-red-600 dark:text-red-400">
                Resolve {totalErrors} validation issue{totalErrors === 1 ? '' : 's'} or remove the affected account before confirming.
              </span>
            ) : (
              <span>
                Only the {accountRows.length} selected destination{accountRows.length === 1 ? '' : 's'} above will receive this publication.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--fg-muted)] transition hover:text-[var(--fg-ink)]"
            >
              Back to Editor
            </button>
            <button
              type="button"
              disabled={!canSubmit}
              onClick={onConfirm}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[#1B1B1B] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {publishMode === 'schedule' ? <CalendarClock size={14} /> : <Send size={14} />}
              {isSubmitting
                ? 'Submitting...'
                : publishMode === 'schedule'
                  ? `Schedule for ${accountRows.length} account${accountRows.length === 1 ? '' : 's'}`
                  : `Publish to ${accountRows.length} account${accountRows.length === 1 ? '' : 's'}`}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
