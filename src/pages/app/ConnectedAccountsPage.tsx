import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PLATFORM_BRAND_COLORS, PlatformIcon } from '../../components/ui/PlatformIcon';
import { SocialAvatar } from '../../components/ui/SocialAvatar';
import { PLATFORM_CATALOG, PLATFORM_ORDER } from '../../data/platformCatalog';
import { useSocialAccountActions } from '../../hooks/useSocialAccountActions';
import { useAccountStore } from '../../store/accountStore';
import { useAuthStore } from '../../store/authStore';
import type { SocialAccount, SocialPlatform } from '../../types';
import { formatIstDateTime } from '../../utils/istTime';
import { subscribeSocialConnectResult } from '../../utils/oauthPopup';
import { formatSocialAccountMeta } from '../../utils/socialAccountDisplay';

export function ConnectedAccountsPage() {
  const session = useAuthStore((s) => s.session);
  const { accounts, loading, syncAll } = useAccountStore();

  const [platformFilter, setPlatformFilter] = useState<'all' | SocialPlatform>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionInfo, setActionInfo] = useState<string | null>(null);
  const [expandedScopesId, setExpandedScopesId] = useState<string | null>(null);
  const [disconnectTarget, setDisconnectTarget] = useState<SocialAccount | null>(null);
  const cleanupPopupWatcherRef = useRef<(() => void) | null>(null);

  const handleRefresh = useCallback(async () => {
    await syncAll();
  }, [syncAll]);

  const { busyAccountId, clearBusy, handleValidate, handleReconnect, handleDisconnect } =
    useSocialAccountActions({
      onRefreshAccounts: handleRefresh,
      onError: setActionError,
      onInfo: setActionInfo,
      cleanupPopupWatcherRef,
    });

  useEffect(() => {
    void syncAll();
  }, [syncAll, session?.isVerified]);

  useEffect(() => {
    return () => {
      cleanupPopupWatcherRef.current?.();
      cleanupPopupWatcherRef.current = null;
    };
  }, []);

  useEffect(() => {
    return subscribeSocialConnectResult((payload) => {
      cleanupPopupWatcherRef.current?.();
      cleanupPopupWatcherRef.current = null;
      clearBusy();
      void syncAll();
      if (payload.ok) {
        const label =
          PLATFORM_CATALOG[payload.provider as SocialPlatform]?.label ?? payload.provider;
        setActionError(null);
        setActionInfo(`${label} account updated successfully.`);
      } else {
        setActionInfo(null);
        setActionError(payload.error || 'Unable to update social account connection.');
      }
    });
  }, [clearBusy, syncAll]);

  const connectedAccounts = useMemo(
    () => accounts.filter((acc) => acc.connected),
    [accounts],
  );

  const platformCounts = useMemo(() => {
    const counts = new Map<SocialPlatform, number>();
    for (const acc of connectedAccounts) {
      counts.set(acc.platform, (counts.get(acc.platform) ?? 0) + 1);
    }
    return counts;
  }, [connectedAccounts]);

  const activePlatforms = useMemo(
    () => PLATFORM_ORDER.filter((p) => (platformCounts.get(p) ?? 0) > 0),
    [platformCounts],
  );

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return connectedAccounts.filter((acc) => {
      if (platformFilter !== 'all' && acc.platform !== platformFilter) {
        return false;
      }
      if (!q) return true;
      const meta = formatSocialAccountMeta(acc);
      return (
        acc.accountName.toLowerCase().includes(q) ||
        acc.username.toLowerCase().includes(q) ||
        meta.platformLabel.toLowerCase().includes(q) ||
        meta.accountTypeLabel.toLowerCase().includes(q)
      );
    });
  }, [connectedAccounts, platformFilter, searchQuery]);

  const publishingReadyCount = connectedAccounts.filter((a) => a.canPublish).length;

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-1">
          <Link
            to="/app/connects"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-muted)] transition hover:text-[var(--fg-ink)]"
          >
            <ArrowLeft size={13} />
            Back to Platforms
          </Link>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            All Connected Social Accounts
          </h1>
          <p className="text-xs text-[var(--fg-muted)]">
            View, validate, reconnect, or disconnect every connected account across all platforms at
            once.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleRefresh()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 text-xs font-semibold text-[var(--fg-ink)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] disabled:opacity-60 dark:border-white/10 dark:bg-[#222224]"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <Link
            to="/app/connects"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90"
          >
            <Plus size={14} />
            Connect Platform
          </Link>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 sm:p-4 dark:border-white/10 dark:bg-[#222224]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            Connected Accounts
          </p>
          <p className="mt-1 text-2xl font-bold text-[var(--fg-ink)]">
            {connectedAccounts.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 sm:p-4 dark:border-white/10 dark:bg-[#222224]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            Active Platforms
          </p>
          <p className="mt-1 text-2xl font-bold text-[var(--fg-ink)]">{activePlatforms.length}</p>
        </div>
        <div className="col-span-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 sm:col-span-1 sm:p-4 dark:border-white/10 dark:bg-[#222224]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            Publishing Enabled
          </p>
          <p className="mt-1 text-2xl font-bold text-[var(--accent)]">{publishingReadyCount}</p>
        </div>
      </div>

      {/* Feedback Alerts */}
      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300"
        >
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}
      {actionInfo && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 text-xs text-[var(--fg-ink)]"
        >
          <CheckCircle2 size={15} className="shrink-0 text-[var(--accent)]" />
          <span>{actionInfo}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      {connectedAccounts.length > 0 && (
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlatformFilter('all')}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                platformFilter === 'all'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)] dark:border-white/10 dark:bg-[#222224]'
              }`}
            >
              All ({connectedAccounts.length})
            </button>
            {activePlatforms.map((plat) => {
              const label = PLATFORM_CATALOG[plat].label;
              const count = platformCounts.get(plat) ?? 0;
              const active = platformFilter === plat;
              return (
                <button
                  key={plat}
                  type="button"
                  onClick={() => setPlatformFilter(plat)}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)] dark:border-white/10 dark:bg-[#222224]'
                  }`}
                >
                  <PlatformIcon platform={plat} size={13} />
                  {label} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--fg-subtle)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search accounts or handles..."
              className="min-h-9 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] pr-3 pl-8 text-xs text-[var(--fg-ink)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--accent)] focus:outline-none dark:border-white/10 dark:bg-[#222224]"
            />
          </div>
        </div>
      )}

      {/* Account Cards Grid */}
      {connectedAccounts.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-8 text-center dark:border-white/10 dark:bg-[#222224]">
          <p className="text-sm font-semibold text-[var(--fg-ink)]">
            No social accounts connected yet
          </p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Connect Instagram, Facebook, YouTube, X, Telegram, or WhatsApp to manage them here.
          </p>
          <Link
            to="/app/connects"
            className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90"
          >
            <Plus size={14} />
            Go to Connects
          </Link>
        </div>
      ) : filteredAccounts.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 text-center text-xs text-[var(--fg-muted)] dark:border-white/10 dark:bg-[#222224]">
          No connected accounts match your current filter.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredAccounts.map((acc) => {
            const meta = formatSocialAccountMeta(acc);
            const brand = PLATFORM_BRAND_COLORS[acc.platform];
            const isBusy = busyAccountId === acc.id;
            const scopesExpanded = expandedScopesId === acc.id;
            const hasIssue =
              Boolean(acc.lastError) ||
              (acc.backendStatus && acc.backendStatus !== 'connected');

            return (
              <article
                key={acc.id}
                className="flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 transition hover:border-[var(--border-strong)] dark:border-white/10 dark:bg-[#222224] dark:hover:border-white/25"
              >
                <div className="min-w-0 space-y-3">
                  {/* Platform Strip & Status */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
                        style={{
                          backgroundColor: brand.bg,
                          borderColor: brand.border,
                          color: brand.fg,
                        }}
                      >
                        <PlatformIcon platform={acc.platform} variant="glyph" size={14} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[var(--fg-ink)]">
                          {meta.platformLabel}
                        </p>
                        <p className="truncate text-[10px] text-[var(--fg-muted)]">
                          {meta.accountTypeLabel}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        hasIssue
                          ? 'bg-amber-500/15 text-amber-500'
                          : 'bg-emerald-500/10 text-emerald-500'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          hasIssue ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                      />
                      {acc.backendStatus && acc.backendStatus !== 'connected'
                        ? acc.backendStatus
                        : 'Connected'}
                    </span>
                  </div>

                  {/* Account Identity */}
                  <div className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 dark:border-white/10 dark:bg-black/20">
                    <SocialAvatar
                      src={acc.profileImageUrl}
                      alt={acc.accountName}
                      className="h-10 w-10 shrink-0 rounded-full object-cover"
                      fallback={
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--fg-ink)]">
                          {meta.initials}
                        </span>
                      }
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[var(--fg-ink)]">
                        {acc.accountName}
                      </p>
                      {meta.showHandle && (
                        <p className="truncate text-xs text-[var(--fg-muted)]">
                          {meta.displayHandle}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Account Details */}
                  <dl className="space-y-2 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="flex items-center gap-1.5 text-[var(--fg-muted)]">
                        <Clock size={12} />
                        Last Synced (IST)
                      </dt>
                      <dd className="text-right font-medium text-[var(--fg-ink)]">
                        {acc.lastSyncedAt ? formatIstDateTime(acc.lastSyncedAt) : '—'}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <dt className="flex items-center gap-1.5 text-[var(--fg-muted)]">
                        <KeyRound size={12} />
                        Token Validity
                      </dt>
                      <dd className="text-right font-medium text-[var(--fg-ink)]">
                        {acc.tokenExpiresAt
                          ? formatIstDateTime(acc.tokenExpiresAt)
                          : 'Active / Long-lived'}
                      </dd>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <dt className="text-[var(--fg-muted)]">Capabilities</dt>
                      <dd className="flex flex-wrap justify-end gap-1">
                        {acc.canPublish && (
                          <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--fg-ink)] dark:border-white/10 dark:bg-white/[0.04]">
                            Publishing
                          </span>
                        )}
                        {acc.canMessage && (
                          <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--fg-ink)] dark:border-white/10 dark:bg-white/[0.04]">
                            Messaging
                          </span>
                        )}
                        {acc.canManageComments && (
                          <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--fg-ink)] dark:border-white/10 dark:bg-white/[0.04]">
                            Comments
                          </span>
                        )}
                      </dd>
                    </div>

                    {acc.permissionsGranted.length > 0 && (
                      <div className="pt-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedScopesId(scopesExpanded ? null : acc.id)
                          }
                          className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
                        >
                          {scopesExpanded
                            ? 'Hide granted scopes'
                            : `View granted scopes (${acc.permissionsGranted.length})`}
                        </button>
                        {scopesExpanded && (
                          <div className="mt-1.5 flex flex-wrap gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2 dark:border-white/10 dark:bg-black/20">
                            {acc.permissionsGranted.map((scope) => (
                              <span
                                key={scope}
                                className="rounded bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--fg-muted)]"
                              >
                                {scope}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {acc.lastError && (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-600 dark:text-amber-300">
                        {acc.lastError}
                      </div>
                    )}
                  </dl>
                </div>

                {/* Actions Footer */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3 dark:border-white/10">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleValidate(acc.id, acc.platform)}
                    className="inline-flex min-h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 text-[11px] font-semibold text-[var(--fg-ink)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#1B1B1B] disabled:opacity-50 dark:border-white/12 dark:bg-white/[0.05] dark:hover:border-[var(--accent)] dark:hover:bg-[var(--accent)] dark:hover:text-[#1B1B1B]"
                  >
                    <ShieldCheck size={12} /> Validate
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleReconnect(acc.id, acc.platform)}
                    className="inline-flex min-h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 text-[11px] font-semibold text-[var(--fg-ink)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] disabled:opacity-50 dark:border-white/12 dark:bg-white/[0.05]"
                  >
                    <RefreshCw size={12} /> Reconnect
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setDisconnectTarget(acc)}
                    aria-label={`Disconnect ${acc.accountName}`}
                    className="inline-flex min-h-8 shrink-0 items-center justify-center gap-1 rounded-lg border border-red-500/25 bg-red-500/5 px-2.5 text-[11px] font-semibold text-red-600 transition hover:bg-red-500/15 disabled:opacity-50 dark:text-red-400"
                  >
                    <Trash2 size={12} /> Disconnect
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(disconnectTarget)}
        onClose={() => setDisconnectTarget(null)}
        onConfirm={() => {
          if (!disconnectTarget) return;
          void handleDisconnect(disconnectTarget.id, disconnectTarget.platform);
        }}
        title="Disconnect social account?"
        description={
          disconnectTarget
            ? `Remove ${disconnectTarget.accountName} (${PLATFORM_CATALOG[disconnectTarget.platform].label}) from your workspace? Scheduled posts for this account will stop until reconnected.`
            : ''
        }
        confirmLabel="Disconnect"
        cancelLabel="Cancel"
      />
    </div>
  );
}
