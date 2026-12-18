import {
  AlertTriangle,
  ExternalLink,
  FileText,
  Loader2,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { PublicationDeleteModal } from '../../components/history/PublicationDeleteModal';
import {
  AnalyticsSyncBadge,
  PlatformPill,
  ProviderStatusBadge,
  PublicationStatusBadge,
} from '../../components/history/PublicationStatusBadges';
import { PLATFORM_LABELS, PlatformIcon } from '../../components/ui/PlatformIcon';
import { SocialAvatar } from '../../components/ui/SocialAvatar';
import { useSocialAccountActions } from '../../hooks/useSocialAccountActions';
import { analyticsService } from '../../services/analyticsService';
import { getApiErrorMessage } from '../../services/apiClient';
import { postingService } from '../../services/postingService';
import { useAccountStore } from '../../store/accountStore';
import { useAuthStore } from '../../store/authStore';
import { usePostStore } from '../../store/postStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useToastStore } from '../../store/toastStore';
import type { PublishablePlatform, PublishingJob } from '../../types';
import type { DeletePublicationMode, HistoryPublicationOut } from '../../types/api';
import { formatDateByPreference } from '../../utils/formatters';
import { subscribeSocialConnectResult } from '../../utils/oauthPopup';

const HISTORY_PLATFORMS: ('all' | PublishablePlatform)[] = [
  'all',
  'instagram',
  'facebook',
  'linkedin',
  'youtube',
  'x',
  'pinterest',
  'whatsapp',
  'telegram',
];

function normalizeUiStatus(backendStatus: string): PublishingJob['status'] {
  if (backendStatus === 'published') return 'published';
  if (backendStatus === 'failed' || backendStatus === 'unknown') return 'failed';
  if (backendStatus === 'cancelled' || backendStatus === 'skipped') return 'cancelled';
  return 'queued';
}

function getActiveJobBadgeMeta(
  status: string,
  uploadPct?: number | null,
): { label: string; toneClass: string; spinning: boolean } {
  switch (status) {
    case 'uploading_media':
      return {
        label: typeof uploadPct === 'number' ? `Uploading ${uploadPct}%` : 'Uploading',
        toneClass: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
        spinning: true,
      };
    case 'processing':
      return {
        label: 'Processing',
        toneClass: 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
        spinning: true,
      };
    case 'publishing':
      return {
        label: 'Publishing',
        toneClass: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
        spinning: true,
      };
    case 'retrying':
      return {
        label: 'Retrying',
        toneClass: 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
        spinning: true,
      };
    case 'queued':
    case 'pending':
      return {
        label: 'Queued',
        toneClass: 'border-[var(--border-subtle)] text-[var(--fg-muted)]',
        spinning: true,
      };
    case 'unknown':
      return {
        label: 'Needs check',
        toneClass: 'border-red-500/35 text-red-600 dark:text-red-400',
        spinning: false,
      };
    case 'failed':
      return {
        label: 'Failed',
        toneClass: 'border-red-500/35 text-red-600 dark:text-red-400',
        spinning: false,
      };
    default:
      return {
        label: status.replace(/_/g, ' '),
        toneClass: 'border-[var(--border-subtle)] text-[var(--fg-muted)]',
        spinning: false,
      };
  }
}

function buildResultLine(item: HistoryPublicationOut): string {
  const uiStatus = normalizeUiStatus(item.status);
  if (uiStatus === 'published') {
    let base =
      item.status_message ||
      (item.external_post_url
        ? 'Published cleanly'
        : item.external_post_id
          ? `Published (ID: ${item.external_post_id})`
          : 'Published successfully.');
    if (item.first_comment_status === 'failed') {
      base += ` • First comment failed: ${item.first_comment_error || 'permission or API error'}`;
    }
    if (item.comment_control_status === 'failed') {
      base += ` • Comment lock failed: ${item.comment_control_error || 'API error'}`;
    }
    return base;
  }
  if (uiStatus === 'failed') {
    return item.error_message || item.error_code || 'Publishing failed.';
  }
  if (uiStatus === 'cancelled') {
    return item.status === 'skipped'
      ? item.error_message || 'Destination skipped.'
      : 'Publishing job cancelled.';
  }
  if (item.status_message) return item.status_message;
  if (item.status === 'uploading_media') {
    return typeof item.upload_progress_pct === 'number'
      ? `Uploading media (${item.upload_progress_pct}%)...`
      : 'Uploading media...';
  }
  if (item.status === 'processing') return 'Processing on provider...';
  if (item.status === 'publishing') return 'Submitting to social provider...';
  if (item.status === 'retrying') return 'Retrying destination publish...';
  return 'Queued for publishing...';
}

export function HistoryPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [platformFilter, setPlatformFilter] = useState<'all' | PublishablePlatform>(() => {
    const p = searchParams.get('platform');
    return HISTORY_PLATFORMS.includes(p as PublishablePlatform)
      ? (p as PublishablePlatform)
      : 'all';
  });
  const [accountFilter, setAccountFilter] = useState<string>(
    () => searchParams.get('account') || 'all',
  );
  const [typeFilter, setTypeFilter] = useState<string>(
    () => searchParams.get('type') || 'all',
  );
  const [statusFilter, setStatusFilter] = useState<'all' | PublishingJob['status']>(() => {
    const st = searchParams.get('status');
    return st === 'published' || st === 'failed' || st === 'cancelled' || st === 'queued'
      ? st
      : 'all';
  });
  const [mediaFilter, setMediaFilter] = useState<'all' | 'image' | 'video' | 'text'>(() => {
    const m = searchParams.get('media');
    return m === 'image' || m === 'video' || m === 'text' ? m : 'all';
  });
  const [dateFilter, setDateFilter] = useState<'all' | '24h' | '7d' | '30d'>(() => {
    const d = searchParams.get('date');
    return d === '24h' || d === '7d' || d === '30d' ? d : 'all';
  });
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') ?? '');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Selected card for diagnostic details when insights are not available
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [expandedCaptions, setExpandedCaptions] = useState<Record<string, boolean>>({});

  const session = useAuthStore((s) => s.session);
  const { retryJob, cancelPostJobs, refreshPostStatus } = usePostStore();
  const syncAccounts = useAccountStore((s) => s.syncAll);
  const settings = useSettingsStore((s) => s.settings);
  const addToast = useToastStore((s) => s.addToast);
  const cleanupPopupWatcherRef = useRef<(() => void) | null>(null);

  const [publications, setPublications] = useState<HistoryPublicationOut[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [busyJobId, setBusyJobId] = useState<string | null>(null);
  const [checkingStatusId, setCheckingStatusId] = useState<string | null>(null);
  const [deleteTargetPub, setDeleteTargetPub] = useState<HistoryPublicationOut | null>(null);

  const {
    busyAccountId: reconnectingAccountId,
    clearBusy: clearReconnectBusy,
    handleReconnect,
  } = useSocialAccountActions({
    platform: null,
    onRefreshAccounts: syncAccounts,
    onError: (msg) => {
      if (msg) {
        addToast({ title: 'Reconnect failed', description: msg, variant: 'error' });
      }
    },
    cleanupPopupWatcherRef,
  });

  // Persist filters cleanly in URL query params so browser Back / Refresh restores state
  useEffect(() => {
    const next = new URLSearchParams();
    if (platformFilter !== 'all') next.set('platform', platformFilter);
    if (accountFilter !== 'all') next.set('account', accountFilter);
    if (typeFilter !== 'all') next.set('type', typeFilter);
    if (statusFilter !== 'all') next.set('status', statusFilter);
    if (mediaFilter !== 'all') next.set('media', mediaFilter);
    if (dateFilter !== 'all') next.set('date', dateFilter);
    if (searchQuery.trim()) next.set('q', searchQuery.trim());
    setSearchParams(next, { replace: true });
  }, [platformFilter, accountFilter, typeFilter, statusFilter, mediaFilter, dateFilter, searchQuery, setSearchParams]);

  const fetchHistory = useCallback(
    async (silent = false) => {
      if (!session?.isVerified) return;
      if (!silent) setLoadingHistory(true);
      try {
        const histRes = await analyticsService.listHistoryPublications({ page: 1, page_size: 100 });
        setPublications(histRes.items);
      } catch (err) {
        if (!silent) {
          addToast({
            title: 'Unable to load publishing history',
            description: getApiErrorMessage(err),
            variant: 'error',
          });
        }
      } finally {
        if (!silent) setLoadingHistory(false);
      }
    },
    [session?.isVerified, addToast],
  );

  useEffect(() => {
    void fetchHistory();
  }, [fetchHistory]);

  const hasActivePublications = useMemo(
    () =>
      publications.some((pub) =>
        ['pending', 'queued', 'uploading_media', 'processing', 'publishing', 'retrying'].includes(
          pub.status,
        ),
      ),
    [publications],
  );

  // Real-time SSE synchronization across all user publications on History
  useEffect(() => {
    if (!session?.isVerified) return;
    return postingService.subscribeUserPublishingEvents({
      onEvent: (eventName, payload) => {
        const jobId = typeof payload.job_id === 'string' ? payload.job_id : null;
        if (jobId) {
          setPublications((prev) =>
            prev.map((item) => {
              if (item.id !== jobId) return item;
              const nextStatus =
                typeof payload.status === 'string'
                  ? (payload.status as HistoryPublicationOut['status'])
                  : item.status;
              return {
                ...item,
                status: nextStatus,
                status_message:
                  typeof payload.status_message === 'string'
                    ? payload.status_message
                    : item.status_message,
                upload_progress_pct:
                  typeof payload.upload_progress_pct === 'number'
                    ? payload.upload_progress_pct
                    : item.upload_progress_pct,
                external_post_id:
                  typeof payload.external_post_id === 'string'
                    ? payload.external_post_id
                    : item.external_post_id,
                external_post_url:
                  typeof payload.external_post_url === 'string'
                    ? payload.external_post_url
                    : item.external_post_url,
                error_code:
                  typeof payload.error_code === 'string' ? payload.error_code : item.error_code,
                error_message:
                  typeof payload.error_message === 'string'
                    ? payload.error_message
                    : item.error_message,
              };
            }),
          );
        }
        if (
          eventName === 'post.queued' ||
          eventName === 'platform.processing' ||
          eventName === 'platform.published' ||
          eventName === 'platform.failed' ||
          eventName === 'post.completed' ||
          eventName === 'post.partially_published'
        ) {
          void fetchHistory(true);
        }
      },
    });
  }, [session?.isVerified, fetchHistory]);

  // Automatic polling while any History record is actively queued, uploading, or processing
  useEffect(() => {
    if (!session?.isVerified || !hasActivePublications) return;
    const timer = window.setInterval(() => {
      void fetchHistory(true);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [session?.isVerified, hasActivePublications, fetchHistory]);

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
      clearReconnectBusy();
      void syncAccounts();
      if (payload.ok) {
        addToast({
          title: 'Account reconnected',
          description: 'History preserved and live synchronization restored.',
          variant: 'success',
        });
        void fetchHistory();
      } else if (payload.error) {
        addToast({ title: 'Reconnect failed', description: payload.error, variant: 'error' });
      }
    });
  }, [clearReconnectBusy, syncAccounts, addToast, fetchHistory]);

  const handleSyncPublicationStatus = async (pub: HistoryPublicationOut) => {
    if (checkingStatusId === pub.id) return;
    setCheckingStatusId(pub.id);
    try {
      const res = await analyticsService.syncPublicationStatus(pub.publication_id);
      setPublications((prev) =>
        prev.map((item) =>
          item.id === pub.id
            ? {
                ...item,
                publication_status: res.publication_status,
                publication_status_reason: res.reason,
                publication_status_checked_at: res.checked_at,
                external_post_url: res.external_post_url ?? item.external_post_url,
              }
            : item,
        ),
      );
      addToast({
        title:
          res.publication_status === 'deleted_externally'
            ? 'External deletion detected'
            : 'Publication status updated',
        description: res.reason || `Status: ${res.publication_status.replace(/_/g, ' ')}`,
        variant: res.publication_status === 'published' ? 'success' : 'warning',
      });
    } catch (err) {
      addToast({
        title: 'Status check failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setCheckingStatusId(null);
    }
  };

  const handleConfirmDeletePublication = async (mode: DeletePublicationMode) => {
    if (!deleteTargetPub) return;
    try {
      const res = await analyticsService.deletePublication(deleteTargetPub.publication_id, mode, true);
      if (res.removed_from_history) {
        setPublications((prev) => prev.filter((item) => item.id !== deleteTargetPub.id));
        addToast({ title: 'Removed from History', description: res.message, variant: 'success' });
      } else if (res.deleted_from_provider) {
        setPublications((prev) =>
          prev.map((item) =>
            item.id === deleteTargetPub.id
              ? {
                  ...item,
                  publication_status: res.publication_status,
                  publication_status_reason: res.message,
                }
              : item,
          ),
        );
        addToast({ title: 'Deleted from social media', description: res.message, variant: 'success' });
      } else {
        addToast({ title: 'Manual deletion required', description: res.message, variant: 'warning' });
      }
    } catch (err) {
      addToast({
        title: 'Delete action failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    }
  };

  const [refNow] = useState(() => Date.now());

  const availableHistoryAccounts = useMemo(() => {
    const seen = new Map<string, string>();
    for (const pub of publications) {
      if (pub.social_account_id && !seen.has(pub.social_account_id)) {
        const name = pub.account_display_name || pub.account_username || pub.platform;
        seen.set(pub.social_account_id, `${PLATFORM_LABELS[pub.platform] ?? pub.platform}: ${name}`);
      }
    }
    return Array.from(seen.entries()).map(([id, label]) => ({ id, label }));
  }, [publications]);

  const filteredPublications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return publications.filter((pub) => {
      if (platformFilter !== 'all' && pub.platform !== platformFilter) return false;
      if (accountFilter !== 'all' && pub.social_account_id !== accountFilter) return false;
      if (typeFilter !== 'all') {
        const ct = String(pub.content_type || '').toLowerCase();
        if (ct !== typeFilter && !(typeFilter === 'image' && ct === 'photo')) return false;
      }
      const uiStatus = normalizeUiStatus(pub.status);
      if (statusFilter !== 'all' && uiStatus !== statusFilter) return false;

      const primaryType =
        pub.media_items.length > 0 ? pub.media_items[0].media_type : 'text';
      if (mediaFilter !== 'all' && primaryType !== mediaFilter) return false;

      if (dateFilter !== 'all') {
        const tsStr = pub.published_at || pub.created_at;
        const ts = new Date(tsStr).getTime();
        const diffDays = (refNow - ts) / (1000 * 60 * 60 * 24);
        if (dateFilter === '24h' && diffDays > 1.5) return false;
        if (dateFilter === '7d' && diffDays > 7) return false;
        if (dateFilter === '30d' && diffDays > 30) return false;
      }

      if (
        q &&
        !pub.caption.toLowerCase().includes(q) &&
        !(pub.account_username ?? '').toLowerCase().includes(q) &&
        !buildResultLine(pub).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [publications, platformFilter, accountFilter, typeFilter, statusFilter, mediaFilter, dateFilter, searchQuery, refNow]);

  const openPublicationAction = (pub: HistoryPublicationOut) => {
    if (pub.insights_eligible) {
      navigate(`/app/history/insights/${encodeURIComponent(pub.publication_id)}`, {
        state: { historySearch: location.search },
      });
      return;
    }
    setExpandedCardId((cur) => (cur === pub.id ? null : pub.id));
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-bold tracking-tight">Publishing History</h1>
        <button
          type="button"
          onClick={() => void fetchHistory()}
          disabled={loadingHistory}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)] disabled:opacity-50"
        >
          <RefreshCw size={12} className={loadingHistory ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Mobile Search + Filters Button */}
      <div className="relative sm:hidden">
        <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2">
          <div className="relative min-w-0 flex-1">
            <Search
              size={13}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--fg-muted)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search history..."
              aria-label="Search history"
              className="min-h-8 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] pr-2.5 pl-8 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            aria-expanded={mobileFiltersOpen}
            className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
              mobileFiltersOpen ||
              statusFilter !== 'all' ||
              dateFilter !== 'all' ||
              mediaFilter !== 'all'
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-ink)]'
            }`}
          >
            <SlidersHorizontal size={13} />
            Filters
          </button>
        </div>

        {mobileFiltersOpen && (
          <div className="mt-1.5 space-y-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-2.5 shadow-lg">
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                Status
              </p>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'published', label: 'Published' },
                    { id: 'failed', label: 'Failed' },
                    { id: 'cancelled', label: 'Cancelled' },
                    { id: 'queued', label: 'Queued' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setStatusFilter(opt.id);
                      setMobileFiltersOpen(false);
                    }}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                      statusFilter === opt.id
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                Date
              </p>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'all', label: 'All time' },
                    { id: '24h', label: '24h' },
                    { id: '7d', label: '7d' },
                    { id: '30d', label: '30d' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setDateFilter(opt.id);
                      setMobileFiltersOpen(false);
                    }}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                      dateFilter === opt.id
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                Media
              </p>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'image', label: 'Image' },
                    { id: 'video', label: 'Video' },
                    { id: 'text', label: 'Text' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setMediaFilter(opt.id);
                      setMobileFiltersOpen(false);
                    }}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                      mediaFilter === opt.id
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Desktop Filters & Search Bar */}
      <div className="hidden gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2.5 sm:grid sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search
            size={13}
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--fg-muted)]"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search caption, account, or result..."
            aria-label="Search history"
            className="min-h-8 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] pr-2.5 pl-8 text-xs"
          />
        </div>

        <select
          aria-label="Filter by connected account"
          value={accountFilter}
          onChange={(e) => setAccountFilter(e.target.value)}
          className="min-h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 text-xs"
        >
          <option value="all">Account: All</option>
          {availableHistoryAccounts.map((acc) => (
            <option key={acc.id} value={acc.id}>
              {acc.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by publication type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="min-h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 text-xs"
        >
          <option value="all">Type: All</option>
          <option value="text">Text</option>
          <option value="image">Image / Photo</option>
          <option value="carousel">Carousel / Album</option>
          <option value="video">Video / Reel</option>
          <option value="document">Document</option>
          <option value="audio">Audio</option>
          <option value="template">WhatsApp Template</option>
        </select>

        <select
          aria-label="Filter by job status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="min-h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 text-xs"
        >
          <option value="all">Status: All</option>
          <option value="published">Published</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
          <option value="queued">Queued</option>
        </select>

        <div className="grid grid-cols-2 gap-1.5">
          <select
            aria-label="Filter by date range"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as typeof dateFilter)}
            className="min-h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 text-xs"
          >
            <option value="all">Date: All</option>
            <option value="24h">24h</option>
            <option value="7d">7d</option>
            <option value="30d">30d</option>
          </select>

          <select
            aria-label="Filter by media type"
            value={mediaFilter}
            onChange={(e) => setMediaFilter(e.target.value as typeof mediaFilter)}
            className="min-h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 text-xs"
          >
            <option value="all">Media: All</option>
            <option value="image">Image</option>
            <option value="video">Video</option>
            <option value="text">Text only</option>
          </select>
        </div>
      </div>

      {/* Platform Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter history by platform"
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap"
      >
        {HISTORY_PLATFORMS.map((plat) => {
          const active = platformFilter === plat;
          return (
            <button
              key={plat}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={plat === 'all' ? 'All platforms' : PLATFORM_LABELS[plat]}
              onClick={() => setPlatformFilter(plat)}
              className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2 text-[11px] font-semibold transition sm:px-2.5 ${
                active
                  ? 'border-[#B5B1A6] bg-[#E6E3DA] text-[#27272A] dark:border-[#63636E] dark:bg-[#3F3F46] dark:text-[#F4F1E9]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-ink)] hover:bg-[#EFECE4] dark:hover:bg-[#323238]'
              }`}
            >
              {plat !== 'all' && <PlatformIcon platform={plat} size={13} />}
              <span className={plat === 'all' ? '' : 'hidden sm:inline'}>
                {plat === 'all' ? 'All' : PLATFORM_LABELS[plat]}
              </span>
              {plat === 'all' && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active
                      ? 'border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-ink)]'
                      : 'bg-[var(--surface-muted)]'
                  }`}
                >
                  {publications.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Publication History Cards */}
      <div className="space-y-2.5">
        {loadingHistory && publications.length === 0 ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-24 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]"
              />
            ))}
          </div>
        ) : filteredPublications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-6 text-center">
            <p className="text-xs font-semibold">No publishing records match your selected filters.</p>
            <button
              type="button"
              onClick={() => {
                setPlatformFilter('all');
                setAccountFilter('all');
                setTypeFilter('all');
                setStatusFilter('all');
                setMediaFilter('all');
                setDateFilter('all');
                setSearchQuery('');
              }}
              className="mt-2.5 min-h-8 rounded-lg border border-[var(--border-strong)] px-3 text-[11px] font-semibold hover:bg-[#EFECE4] dark:hover:bg-[#323238]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredPublications.map((pub) => {
            const uiStatus = normalizeUiStatus(pub.status);
            const firstMedia = pub.media_items[0] ?? null;
            const highResSrc =
              firstMedia?.original_url || firstMedia?.preview_url || firstMedia?.provider_url || null;
            const thumbSrc =
              firstMedia?.thumbnail_url || highResSrc;
            const isVideo = firstMedia?.media_type === 'video';
            const displayTimeStr = pub.published_at || pub.created_at;
            const isExpanded = expandedCardId === pub.id;
            const ap = pub.analytics_preview;
            const isDisconnected = Boolean(pub.account_disconnected);
            const pubStatusVal = pub.publication_status || (isDisconnected ? 'account_disconnected' : uiStatus);
            const isDeleted =
              pubStatusVal === 'deleted_externally' ||
              pubStatusVal === 'deleted_through_socialsphere';
            const isTextOnly = pub.content_type === 'text' && pub.media_items.length === 0;
            const isArchiveMedia = Boolean(firstMedia?.is_archived && !firstMedia?.provider_url);
            const captionText = pub.caption.trim();
            const isLongCaption = captionText.length > 200 || captionText.split('\n').length > 3;
            const isCaptionExpanded = Boolean(expandedCaptions[pub.id]);
            const visBadge = pub.visibility || pub.provider_visibility_status;

            return (
              <article
                key={pub.id}
                onClick={() => openPublicationAction(pub)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openPublicationAction(pub);
                  }
                }}
                className={`cursor-pointer rounded-xl border p-3 transition hover:border-[var(--accent)] ${
                  uiStatus === 'failed'
                    ? 'border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-muted)]'
                }`}
              >
                <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:items-start">
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    {isTextOnly ? (
                      <SocialAvatar
                        src={pub.account_profile_image_url}
                        alt={pub.account_display_name || PLATFORM_LABELS[pub.platform]}
                        className="mt-0.5 h-9 w-9 shrink-0 rounded-full border border-[var(--border-subtle)] object-cover"
                        fallback={
                          <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                            <PlatformIcon platform={pub.platform} size={16} />
                          </span>
                        }
                      />
                    ) : (
                      <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                        {thumbSrc &&
                        firstMedia?.media_type !== 'document' &&
                        firstMedia?.media_type !== 'audio' ? (
                          isVideo && !firstMedia?.thumbnail_url ? (
                            <video
                              src={highResSrc || thumbSrc}
                              muted
                              playsInline
                              preload="metadata"
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <img src={thumbSrc} alt="" className="h-full w-full object-contain" />
                          )
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <FileText size={16} className="text-[var(--fg-muted)]" />
                          </div>
                        )}
                        {isVideo && (
                          <span className="pointer-events-none absolute right-1 bottom-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-black/75 text-white">
                            <Play size={8} fill="currentColor" />
                          </span>
                        )}
                        {isArchiveMedia && (
                          <span
                            title="Archived R2 copy"
                            className="pointer-events-none absolute top-1 left-1 rounded bg-black/70 px-1 py-0.5 text-[8px] font-semibold uppercase text-white"
                          >
                            Archive
                          </span>
                        )}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        {!isTextOnly && (
                          <SocialAvatar
                            src={pub.account_profile_image_url}
                            alt={pub.account_display_name || PLATFORM_LABELS[pub.platform]}
                            className="h-5 w-5 shrink-0 rounded-full border border-[var(--border-subtle)] object-cover"
                            fallback={null}
                          />
                        )}
                        <PlatformPill platform={pub.platform} />
                        <span className="truncate text-[11px] font-semibold text-[var(--fg-ink)]">
                          {pub.account_display_name || PLATFORM_LABELS[pub.platform]}
                        </span>
                        {pub.account_username && (
                          <span className="truncate text-[10px] text-[var(--fg-muted)]">
                            @{String(pub.account_username).replace(/^@/, '')}
                          </span>
                        )}
                        <span className="rounded-md bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[var(--fg-muted)]">
                          {pub.content_type}
                        </span>
                        {uiStatus === 'published' ? (
                          <>
                            <PublicationStatusBadge status={pubStatusVal} />
                            <ProviderStatusBadge
                              providerStatus={pub.provider_status}
                              publicationStatus={pubStatusVal}
                            />
                            <AnalyticsSyncBadge status={pub.analytics_sync_status} />
                          </>
                        ) : (
                          (() => {
                            const badge = getActiveJobBadgeMeta(pub.status, pub.upload_progress_pct);
                            return (
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase ${badge.toneClass}`}
                              >
                                {badge.spinning && <Loader2 size={9} className="animate-spin" />}
                                <span>{badge.label}</span>
                              </span>
                            );
                          })()
                        )}
                        {pub.platform === 'whatsapp' && pub.whatsapp_details?.message_status && (
                          <span className="rounded-full bg-[#25D366]/15 px-2 py-0.5 text-[9px] font-bold uppercase text-[#15803D] dark:text-[#4ADE80]">
                            WA: {pub.whatsapp_details.message_status}
                          </span>
                        )}
                        {pub.platform === 'whatsapp' && pub.whatsapp_details?.recipient_masked && (
                          <span className="rounded-md bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[var(--fg-muted)]">
                            To: {pub.whatsapp_details.recipient_masked}
                          </span>
                        )}
                        {pub.platform === 'telegram' && typeof pub.telegram_details?.reactions_total === 'number' && (
                          <span className="rounded-full bg-[#229ED9]/15 px-2 py-0.5 text-[9px] font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                            Reactions: {pub.telegram_details.reactions_total}
                          </span>
                        )}
                        {visBadge && (
                          <span className="rounded-md bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[9px] font-semibold capitalize text-[var(--fg-muted)]">
                            {String(visBadge).toLowerCase()}
                          </span>
                        )}
                        {pub.story_status === 'expired' && (
                          <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-amber-700 dark:text-amber-300">
                            Story expired
                          </span>
                        )}
                      </div>

                      {isDisconnected && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-[var(--fg-ink)]"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <ShieldAlert size={13} className="shrink-0 text-amber-600 dark:text-amber-400" />
                            <span>
                              {pub.disconnected_message ||
                                'Account disconnected. Reconnect this account to refresh insights.'}
                            </span>
                          </span>
                          <button
                            type="button"
                            disabled={reconnectingAccountId === pub.social_account_id}
                            onClick={() =>
                              void handleReconnect(pub.social_account_id, pub.platform, '/app/history')
                            }
                            className="rounded-md bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold text-[#1B1B1B] disabled:opacity-50"
                          >
                            {reconnectingAccountId === pub.social_account_id ? 'Connecting...' : 'Reconnect'}
                          </button>
                        </div>
                      )}

                      <div className="mt-1.5">
                        <p
                          className={`whitespace-pre-wrap break-words text-xs leading-relaxed text-[var(--fg-ink)] ${
                            !isCaptionExpanded && isLongCaption ? 'line-clamp-3' : ''
                          }`}
                        >
                          {captionText || (
                            <span className="italic text-[var(--fg-muted)]">No caption</span>
                          )}
                        </p>
                        {isLongCaption && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedCaptions((prev) => ({
                                ...prev,
                                [pub.id]: !prev[pub.id],
                              }));
                            }}
                            className="mt-0.5 text-[10px] font-semibold text-[var(--accent)] hover:underline"
                          >
                            {isCaptionExpanded ? 'Show less' : 'Show more'}
                          </button>
                        )}
                      </div>

                      <p className="mt-1 text-[11px] text-[var(--fg-muted)]">
                        {formatDateByPreference(displayTimeStr, settings.dateFormat, true)} •{' '}
                        {buildResultLine(pub)}
                        {pub.deleted_at_ist ? ` • Deleted ${pub.deleted_at_ist}` : ''}
                        {pub.upload_completed_at && uiStatus !== 'published'
                          ? ` • Uploaded ${formatDateByPreference(pub.upload_completed_at, settings.dateFormat, true)}`
                          : ''}
                        {pub.last_successful_sync_at
                          ? ` • Synced ${formatDateByPreference(pub.last_successful_sync_at, settings.dateFormat, true)}`
                          : ''}
                      </p>

                      {ap && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[10px] font-medium text-[var(--fg-muted)]">
                          {typeof ap.views === 'number' && (
                            <span>Views: {ap.views.toLocaleString()}</span>
                          )}
                          {typeof ap.impressions === 'number' && typeof ap.views !== 'number' && (
                            <span>Impressions: {ap.impressions.toLocaleString()}</span>
                          )}
                          {typeof ap.reach === 'number' && (
                            <span>Reach: {ap.reach.toLocaleString()}</span>
                          )}
                          {typeof ap.likes === 'number' && (
                            <span>
                              {pub.platform === 'facebook' ? 'Reactions' : 'Likes'}:{' '}
                              {ap.likes.toLocaleString()}
                            </span>
                          )}
                          {typeof ap.comments === 'number' && (
                            <span>Comments: {ap.comments.toLocaleString()}</span>
                          )}
                          {typeof ap.shares === 'number' && (
                            <span>Shares: {ap.shares.toLocaleString()}</span>
                          )}
                          {typeof ap.saves === 'number' && pub.platform !== 'youtube' && pub.platform !== 'facebook' && (
                            <span>Saves: {ap.saves.toLocaleString()}</span>
                          )}
                          {typeof ap.clicks === 'number' && pub.platform === 'linkedin' && (
                            <span>Clicks: {ap.clicks.toLocaleString()}</span>
                          )}
                          {typeof ap.replies === 'number' && (
                            <span>Replies: {ap.replies.toLocaleString()}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div
                    className="grid w-full grid-cols-2 gap-1.5 border-t border-[var(--border-subtle)] pt-2.5 sm:flex sm:w-auto sm:shrink-0 sm:flex-wrap sm:items-center sm:self-center sm:border-t-0 sm:pt-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {uiStatus === 'failed' && pub.status !== 'unknown' && (
                      <button
                        type="button"
                        disabled={busyJobId === pub.id}
                        onClick={async () => {
                          setBusyJobId(pub.id);
                          try {
                            await retryJob(pub.post_id, pub.id);
                            addToast({ title: 'Retry queued', variant: 'info' });
                            window.setTimeout(() => {
                              void refreshPostStatus(pub.post_id);
                              void fetchHistory();
                            }, 2000);
                          } catch (err) {
                            addToast({
                              title: 'Retry failed',
                              description: getApiErrorMessage(err),
                              variant: 'error',
                            });
                          } finally {
                            setBusyJobId(null);
                          }
                        }}
                        className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold hover:border-[var(--accent)] disabled:opacity-50 sm:min-h-0"
                      >
                        <RefreshCw size={11} /> Retry
                      </button>
                    )}

                    {uiStatus === 'queued' && (
                      <button
                        type="button"
                        disabled={busyJobId === pub.id}
                        onClick={async () => {
                          setBusyJobId(pub.id);
                          try {
                            await cancelPostJobs(pub.post_id);
                            addToast({ title: 'Publishing cancelled', variant: 'info' });
                            void fetchHistory();
                          } catch (err) {
                            addToast({
                              title: 'Cancel failed',
                              description: getApiErrorMessage(err),
                              variant: 'error',
                            });
                          } finally {
                            setBusyJobId(null);
                          }
                        }}
                        className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold hover:border-[var(--border-strong)] disabled:opacity-50 sm:min-h-0"
                      >
                        <XCircle size={11} /> Cancel
                      </button>
                    )}

                    {pub.insights_eligible && (
                      <button
                        type="button"
                        disabled={
                          isDisconnected ||
                          checkingStatusId === pub.id ||
                          pubStatusVal === 'deleted_through_socialsphere'
                        }
                        title={
                          isDisconnected
                            ? 'Reconnect account to check provider post status'
                            : 'Check whether publication still exists on social media'
                        }
                        onClick={() => void handleSyncPublicationStatus(pub)}
                        className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)] disabled:opacity-45 sm:min-h-0"
                      >
                        <RefreshCw
                          size={11}
                          className={checkingStatusId === pub.id ? 'animate-spin' : ''}
                        />
                        <span>Sync Status</span>
                      </button>
                    )}

                    {pub.external_post_url && !isDeleted && (
                      <a
                        href={pub.external_post_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)] sm:min-h-0"
                      >
                        <span>View Original</span>
                        <ExternalLink size={11} />
                      </a>
                    )}

                    {pub.insights_eligible && (
                      <button
                        type="button"
                        onClick={() => openPublicationAction(pub)}
                        className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)] sm:min-h-0"
                      >
                        <TrendingUp size={12} className="text-[var(--accent)]" />
                        <span>
                          {pub.platform === 'whatsapp' || pub.platform === 'telegram'
                            ? 'Details & Insights'
                            : 'Insights'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteTargetPub(pub)}
                      aria-label="Delete publication"
                      className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-semibold text-red-600 last:odd:col-span-2 hover:border-red-500/60 sm:min-h-0 sm:last:odd:col-span-1 dark:text-red-400"
                    >
                      <Trash2 size={11} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                {/* Inline Publishing Diagnostics for Failed / Cancelled / Queued cards */}
                {isExpanded && !pub.insights_eligible && (
                  <div className="mt-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-[11px] text-[var(--fg-muted)]">
                    <div className="flex items-start gap-2">
                      <AlertTriangle size={13} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                      <div className="space-y-1">
                        <p className="font-semibold text-[var(--fg-ink)]">
                          {pub.insights_ineligible_reason || 'Publication diagnostics'}
                        </p>
                        <p>
                          Attempts: {pub.attempt_count} • Status: {pub.status}
                          {pub.error_code ? ` • Code: ${pub.error_code}` : ''}
                        </p>
                        {pub.error_message && (
                          <p className="text-red-600 dark:text-red-400">{pub.error_message}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {deleteTargetPub && (
        <PublicationDeleteModal
          open={Boolean(deleteTargetPub)}
          onClose={() => setDeleteTargetPub(null)}
          onConfirm={handleConfirmDeletePublication}
          platform={deleteTargetPub.platform}
          accountDisplayName={deleteTargetPub.account_display_name}
          accountUsername={deleteTargetPub.account_username}
          caption={deleteTargetPub.caption}
          externalPostId={deleteTargetPub.external_post_id}
          externalPostUrl={deleteTargetPub.external_post_url}
          deletionSupported={Boolean(deleteTargetPub.deletion_supported)}
          accountDisconnected={Boolean(deleteTargetPub.account_disconnected)}
          alreadyDeletedFromProvider={
            deleteTargetPub.publication_status === 'deleted_externally' ||
            deleteTargetPub.publication_status === 'deleted_through_socialsphere'
          }
        />
      )}
    </div>
  );
}
