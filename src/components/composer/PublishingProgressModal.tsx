import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  Loader2,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import type { PublishablePlatform, SocialAccount } from '../../types';
import type { PublishJobOut, PublishStatusResponse } from '../../types/api';
import { formatIstTime12h } from '../../utils/istTime';
import { Modal } from '../ui/Modal';
import { PLATFORM_BRAND_COLORS, PLATFORM_LABELS, PlatformIcon } from '../ui/PlatformIcon';
import { SocialAvatar } from '../ui/SocialAvatar';

export interface PublishingProgressModalProps {
  open: boolean;
  onClose: () => void;
  onViewHistory: () => void;
  publishStatus: PublishStatusResponse | null;
  accounts: SocialAccount[];
  retryingJobId: string | null;
  onRetryJob: (job: PublishJobOut) => void;
}

function getJobStatusMeta(status: PublishJobOut['status']): {
  label: string;
  toneClass: string;
  isActive: boolean;
} {
  switch (status) {
    case 'published':
      return {
        label: 'Published',
        toneClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
        isActive: false,
      };
    case 'uploading_media':
      return {
        label: 'Uploading',
        toneClass: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
        isActive: true,
      };
    case 'processing':
      return {
        label: 'Processing',
        toneClass: 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
        isActive: true,
      };
    case 'publishing':
      return {
        label: 'Publishing',
        toneClass: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
        isActive: true,
      };
    case 'retrying':
      return {
        label: 'Retrying',
        toneClass: 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
        isActive: true,
      };
    case 'queued':
    case 'pending':
      return {
        label: 'Queued',
        toneClass: 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--fg-muted)]',
        isActive: true,
      };
    case 'failed':
    case 'unknown':
      return {
        label: status === 'unknown' ? 'Needs Check' : 'Failed',
        toneClass: 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300',
        isActive: false,
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        toneClass: 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--fg-muted)]',
        isActive: false,
      };
    default:
      return {
        label: 'Skipped',
        toneClass: 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--fg-muted)]',
        isActive: false,
      };
  }
}

