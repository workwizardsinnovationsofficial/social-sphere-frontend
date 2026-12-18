import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  Check,
  CheckCheck,
  CheckCircle2,
  Link2,
  Loader2,
  MailCheck,
  RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../../services/apiClient';
import { notificationService } from '../../services/notificationService';
import { useAuthStore } from '../../store/authStore';
import { useNotificationStore } from '../../store/notificationStore';
import { usePostStore } from '../../store/postStore';
import { useToastStore } from '../../store/toastStore';
import type { BackendNotificationType, NotificationOut } from '../../types/api';
import { formatIstDateTime } from '../../utils/istTime';

function getNotificationMeta(type: BackendNotificationType): {
  label: string;
  actionLabel?: string;
  icon: typeof Bell;
  toneClass: string;
} {
  switch (type) {
    case 'email_verification_reminder':
      return {
        label: 'Security',
        actionLabel: 'Verify Email',
        icon: MailCheck,
        toneClass: 'bg-[var(--accent-soft)] text-[var(--accent)]',
      };
    case 'publish_success':
      return {
        label: 'Published',
        actionLabel: 'View History',
        icon: CheckCircle2,
        toneClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
      };
    case 'publish_failure':
    case 'partial_publish':
      return {
        label: type === 'partial_publish' ? 'Partial Publish' : 'Publish Failed',
        actionLabel: 'Review in History',
        icon: AlertTriangle,
        toneClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
      };
    case 'scheduled_reminder':
      return {
        label: 'Schedule',
        actionLabel: 'Open Schedule',
        icon: CalendarClock,
        toneClass: 'bg-[var(--accent-soft)] text-[var(--accent)]',
      };
    case 'token_expiring':
    case 'reconnect_required':
      return {
        label: 'Connection',
        actionLabel: 'Manage Connects',
        icon: Link2,
        toneClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
      };
    default:
      return {
        label: 'Workspace',
        icon: Bell,
        toneClass: 'bg-[var(--surface-muted)] text-[var(--fg-muted)]',
      };
  }
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const session = useAuthStore((s) => s.session);
  const openVerificationModal = useAuthStore((s) => s.openVerificationModal);
  const { jobs } = usePostStore();
  const { loadNotifications: syncGlobalNotifications } = useNotificationStore();
  const addToast = useToastStore((s) => s.addToast);

  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [items, setItems] = useState<NotificationOut[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const failedJobsCount = jobs.filter((j) => j.status === 'failed').length;

  const fetchPage = useCallback(
    async (targetPage: number, unreadOnly: boolean, append: boolean) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const res = await notificationService.listNotifications({
          page: targetPage,
          page_size: 20,
          unread_only: unreadOnly,
        });
        setItems((prev) => (append ? [...prev, ...res.items] : res.items));
        setUnreadCount(res.unread_count);
        setTotalCount(res.pagination.total);
        setPage(res.pagination.page);
        setHasNext(res.pagination.has_next);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Unable to load notifications right now.'));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    const unreadOnly = filter === 'unread';
    void notificationService
      .listNotifications({ page: 1, page_size: 20, unread_only: unreadOnly })
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setUnreadCount(res.unread_count);
        setTotalCount(res.pagination.total);
        setPage(res.pagination.page);
        setHasNext(res.pagination.has_next);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Unable to load notifications right now.'));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);

  const handleFilterChange = (next: 'all' | 'unread') => {
    if (next === filter) return;
    setLoading(true);
    setFilter(next);
  };

  const handleRefresh = async () => {
    await Promise.all([fetchPage(1, filter === 'unread', false), syncGlobalNotifications()]);
  };

  const handleMarkRead = async (n: NotificationOut) => {
    if (n.is_read || busyId === n.id) return;
    setBusyId(n.id);
    try {
      const updated = await notificationService.markRead(n.id);
      setItems((prev) =>
        filter === 'unread'
          ? prev.filter((item) => item.id !== n.id)
          : prev.map((item) => (item.id === n.id ? updated : item)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      if (filter === 'unread') {
        setTotalCount((c) => Math.max(0, c - 1));
      }
      await syncGlobalNotifications();
    } catch (err) {
      addToast({
        title: 'Unable to update notification',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await notificationService.markAllRead();
      const nowIso = new Date().toISOString();
      setItems((prev) =>
        filter === 'unread'
          ? []
          : prev.map((item) => ({
              ...item,
              is_read: true,
              read_at: item.read_at ?? nowIso,
            })),
      );
      setUnreadCount(0);
      if (filter === 'unread') {
        setTotalCount(0);
      }
      await syncGlobalNotifications();
      addToast({ title: 'All notifications marked as read', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Unable to mark notifications read',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setMarkingAll(false);
    }
  };

  const handleOpenAction = (n: NotificationOut) => {
    if (!n.is_read) {
      void handleMarkRead(n);
    }
    if (n.type === 'email_verification_reminder') {
      openVerificationModal();
    } else if (n.type === 'token_expiring' || n.type === 'reconnect_required') {
      navigate('/app/connects');
    } else if (
      n.type === 'publish_success' ||
      n.type === 'publish_failure' ||
      n.type === 'partial_publish'
    ) {
      navigate('/app/history');
    } else if (n.type === 'scheduled_reminder') {
      navigate('/app/scheduling');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[var(--fg-ink)] sm:text-2xl">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="inline-flex items-center rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs font-bold text-[#1B1B1B]">
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-[var(--fg-muted)] sm:text-sm">
            Security alerts, publishing updates, token reminders, and workspace notices in IST.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleRefresh()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--fg-ink)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] disabled:opacity-60"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              disabled={markingAll}
              onClick={() => void handleMarkAllRead()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 disabled:opacity-60"
            >
              {markingAll ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <CheckCheck size={14} />
              )}
              Mark all read
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2">
        <div role="tablist" aria-label="Filter notifications" className="flex items-center gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            onClick={() => handleFilterChange('all')}
            className={`min-h-8 rounded-xl px-3.5 text-xs font-semibold transition ${
              filter === 'all'
                ? 'bg-[var(--accent)] text-[#1B1B1B]'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
            }`}
          >
            All
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'unread'}
            onClick={() => handleFilterChange('unread')}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition ${
              filter === 'unread'
                ? 'bg-[var(--accent)] text-[#1B1B1B]'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
            }`}
          >
            <span>Unread</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                filter === 'unread'
                  ? 'bg-[#1B1B1B]/15 text-[#1B1B1B]'
                  : 'bg-[var(--surface-muted)] text-[var(--fg-ink)]'
              }`}
            >
              {unreadCount}
            </span>
          </button>
        </div>

        <span className="px-2 text-[11px] font-medium text-[var(--fg-muted)]">
          {totalCount} {totalCount === 1 ? 'notification' : 'notifications'}
        </span>
      </div>

      {/* Priority Workspace Reminders */}
      {(!session?.isVerified || failedJobsCount > 0) && (
        <section aria-label="Action required reminders" className="space-y-2.5">
          {!session?.isVerified && (
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5 sm:flex-row sm:items-center sm:p-4">
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[#1B1B1B]">
                  <MailCheck size={16} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--fg-ink)] sm:text-sm">
                    Verify your email address
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                    Complete email verification for {session?.email} to unlock connecting social
                    channels and publishing.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={openVerificationModal}
                className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90"
              >
                Verify Email <ArrowRight size={13} />
              </button>
            </div>
          )}

          {failedJobsCount > 0 && (
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 sm:flex-row sm:items-center sm:p-4">
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                  <AlertTriangle size={16} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--fg-ink)] sm:text-sm">
                    {failedJobsCount} failed publishing {failedJobsCount === 1 ? 'job' : 'jobs'} to
                    review
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                    Check error details or retry failed publications from your Publishing History.
                  </p>
                </div>
              </div>
              <Link
                to="/app/history"
                className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-xs font-semibold text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)]"
              >
                Open History <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </section>
      )}

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-[var(--fg-ink)]"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1 font-semibold hover:bg-[var(--surface-hover)]"
          >
            Try again
          </button>
        </div>
      )}

      {/* Notification List */}
      <section
        aria-label="Notifications feed"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 sm:p-4"
      >
        {loading ? (
          <div className="flex min-h-48 items-center justify-center gap-2 text-xs text-[var(--fg-muted)]">
            <Loader2 size={16} className="animate-spin text-[var(--accent)]" />
            <span>Loading notifications...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-8 text-center">
            <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--fg-muted)]">
              <Bell size={18} />
            </span>
            <p className="mt-3 text-sm font-semibold text-[var(--fg-ink)]">
              {filter === 'unread' ? 'All caught up!' : 'No notifications yet'}
            </p>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              {filter === 'unread'
                ? 'You have read all workspace notifications.'
                : 'Alerts for account security, connected platforms, and scheduled or published posts will appear here.'}
            </p>
            {filter === 'unread' && (
              <button
                type="button"
                onClick={() => handleFilterChange('all')}
                className="mt-3 inline-flex min-h-9 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface-muted)] px-3.5 text-xs font-semibold text-[var(--fg-ink)] hover:bg-[var(--surface-hover)]"
              >
                View all notifications
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((n) => {
              const meta = getNotificationMeta(n.type);
              const Icon = meta.icon;
              const hasRouteAction = Boolean(meta.actionLabel);

              return (
                <article
                  key={n.id}
                  className={`rounded-xl border p-3.5 transition sm:p-4 ${
                    n.is_read
                      ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-90'
                      : 'border-[var(--accent-border)] bg-[var(--bg-canvas)] shadow-sm'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.toneClass}`}
                      aria-hidden="true"
                    >
                      <Icon size={16} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <h2 className="text-xs font-bold text-[var(--fg-ink)] sm:text-sm">
                            {n.title}
                          </h2>
                          <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">
                            {meta.label}
                          </span>
                          {!n.is_read && (
                            <span
                              aria-label="Unread"
                              className="inline-flex h-2 w-2 rounded-full bg-[var(--accent)]"
                            />
                          )}
                        </div>

                        <span className="text-[11px] font-medium text-[var(--fg-subtle)]">
                          {formatIstDateTime(n.created_at)}
                        </span>
                      </div>

                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)] sm:text-[13px]">
                        {n.message}
                      </p>

                      {(hasRouteAction || !n.is_read) && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {hasRouteAction && (
                            <button
                              type="button"
                              onClick={() => handleOpenAction(n)}
                              className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[var(--accent)] px-3 text-[11px] font-semibold text-[#1B1B1B] transition hover:opacity-90"
                            >
                              <span>{meta.actionLabel}</span>
                              <ArrowRight size={12} />
                            </button>
                          )}

                          {!n.is_read && (
                            <button
                              type="button"
                              disabled={busyId === n.id}
                              onClick={() => void handleMarkRead(n)}
                              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-muted)] px-3 text-[11px] font-semibold text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)] disabled:opacity-60"
                            >
                              {busyId === n.id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <Check size={12} />
                              )}
                              Mark as read
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {hasNext && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void fetchPage(page + 1, filter === 'unread', true)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-5 text-xs font-semibold text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)] disabled:opacity-60"
                >
                  {loadingMore && <Loader2 size={14} className="animate-spin" />}
                  <span>{loadingMore ? 'Loading more...' : 'Load more notifications'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
