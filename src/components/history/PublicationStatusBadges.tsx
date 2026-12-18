import type { SocialPlatform } from '../../types';
import { PLATFORM_BRAND_COLORS, PLATFORM_LABELS, PlatformIcon } from '../ui/PlatformIcon';

function getPublicationStatusMeta(status?: string | null): {
  label: string;
  toneClass: string;
} {
  switch (status) {
    case 'deleted_externally':
      return {
        label: 'Deleted externally',
        toneClass: 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300',
      };
    case 'deleted_through_socialsphere':
      return {
        label: 'Deleted through SocialSphere',
        toneClass: 'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300',
      };
    case 'account_disconnected':
      return {
        label: 'Account disconnected',
        toneClass: 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
      };
    case 'permission_required':
      return {
        label: 'Permission required',
        toneClass: 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
      };
    case 'status_unavailable':
      return {
        label: 'Status unavailable',
        toneClass: 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-muted)]',
      };
    case 'publication_inaccessible':
      return {
        label: 'Publication inaccessible',
        toneClass: 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300',
      };
    case 'synchronization_failed':
      return {
        label: 'Synchronization failed',
        toneClass: 'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300',
      };
    default:
      return {
        label: 'Published',
        toneClass: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
      };
  }
}

function getAnalyticsSyncStatusMeta(status?: string | null): {
  label: string;
  toneClass: string;
} {
  switch (status) {
    case 'synced':
      return {
        label: 'Synced',
        toneClass: 'border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
      };
    case 'processing':
      return {
        label: 'Processing',
        toneClass: 'border-sky-500/35 text-sky-700 dark:text-sky-300',
      };
    case 'stale':
      return {
        label: 'Stale cache',
        toneClass: 'border-amber-500/35 text-amber-800 dark:text-amber-300',
      };
    case 'account_disconnected':
      return {
        label: 'Account disconnected',
        toneClass: 'border-amber-500/35 text-amber-800 dark:text-amber-300',
      };
    case 'permission_required':
      return {
        label: 'Permission required',
        toneClass: 'border-amber-500/35 text-amber-800 dark:text-amber-300',
      };
    case 'unsupported':
      return {
        label: 'Not supported',
        toneClass: 'border-[var(--border-subtle)] text-[var(--fg-muted)]',
      };
    case 'failed':
      return {
        label: 'Sync failed',
        toneClass: 'border-red-500/35 text-red-700 dark:text-red-300',
      };
    case 'unavailable':
      return {
        label: 'Unavailable',
        toneClass: 'border-[var(--border-subtle)] text-[var(--fg-muted)]',
      };
    default:
      return {
        label: 'Never synced',
        toneClass: 'border-[var(--border-subtle)] text-[var(--fg-muted)]',
      };
  }
}

export function PlatformPill({ platform }: { platform: SocialPlatform }) {
  const brand = PLATFORM_BRAND_COLORS[platform];
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
      style={{
        backgroundColor: brand.bg,
        color: brand.fg,
        border: `1px solid ${brand.border}`,
      }}
    >
      <PlatformIcon platform={platform} size={11} variant="glyph" />
      <span>{PLATFORM_LABELS[platform]}</span>
    </span>
  );
}

export function PublicationStatusBadge({ status }: { status?: string | null }) {
  const meta = getPublicationStatusMeta(status);
  return (
    <span className={`rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase ${meta.toneClass}`}>
      {meta.label}
    </span>
  );
}

export function AnalyticsSyncBadge({ status }: { status?: string | null }) {
  if (!status) return null;
  const meta = getAnalyticsSyncStatusMeta(status);
  return (
    <span className={`rounded-full border bg-[var(--bg-canvas)] px-2 py-0.5 text-[9px] font-semibold uppercase ${meta.toneClass}`}>
      Sync: {meta.label}
    </span>
  );
}

export function ProviderStatusBadge({
  providerStatus,
  publicationStatus,
}: {
  providerStatus?: string | null;
  publicationStatus?: string | null;
}) {
  if (!providerStatus || providerStatus === publicationStatus) return null;
  if (providerStatus !== 'status_unavailable') return null;
  return (
    <span
      title="Provider read permission is unavailable; publication remains tracked as published."
      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[9px] font-medium uppercase text-[var(--fg-muted)]"
    >
      Status Unavailable
    </span>
  );
}