export function PublishingProgressModal({
  open,
  onClose,
  onViewHistory,
  publishStatus,
  accounts,
  retryingJobId,
  onRetryJob,
}: PublishingProgressModalProps) {
  if (!publishStatus) return null;

  const jobs = publishStatus.jobs.filter((j) => j.status !== 'skipped');
  const publishedCount = jobs.filter((j) => j.status === 'published').length;
  const processingCount = jobs.filter((j) =>
    ['pending', 'queued', 'uploading_media', 'processing', 'publishing', 'retrying'].includes(
      j.status,
    ),
  ).length;
  const failedCount = jobs.filter((j) => j.status === 'failed' || j.status === 'unknown').length;
  const completedTerminalCount = publishedCount + failedCount + jobs.filter((j) => j.status === 'cancelled').length;

  const titleText =
    processingCount > 0
      ? 'Publishing in Progress'
      : failedCount > 0 && publishedCount > 0
        ? 'Partially Published'
        : failedCount > 0
          ? 'Publishing Failed'
          : 'Publishing Completed';

  const subtitleText =
    processingCount > 0
      ? 'You can close this window or switch pages while background publishing and provider verification continue.'
      : 'All selected destination accounts have finished processing.';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={titleText}
      subtitle={subtitleText}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Live Counter Summary */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5">
            <p className="text-[11px] font-medium text-[var(--fg-muted)]">Completed</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-[var(--fg-ink)]">
              {completedTerminalCount}/{jobs.length}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-2.5">
            <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              Published
            </p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {publishedCount}
            </p>
          </div>
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-2.5">
            <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
              Processing
            </p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-amber-800 dark:text-amber-300">
              {processingCount}
            </p>
          </div>
          <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-2.5">
            <p className="text-[11px] font-medium text-red-700 dark:text-red-300">Failed</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-red-700 dark:text-red-300">
              {failedCount}
            </p>
          </div>
        </div>

        {/* Account Rows */}
        <div className="max-h-[52vh] space-y-2.5 overflow-y-auto pr-0.5">
          {jobs.map((job) => {
            const acct = accounts.find((a) => a.id === job.social_account_id);
            const plat = job.platform as PublishablePlatform;
            const brand = PLATFORM_BRAND_COLORS[plat];
            const meta = getJobStatusMeta(job.status);
            const avatarUrl = job.account_profile_image_url || acct?.profileImageUrl || null;
            const displayName =
              job.account_display_name || acct?.accountName || PLATFORM_LABELS[plat];
            const username = (job.account_username || acct?.username || '').replace(/^@/, '');
            const hasRealUploadPct =
              typeof job.upload_progress_pct === 'number' &&
              job.upload_progress_pct >= 0 &&
              (job.status === 'uploading_media' ||
                (job.status === 'processing' && job.upload_progress_pct === 100));

            const isWhatsApp = job.platform === 'whatsapp';
            const statusCopy =
              job.error_message ||
              job.status_message ||
              (job.status === 'published'
                ? isWhatsApp
                  ? 'Accepted by WhatsApp Cloud API (delivery & read status update via webhook).'
                  : 'Published and confirmed by provider.'
                : job.status === 'processing'
                  ? `Uploaded. Waiting for ${PLATFORM_LABELS[plat]} processing confirmation...`
                  : job.status === 'uploading_media'
                    ? `Uploading media to ${PLATFORM_LABELS[plat]}...`
                    : job.status === 'queued' || job.status === 'pending'
                      ? 'Queued for background worker...'
                      : `Status: ${meta.label}`);

            return (
              <div
                key={job.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2.5">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    {/* Profile avatar + platform badge */}
                    <div className="relative shrink-0">
                      <SocialAvatar
                        src={avatarUrl}
                        alt={displayName}
                        className="h-10 w-10 rounded-full border border-[var(--border-subtle)] object-cover"
                        fallback={
                          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] text-xs font-bold text-[var(--fg-ink)]">
                            {displayName.slice(0, 2).toUpperCase()}
                          </div>
                        }
                      />
                      <span
                        className="absolute -right-1 -bottom-1 inline-flex h-5 w-5 items-center justify-center rounded-full border border-[var(--bg-canvas)] shadow-sm"
                        style={{ backgroundColor: brand.bg, color: brand.fg }}
                      >
                        <PlatformIcon platform={plat} size={11} variant="glyph" />
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-[var(--fg-ink)]">
                          {displayName}
                        </span>
                        {username && (
                          <span className="truncate text-[11px] text-[var(--fg-muted)]">
                            @{username}
                          </span>
                        )}
                        {(job.content_type || job.post_format) && (
                          <span className="rounded bg-[var(--surface-card)] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[var(--fg-muted)]">
                            {String(job.content_type || job.post_format).replace(/_/g, ' ')}
                          </span>
                        )}
                        {job.provider_visibility_status && (
                          <span className="rounded bg-[var(--surface-card)] px-1.5 py-0.5 text-[9px] font-semibold capitalize text-[var(--fg-muted)]">
                            {job.provider_visibility_status}
                          </span>
                        )}
                      </div>

                      <p
                        className={`mt-1 text-[11px] leading-snug ${
                          job.status === 'failed' || job.status === 'unknown'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-[var(--fg-muted)]'
                        }`}
                      >
                        {statusCopy}
                      </p>

                      {/* Real upload progress percentage bar ONLY when tracked */}
                      {hasRealUploadPct && (
                        <div className="mt-2 space-y-1">
                          <div className="flex items-center justify-between text-[10px] font-semibold text-[var(--fg-muted)]">
                            <span className="inline-flex items-center gap-1">
                              <UploadCloud size={11} />
                              {job.upload_progress_pct === 100
                                ? 'Media transfer complete'
                                : 'Uploading media'}
                            </span>
                            <span className="tabular-nums">{job.upload_progress_pct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-card)]">
                            <div
                              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                              style={{ width: `${Math.min(100, Math.max(0, job.upload_progress_pct ?? 0))}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Timeline timestamps in IST */}
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-[var(--fg-muted)]">
                        {job.requested_at && (
                          <span>Requested: {formatIstTime12h(job.requested_at)} IST</span>
                        )}
                        {job.upload_completed_at && (
                          <span>Uploaded: {formatIstTime12h(job.upload_completed_at)} IST</span>
                        )}
                        {job.status === 'published' && job.published_at && (
                          <span>Published: {formatIstTime12h(job.published_at)} IST</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Status Pill + Actions */}
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${meta.toneClass}`}
                    >
                      {meta.isActive ? (
                        <Loader2 size={10} className="animate-spin" />
                      ) : job.status === 'published' ? (
                        <CheckCircle2 size={10} />
                      ) : job.status === 'failed' || job.status === 'unknown' ? (
                        <AlertCircle size={10} />
                      ) : (
                        <Clock size={10} />
                      )}
                      <span>{job.platform === 'whatsapp' && job.status === 'published' ? 'Accepted' : meta.label}</span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      {job.status === 'published' && job.external_post_url && (
                        <a
                          href={job.external_post_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg-ink)] transition hover:border-[var(--accent)]"
                        >
                          <span>View Post</span>
                          <ExternalLink size={11} />
                        </a>
                      )}
                      {job.status === 'failed' && (
                        <button
                          type="button"
                          disabled={retryingJobId === job.id}
                          onClick={() => onRetryJob(job)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-700 transition hover:bg-red-500/20 disabled:opacity-50 dark:text-red-300"
                        >
                          <RefreshCw
                            size={11}
                            className={retryingJobId === job.id ? 'animate-spin' : ''}
                          />
                          <span>Retry</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
          <button
            type="button"
            onClick={onViewHistory}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-xs font-semibold text-[var(--fg-ink)] transition hover:border-[var(--accent)]"
          >
            <History size={13} />
            <span>Open History</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-9 items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-xs font-bold text-[#1B1B1B] transition hover:brightness-95"
          >
            {processingCount > 0 ? 'Continue in Background' : 'Done'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
