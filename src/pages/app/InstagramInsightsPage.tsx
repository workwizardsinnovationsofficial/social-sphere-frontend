import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Heart,
  Info,
  Loader2,
  MessageCircle,
  MousePointerClick,
  Pause,
  Play,
  RefreshCw,
  Repeat2,
  Send,
  ShieldAlert,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PublicationDeleteModal } from '../../components/history/PublicationDeleteModal';
import {
  AnalyticsSyncBadge,
  PlatformPill,
  ProviderStatusBadge,
  PublicationStatusBadge,
} from '../../components/history/PublicationStatusBadges';
import { TextPostPreviewCard } from '../../components/history/TextPostPreviewCard';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PLATFORM_LABELS, PlatformIcon } from '../../components/ui/PlatformIcon';
import { SocialAvatar } from '../../components/ui/SocialAvatar';
import { getPlatformAnalyticsConfig } from '../../config/platformAnalyticsConfig';
import { useSocialAccountActions } from '../../hooks/useSocialAccountActions';
import { analyticsService } from '../../services/analyticsService';
import { getApiErrorMessage } from '../../services/apiClient';
import { useAccountStore } from '../../store/accountStore';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import type {
  DeletePublicationMode,
  InsightsTrendsOut,
  InstagramCommentOut,
  InstagramCommentsListOut,
  InstagramInsightsOut,
  MetricAvailabilityEntry,
} from '../../types/api';
import { subscribeSocialConnectResult } from '../../utils/oauthPopup';

function formatMetricNumber(val: number | null | undefined): string {
  if (val === null || val === undefined) return '—';
  return val.toLocaleString();
}

function getAvailabilityBadge(entry?: MetricAvailabilityEntry): string | null {
  if (!entry || entry.status === 'available') return null;
  switch (entry.status) {
    case 'expired':
      return 'Expired';
    case 'permission_required':
      return 'Permission required';
    case 'unsupported':
      return 'Not supported by API';
    case 'temporarily_failed':
      return 'Temporarily failed';
    case 'processing':
      return 'Processing';
    case 'stale':
      return 'Stale cache';
    case 'pending':
      return 'Pending sync';
    default:
      return 'Unavailable';
  }
}

function formatSecondsDuration(secs?: number | null): string {
  if (secs === null || secs === undefined) return '—';
  const rounded = Math.round(secs);
  if (rounded < 60) return `${secs.toFixed(1)}s`;
  const m = Math.floor(rounded / 60);
  const s = rounded % 60;
  return `${m}m ${s}s`;
}

function formatMinutesWatched(mins?: number | null): string {
  if (mins === null || mins === undefined) return '—';
  if (mins < 60) return `${mins.toFixed(1)} min`;
  const h = Math.floor(mins / 60);
  const rem = Math.round(mins % 60);
  return `${h}h ${rem}m`;
}

function ContentTypeTitle(type: string, platform?: string): string {
  const platName =
    platform && platform in PLATFORM_LABELS
      ? `${PLATFORM_LABELS[platform as keyof typeof PLATFORM_LABELS]} `
      : '';
  if (type === 'reel') return `${platName}Reel Insights`;
  if (type === 'story') return `${platName}Story Insights`;
  if (type === 'carousel') return `${platName}Carousel Insights`;
  if (type === 'shorts') return `${platName}Shorts Insights`;
  if (type === 'video') return `${platName}Video Insights`;
  if (type === 'image_pin' || type === 'video_pin' || type === 'pin') {
    return `${platName}Pin Insights`;
  }
  return `${platName}Post Insights`;
}

function BreakdownDonut({
  title,
  total,
  followers,
  nonFollowers,
  followersPct,
  nonFollowersPct,
  supported,
  unavailableReason,
}: {
  title: string;
  total: number | null;
  followers: number | null;
  nonFollowers: number | null;
  followersPct: number | null;
  nonFollowersPct: number | null;
  supported: boolean;
  unavailableReason: string | null;
}) {
  if (!supported || followersPct === null || nonFollowersPct === null) {
    const isZeroKnown = supported && total === 0;
    return (
      <div className="flex flex-col items-center justify-center py-4 text-center">
        <div className="relative h-32 w-32">
          <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" aria-label={`${title} breakdown`}>
            <circle
              cx="70"
              cy="70"
              r={54}
              fill="none"
              stroke="currentColor"
              className="text-[var(--border-strong)]/40"
              strokeWidth="10"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[11px] font-medium text-[var(--fg-muted)]">{title}</span>
            <span className="mt-0.5 text-xl font-bold tabular-nums text-[var(--fg-ink)]">
              {formatMetricNumber(total)}
            </span>
          </div>
        </div>
        <div className="mt-3 w-full space-y-1.5 text-xs">
          <div className="flex items-center justify-between text-[var(--fg-muted)]">
            <span>Followers</span>
            <span className="font-semibold tabular-nums">—</span>
          </div>
          <div className="flex items-center justify-between text-[var(--fg-muted)]">
            <span>Non-followers</span>
            <span className="font-semibold tabular-nums">—</span>
          </div>
        </div>
        <p className="mt-2.5 text-[11px] text-[var(--fg-muted)]">
          {isZeroKnown
            ? `No ${title.toLowerCase()} recorded yet.`
            : unavailableReason || 'Follower breakdown is not available for this publication.'}
        </p>
      </div>
    );
  }

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const fLen = Math.max(0, Math.min(100, followersPct)) / 100 * circumference;
  const nfLen = Math.max(0, circumference - fLen);

  return (
    <div className="space-y-3">
      <div className="flex justify-center">
        <div className="relative h-36 w-36">
          <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" aria-label={`${title} breakdown chart`}>
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="#2F5E38"
              strokeWidth="10"
              strokeDasharray={`${nfLen} ${circumference}`}
              strokeDashoffset={-fLen}
              strokeLinecap="round"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="#7FB23A"
              strokeWidth="10"
              strokeDasharray={`${fLen} ${circumference}`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-medium text-[var(--fg-muted)]">{title}</span>
            <span className="mt-0.5 text-2xl font-bold tracking-tight tabular-nums text-[var(--fg-ink)]">
              {formatMetricNumber(total)}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 font-medium text-[var(--fg-ink)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#7FB23A]" />
            Followers
          </span>
          <span className="font-semibold tabular-nums text-[var(--fg-ink)]">
            {followersPct.toFixed(1)}% ({formatMetricNumber(followers)})
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 font-medium text-[var(--fg-ink)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2F5E38]" />
            Non-followers
          </span>
          <span className="font-semibold tabular-nums text-[var(--fg-ink)]">
            {nonFollowersPct.toFixed(1)}% ({formatMetricNumber(nonFollowers)})
          </span>
        </div>
      </div>
    </div>
  );
}

type TrendMetricKey =
  | 'views'
  | 'reach'
  | 'total_interactions'
  | 'likes'
  | 'comments'
  | 'shares'
  | 'saves';

function TrendsSvgChart({
  trends,
  metricKey,
}: {
  trends: InsightsTrendsOut;
  metricKey: TrendMetricKey;
}) {
  const validPoints = trends.points.filter((pt) => typeof pt[metricKey] === 'number');
  if (!trends.has_enough_points || validPoints.length < 2) {
    const singlePt = validPoints.length === 1 ? validPoints[0] : trends.points[0] ?? null;
    const singleVal = singlePt ? singlePt[metricKey] : null;
    return (
      <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-4 text-xs text-[var(--fg-muted)]">
        <p className="font-semibold text-[var(--fg-ink)]">Historical snapshot trend</p>
        <p className="mt-1">{trends.note}</p>
        {singlePt && (
          <p className="mt-2 text-[11px] text-[var(--fg-ink)]">
            Latest collected snapshot ({singlePt.label_ist}):{' '}
            <span className="font-semibold tabular-nums">
              {typeof singleVal === 'number' ? singleVal.toLocaleString() : 'Unavailable'}
            </span>
          </p>
        )}
      </div>
    );
  }

  const values = validPoints.map((p) => Number(p[metricKey] ?? 0));
  const maxVal = Math.max(...values, 1);
  const minVal = Math.min(...values, 0);
  const span = Math.max(maxVal - minVal, 1);

  const width = 680;
  const height = 210;
  const padX = 36;
  const padY = 22;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const coords = validPoints.map((pt, idx) => {
    const x = padX + (idx / Math.max(1, validPoints.length - 1)) * innerW;
    const y = padY + innerH - ((Number(pt[metricKey] ?? 0) - minVal) / span) * innerH;
    return { x, y, pt, val: Number(pt[metricKey] ?? 0) };
  });

  const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const area = `${coords[0].x.toFixed(1)},${height - padY} ${polyline} ${coords[coords.length - 1].x.toFixed(1)},${height - padY}`;

  return (
    <div className="space-y-2">
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-52 min-w-[460px] w-full">
          <defs>
            <linearGradient id="igTrendFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#7FB23A" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#7FB23A" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0, 0.5, 1].map((t) => {
            const yPos = padY + innerH * (1 - t);
            const valLabel = Math.round(minVal + span * t);
            return (
              <g key={t}>
                <line
                  x1={padX}
                  x2={width - padX}
                  y1={yPos}
                  y2={yPos}
                  stroke="currentColor"
                  className="text-[var(--border-subtle)]"
                  strokeDasharray="3 3"
                />
                <text
                  x={4}
                  y={yPos + 4}
                  fontSize="10"
                  fill="currentColor"
                  className="text-[var(--fg-muted)]"
                >
                  {valLabel.toLocaleString()}
                </text>
              </g>
            );
          })}
          <polygon points={area} fill="url(#igTrendFill)" />
          <polyline
            fill="none"
            stroke="#7FB23A"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polyline}
          />
          {coords.map((c, idx) => (
            <g key={idx}>
              <circle cx={c.x} cy={c.y} r="4" fill="#7FB23A" stroke="#18181B" strokeWidth="1.5">
                <title>{`${c.pt.label_ist}: ${c.val.toLocaleString()}`}</title>
              </circle>
            </g>
          ))}
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--fg-muted)]">
        <span>First snapshot: {validPoints[0].label_ist}</span>
        <span>Latest snapshot: {validPoints[validPoints.length - 1].label_ist}</span>
      </div>
    </div>
  );
}

export function InstagramInsightsPage() {
  const { publicationId = '' } = useParams<{ publicationId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const session = useAuthStore((s) => s.session);
  const addToast = useToastStore((s) => s.addToast);
  const syncAccounts = useAccountStore((s) => s.syncAll);
  const cleanupPopupWatcherRef = useRef<(() => void) | null>(null);

  const [insights, setInsights] = useState<InstagramInsightsOut | null>(null);
  const [trends, setTrends] = useState<InsightsTrendsOut | null>(null);
  const [commentsData, setCommentsData] = useState<InstagramCommentsListOut | null>(null);
  const [commentItems, setCommentItems] = useState<InstagramCommentOut[]>([]);

  const targetPlatform = insights?.platform ?? 'instagram';
  const targetPlatformLabel = PLATFORM_LABELS[targetPlatform] ?? targetPlatform;

  const {
    busyAccountId: reconnectingAccountId,
    clearBusy: clearReconnectBusy,
    handleReconnect,
  } = useSocialAccountActions({
    platform: targetPlatform,
    onRefreshAccounts: syncAccounts,
    onError: (msg) => {
      if (msg) {
        addToast({
          title: `${targetPlatformLabel} reconnect failed`,
          description: msg,
          variant: 'error',
        });
      }
    },
    cleanupPopupWatcherRef,
  });

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  const [slideIdx, setSlideIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [audienceTab, setAudienceTab] = useState<'gender' | 'age' | 'country' | 'city'>('gender');
  const [trendRange, setTrendRange] = useState<'since_publication' | '7d' | '30d'>('since_publication');
  const [trendMetric, setTrendMetric] = useState<TrendMetricKey>('views');

  // Comments interactions
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [loadingMoreComments, setLoadingMoreComments] = useState(false);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [moderatingCommentId, setModeratingCommentId] = useState<string | null>(null);
  const [deleteConfirmCommentId, setDeleteConfirmCommentId] = useState<string | null>(null);

  const backSearch =
    typeof (location.state as { historySearch?: string } | null)?.historySearch === 'string'
      ? (location.state as { historySearch: string }).historySearch
      : '';

  const loadComments = useCallback(
    async (pubId: string, cursor?: string) => {
      if (!cursor) setCommentsLoading(true);
      else setLoadingMoreComments(true);
      try {
        const res = await analyticsService.getPublicationComments(pubId, {
          limit: 25,
          after: cursor,
        });
        setCommentsData(res);
        setCommentItems((prev) => (cursor ? [...prev, ...res.items] : res.items));
      } catch {
        setCommentsData(null);
      } finally {
        setCommentsLoading(false);
        setLoadingMoreComments(false);
      }
    },
    [],
  );

  const loadAllForPublication = useCallback(async () => {
    if (!publicationId || !session?.isVerified) return;
    setLoading(true);
    setPageError(null);
    setSlideIdx(0);
    setIsPlaying(false);
    try {
      const [ins, tr] = await Promise.all([
        analyticsService.getPublicationInsights(publicationId),
        analyticsService
          .getPublicationTrends(publicationId, { range: trendRange })
          .catch(() => null),
      ]);
      setInsights(ins);
      setCooldownLeft(ins.refresh_cooldown_remaining_seconds ?? 0);
      setTrends(tr);

      if (ins.platform === 'instagram' && ins.content_type !== 'story') {
        void loadComments(publicationId);
      } else {
        setCommentsData(null);
        setCommentItems([]);
      }
    } catch (err) {
      setPageError(getApiErrorMessage(err, 'Unable to load Instagram publication insights.'));
    } finally {
      setLoading(false);
    }
  }, [publicationId, session?.isVerified, trendRange, loadComments]);

  useEffect(() => {
    void loadAllForPublication();
  }, [loadAllForPublication]);

  const hasInsights = Boolean(insights);
  const insightsUpdatedAt = insights?.last_updated_at;
  useEffect(() => {
    if (!publicationId || !hasInsights) return;
    void analyticsService
      .getPublicationTrends(publicationId, { range: trendRange })
      .then((t) => setTrends(t))
      .catch(() => undefined);
  }, [publicationId, trendRange, hasInsights, insightsUpdatedAt]);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownLeft((c) => Math.max(0, c - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownLeft]);

  const handleRefresh = useCallback(async () => {
    if (!publicationId || refreshing || cooldownLeft > 0 || insights?.account_disconnected) return;
    setRefreshing(true);
    try {
      const updated = await analyticsService.refreshPublicationInsights(publicationId);
      setInsights(updated);
      setCooldownLeft(updated.refresh_cooldown_remaining_seconds ?? 0);
      const updatedLabel = PLATFORM_LABELS[updated.platform] ?? updated.platform;
      if (updated.account_disconnected) {
        addToast({
          title: 'Account disconnected',
          description:
            updated.disconnected_message ||
            'Account disconnected. Reconnect this account to refresh insights.',
          variant: 'warning',
        });
      } else if (updated.permission_required) {
        addToast({
          title: `${updatedLabel} insights permission missing`,
          description:
            updated.safe_error ||
            `Reconnect your ${updatedLabel} account to grant required insights permissions.`,
          variant: 'warning',
        });
      } else if (updated.stale_warning) {
        addToast({
          title: 'Cached insights preserved',
          description: updated.stale_warning,
          variant: 'warning',
        });
      } else {
        addToast({
          title: 'Insights refreshed',
          description: `Synchronized from ${updatedLabel} API (${updated.provider_api_version}).`,
          variant: 'success',
        });
      }
      if (updated.platform === 'instagram' && updated.content_type !== 'story') {
        void loadComments(publicationId);
      }
      void analyticsService
        .getPublicationTrends(publicationId, { range: trendRange })
        .then((t) => setTrends(t))
        .catch(() => undefined);
    } catch (err) {
      addToast({
        title: 'Refresh failed',
        description: getApiErrorMessage(err, 'Could not refresh live insights.'),
        variant: 'error',
      });
    } finally {
      setRefreshing(false);
    }
  }, [publicationId, refreshing, cooldownLeft, insights?.account_disconnected, trendRange, addToast, loadComments]);

  const handleSyncStatus = useCallback(async () => {
    if (!publicationId || checkingStatus || insights?.account_disconnected) return;
    setCheckingStatus(true);
    try {
      const res = await analyticsService.syncPublicationStatus(publicationId);
      setInsights((prev) =>
        prev
          ? {
              ...prev,
              publication_status: res.publication_status,
              publication_status_reason: res.reason,
              publication_status_checked_at: res.checked_at,
              permalink: res.external_post_url ?? prev.permalink,
            }
          : prev,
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
      setCheckingStatus(false);
    }
  }, [publicationId, checkingStatus, insights?.account_disconnected, addToast]);

  const handleDeletePublication = useCallback(
    async (mode: DeletePublicationMode) => {
      if (!publicationId) return;
      try {
        const res = await analyticsService.deletePublication(publicationId, mode, true);
        if (res.removed_from_history) {
          addToast({ title: 'Removed from History', description: res.message, variant: 'success' });
          navigate(`/app/history${backSearch}`);
          return;
        }
        if (res.deleted_from_provider) {
          setInsights((prev) =>
            prev
              ? {
                  ...prev,
                  publication_status: res.publication_status,
                  publication_status_reason: res.message,
                }
              : prev,
          );
          addToast({
            title: 'Deleted from social media',
            description: res.message,
            variant: 'success',
          });
        } else {
          addToast({
            title: 'Manual deletion required',
            description: res.message,
            variant: 'warning',
          });
        }
      } catch (err) {
        addToast({
          title: 'Delete failed',
          description: getApiErrorMessage(err),
          variant: 'error',
        });
      }
    },
    [publicationId, addToast, navigate, backSearch],
  );

  useEffect(() => {
    return () => {
      cleanupPopupWatcherRef.current?.();
      cleanupPopupWatcherRef.current = null;
    };
  }, []);

  useEffect(() => {
    return subscribeSocialConnectResult((payload) => {
      if (payload.provider !== targetPlatform) return;
      cleanupPopupWatcherRef.current?.();
      cleanupPopupWatcherRef.current = null;
      clearReconnectBusy();
      void syncAccounts();
      if (!payload.ok) {
        addToast({
          title: `${targetPlatformLabel} reconnect failed`,
          description: payload.error || 'Reconnect cancelled or failed.',
          variant: 'error',
        });
        return;
      }
      if (publicationId) {
        setCooldownLeft(0);
        void analyticsService
          .refreshPublicationInsights(publicationId)
          .then((updated) => {
            setInsights(updated);
            setCooldownLeft(updated.refresh_cooldown_remaining_seconds ?? 0);
            if (updated.permission_required) {
              addToast({
                title: 'Reconnected without insights permission',
                description:
                  updated.safe_error ||
                  'Provider returned an OAuth token without required insights permissions.',
                variant: 'warning',
              });
            } else {
              addToast({
                title: `${targetPlatformLabel} permissions verified`,
                description: `Live ${targetPlatformLabel} Insights synchronized.`,
                variant: 'success',
              });
            }
            if (updated.platform === 'instagram' && updated.content_type !== 'story') {
              void loadComments(publicationId);
            }
            void analyticsService
              .getPublicationTrends(publicationId, { range: trendRange })
              .then((t) => setTrends(t))
              .catch(() => undefined);
          })
          .catch(() => {
            void loadAllForPublication();
          });
      }
    });
  }, [clearReconnectBusy, syncAccounts, addToast, publicationId, trendRange, loadComments, loadAllForPublication, targetPlatform, targetPlatformLabel]);

  useEffect(() => {
    const reconnectedProvider = searchParams.get('reconnected');
    if (reconnectedProvider !== targetPlatform || !publicationId) return;
    const next = new URLSearchParams(searchParams);
    next.delete('reconnected');
    setSearchParams(next, { replace: true });
    setCooldownLeft(0);
    void syncAccounts();
    void analyticsService
      .refreshPublicationInsights(publicationId)
      .then((updated) => {
        setInsights(updated);
        setCooldownLeft(updated.refresh_cooldown_remaining_seconds ?? 0);
        void analyticsService
          .getPublicationTrends(publicationId, { range: trendRange })
          .then((t) => setTrends(t))
          .catch(() => undefined);
      })
      .catch(() => undefined);
  }, [searchParams, setSearchParams, publicationId, trendRange, syncAccounts, targetPlatform]);

  const handleReplySubmit = async (e: FormEvent, commentId: string) => {
    e.preventDefault();
    const msg = replyDraft.trim();
    if (!msg || !publicationId || submittingReply) return;
    setSubmittingReply(true);
    try {
      await analyticsService.replyToPublicationComment(publicationId, commentId, msg);
      setReplyTargetId(null);
      setReplyDraft('');
      addToast({ title: 'Reply posted to Instagram', variant: 'success' });
      void loadComments(publicationId);
    } catch (err) {
      addToast({
        title: 'Reply failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleModerate = async (commentId: string, action: 'hide' | 'unhide' | 'delete', confirm = false) => {
    if (!publicationId || moderatingCommentId) return;
    setModeratingCommentId(commentId);
    try {
      await analyticsService.moderatePublicationComment(publicationId, commentId, action, confirm);
      addToast({
        title: action === 'delete' ? 'Comment deleted' : action === 'hide' ? 'Comment hidden' : 'Comment unhidden',
        variant: 'success',
      });
      void loadComments(publicationId);
    } catch (err) {
      addToast({
        title: 'Moderation failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setModeratingCommentId(null);
      setDeleteConfirmCommentId(null);
    }
  };

  // Build resolved media slides combining stored R2 assets and provider media URLs cleanly
  const previewSlides = useMemo(() => {
    if (!insights) return [];
    const stored = insights.media_items ?? [];
    const provChildren = insights.provider_media?.children ?? [];
    if (stored.length > 0) {
      return stored.map((item, idx) => {
        const provUrl =
          (provChildren[idx] && (provChildren[idx].media_url || provChildren[idx].thumbnail_url)) ||
          (idx === 0 ? insights.provider_media?.media_url || insights.provider_media?.thumbnail_url : null);
        // Prefer original high-res R2 media when stored; never downgrade UI media to a compressed thumbnail
        const r2Primary = item.original_url || item.preview_url || null;
        const primaryUrl = r2Primary || provUrl || item.thumbnail_url || null;
        return {
          key: item.id || `slide-${idx}`,
          mediaType: item.media_type,
          url: primaryUrl,
          posterUrl: item.thumbnail_url || insights.provider_media?.thumbnail_url || null,
          isStoredFallback: !provUrl && Boolean(r2Primary),
          width: item.width,
          height: item.height,
          mimeType: item.mime_type,
          fileSizeBytes: item.file_size_bytes ?? null,
        };
      });
    }
    if (provChildren.length > 0) {
      return provChildren.map((ch, idx) => ({
        key: ch.id || `prov-${idx}`,
        mediaType: ch.media_type,
        url: ch.media_url || ch.thumbnail_url || null,
        posterUrl: ch.thumbnail_url || null,
        isStoredFallback: false,
      }));
    }
    if (insights.provider_media?.media_url || insights.provider_media?.thumbnail_url) {
      return [
        {
          key: 'prov-main',
          mediaType: insights.content_type === 'reel' ? 'video' : 'image',
          url: insights.provider_media.media_url || insights.provider_media.thumbnail_url || null,
          posterUrl: insights.provider_media.thumbnail_url || null,
          isStoredFallback: false,
        },
      ];
    }
    return [];
  }, [insights]);

  const activeSlide = previewSlides[Math.min(slideIdx, Math.max(0, previewSlides.length - 1))] ?? null;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-14 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]" />
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] lg:col-span-5" />
          <div className="h-96 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] lg:col-span-7" />
        </div>
        <div className="h-64 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]" />
      </div>
    );
  }

  if (pageError || !insights) {
    return (
      <div className="space-y-4">
        <Link
          to={`/app/history${backSearch}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)]"
        >
          <ArrowLeft size={14} /> Back to History
        </Link>
        <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 text-center">
          <p className="text-sm font-bold text-[var(--fg-ink)]">Insights unavailable</p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            {pageError || 'This publication record could not be loaded.'}
          </p>
          <button
            type="button"
            onClick={() => void loadAllForPublication()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#1B1B1B]"
          >
            <RefreshCw size={12} /> Try Again
          </button>
        </div>
      </div>
    );
  }

  const acct = insights.connected_account;
  const ov = insights.overview;
  const eng = insights.engagement;
  const avail = insights.metric_availability;
  const plat = insights.platform;
  const platConfig = getPlatformAnalyticsConfig(plat, insights.content_type);
  const isReel = insights.content_type === 'reel';
  const isStory = insights.content_type === 'story';
  const isShorts = Boolean(insights.is_shorts || insights.content_type === 'shorts');
  const isDisconnected = Boolean(insights.account_disconnected);
  const isDeleted =
    insights.publication_status === 'deleted_externally' ||
    insights.publication_status === 'deleted_through_socialsphere';
  const isTextOnly =
    insights.content_type === 'text' &&
    previewSlides.length === 0 &&
    insights.media_items.length === 0;
  const yt = insights.youtube_metrics;
  const pm = insights.platform_metrics;
  const reactionsBreakdown = insights.reactions_breakdown ?? pm?.reactions_breakdown ?? {};
  const reactionsEntries = Object.entries(reactionsBreakdown).filter(([, count]) => typeof count === 'number' && count > 0);

  const kpiCards =
    plat === 'youtube'
      ? [
          {
            label: 'Views',
            val: formatMetricNumber(yt?.views ?? ov.views),
            hint:
              typeof (yt?.engaged_views ?? pm?.engaged_views) === 'number'
                ? `${isShorts ? 'YouTube Shorts views' : 'Total YouTube video views'} • Engaged: ${(yt?.engaged_views ?? pm?.engaged_views)?.toLocaleString()}`
                : isShorts
                  ? 'YouTube Shorts views'
                  : 'Total YouTube video views',
            badge: getAvailabilityBadge(avail.views),
          },
          {
            label: 'Watch Time',
            val: formatMinutesWatched(yt?.estimated_minutes_watched ?? pm?.estimated_minutes_watched),
            hint: 'Estimated cumulative minutes watched',
            badge: getAvailabilityBadge(avail.estimated_minutes_watched),
          },
          {
            label: 'Avg View Duration',
            val: formatSecondsDuration(yt?.average_view_duration_seconds ?? pm?.average_view_duration_seconds),
            hint: 'Average playback length per view',
            badge: getAvailabilityBadge(avail.average_view_duration_seconds),
          },
          {
            label: 'Avg % Viewed',
            val:
              yt?.average_view_percentage !== null && yt?.average_view_percentage !== undefined
                ? `${yt.average_view_percentage.toFixed(1)}%`
                : '—',
            hint: 'Average percentage of video watched',
            badge: getAvailabilityBadge(avail.average_view_percentage),
          },
          {
            label: 'Subscribers Gained',
            val: formatMetricNumber(yt?.subscribers_gained ?? pm?.subscribers_gained),
            hint:
              typeof yt?.subscribers_lost === 'number'
                ? `Lost: ${yt.subscribers_lost.toLocaleString()} • Net: ${(yt.net_subscribers ?? 0) >= 0 ? '+' : ''}${yt.net_subscribers ?? 0}`
                : 'New channel subscribers from this video',
            badge: getAvailabilityBadge(avail.subscribers_gained),
          },
        ]
      : plat === 'facebook'
        ? [
            {
              label: isReel ? 'Reel Plays / Views' : 'Views / Impressions',
              val: formatMetricNumber(ov.views ?? ov.impressions),
              hint:
                typeof pm?.video_3s_views === 'number' && isReel
                  ? `Plays on Facebook Reel • 3s+ views: ${pm.video_3s_views.toLocaleString()}`
                  : isReel
                    ? 'Plays and views on this Facebook Reel'
                    : 'Media views / impressions across Facebook',
              badge: getAvailabilityBadge(avail.views ?? avail.impressions),
            },
            {
              label: 'Unique Reach',
              val: formatMetricNumber(ov.accounts_reached),
              hint: 'Unique people who saw this Facebook content',
              badge: getAvailabilityBadge(avail.reach),
            },
            {
              label: ov.interactions_is_calculated
                ? ov.interactions_label || 'Available Interactions'
                : 'Total Interactions',
              val: formatMetricNumber(ov.total_interactions),
              hint: ov.interactions_is_calculated
                ? ov.interactions_formula_note || 'Calculated from available Facebook engagement'
                : 'Reactions, comments, and shares',
              badge: getAvailabilityBadge(avail.total_interactions),
            },
            ...(isReel || insights.content_type === 'video'
              ? [
                  {
                    label: 'Average Watch Time',
                    val: insights.reel_performance.avg_watch_time_formatted ?? '—',
                    hint: 'Average playback duration per view',
                    badge: getAvailabilityBadge(avail.avg_watch_time_ms),
                  },
                ]
              : [
                  {
                    label: 'Post Clicks',
                    val: formatMetricNumber(ov.clicks ?? pm?.clicks),
                    hint: 'Clicks on links, media, or post actions',
                    badge: getAvailabilityBadge(avail.clicks),
                  },
                ]),
          ]
        : plat === 'linkedin'
          ? [
              {
                label: 'Impressions',
                val: formatMetricNumber(ov.impressions ?? ov.views),
                hint: 'Times this LinkedIn post was shown',
                badge: getAvailabilityBadge(avail.impressions),
              },
              {
                label: 'Unique Reach',
                val: formatMetricNumber(ov.accounts_reached),
                hint: 'Unique members reached',
                badge: getAvailabilityBadge(avail.reach),
              },
              {
                label: ov.interactions_is_calculated ? 'Available Interactions' : 'Total Engagement',
                val: formatMetricNumber(ov.total_interactions),
                hint: ov.interactions_formula_note || 'Likes, comments, shares, and clicks',
                badge: getAvailabilityBadge(avail.total_interactions),
              },
              {
                label: 'Link / Post Clicks',
                val: formatMetricNumber(ov.clicks ?? pm?.clicks),
                hint: 'Member clicks recorded on this post',
                badge: getAvailabilityBadge(avail.clicks),
              },
            ]
          : plat === 'x'
            ? [
                {
                  label: 'Views / Impressions',
                  val: formatMetricNumber(ov.impressions ?? ov.views),
                  hint: 'Times this post was viewed on X',
                  badge: getAvailabilityBadge(avail.impressions),
                },
                {
                  label: ov.interactions_is_calculated ? 'Available Interactions' : 'Total Engagements',
                  val: formatMetricNumber(ov.total_interactions),
                  hint: ov.interactions_formula_note || 'Likes, replies, reposts, quotes, and bookmarks',
                  badge: getAvailabilityBadge(avail.total_interactions),
                },
                {
                  label: 'Bookmarks',
                  val: formatMetricNumber(eng.saves),
                  hint: 'Total times saved as bookmark on X',
                  badge: getAvailabilityBadge(avail.saves),
                },
                ...(typeof (ov.clicks ?? pm?.clicks) === 'number'
                  ? [
                      {
                        label: 'Clicks',
                        val: formatMetricNumber(ov.clicks ?? pm?.clicks),
                        hint: 'URL and profile clicks',
                        badge: getAvailabilityBadge(avail.clicks),
                      },
                    ]
                  : []),
              ]
            : plat === 'pinterest'
              ? [
                  {
                    label: 'Pin Impressions',
                    val: formatMetricNumber(ov.impressions ?? ov.views),
                    hint: 'Times this Pin was displayed',
                    badge: getAvailabilityBadge(avail.impressions),
                  },
                  {
                    label: 'Saves',
                    val: formatMetricNumber(eng.saves),
                    hint: 'Times users saved this Pin to a board',
                    badge: getAvailabilityBadge(avail.saves),
                  },
                  {
                    label: 'Pin Clicks',
                    val: formatMetricNumber(pm?.pin_clicks),
                    hint: 'Clicks to view this Pin closeup',
                    badge: getAvailabilityBadge(avail.pin_clicks),
                  },
                  {
                    label: 'Outbound Clicks',
                    val: formatMetricNumber(pm?.outbound_clicks),
                    hint: 'Clicks through to destination website',
                    badge: getAvailabilityBadge(avail.outbound_clicks),
                  },
                ]
              : isReel
                ? [
                    {
                      label: 'Views',
                      val: formatMetricNumber(ov.views),
                      hint: 'Total times this Reel was played or viewed',
                      badge: getAvailabilityBadge(avail.views),
                    },
                    {
                      label: 'Accounts Reached',
                      val: formatMetricNumber(ov.accounts_reached),
                      hint: 'Unique accounts that viewed this video',
                      badge: getAvailabilityBadge(avail.reach),
                    },
                    {
                      label: ov.interactions_is_calculated
                        ? ov.interactions_label || 'Available Interactions'
                        : 'Total Interactions',
                      val: formatMetricNumber(ov.total_interactions),
                      hint: ov.interactions_is_calculated
                        ? ov.interactions_formula_note ||
                          'Partial interactions calculated from available metrics'
                        : 'Likes, comments, shares, saves combined',
                      badge: getAvailabilityBadge(avail.total_interactions),
                    },
                    {
                      label: 'Total Watch Time',
                      val: insights.reel_performance.total_watch_time_formatted ?? '—',
                      hint: 'Cumulative watch duration including replays',
                      badge: getAvailabilityBadge(avail.total_watch_time_ms),
                    },
                    {
                      label: 'Average Watch Time',
                      val: insights.reel_performance.avg_watch_time_formatted ?? '—',
                      hint: 'Average playback duration per view',
                      badge: getAvailabilityBadge(avail.avg_watch_time_ms),
                    },
                  ]
                : isStory
                  ? [
                      {
                        label: 'Views',
                        val: formatMetricNumber(ov.views),
                        hint: 'Total Story frame views',
                        badge: getAvailabilityBadge(avail.views),
                      },
                      {
                        label: 'Accounts Reached',
                        val: formatMetricNumber(ov.accounts_reached),
                        hint: 'Unique accounts that saw this Story',
                        badge: getAvailabilityBadge(avail.reach),
                      },
                      {
                        label: 'Replies',
                        val: formatMetricNumber(ov.replies),
                        hint: 'Direct replies received from viewers',
                        badge: getAvailabilityBadge(avail.replies),
                      },
                      {
                        label: 'Navigation Actions',
                        val: formatMetricNumber(ov.navigation_actions),
                        hint: 'Forward taps, back taps, next story swipes, exits',
                        badge: getAvailabilityBadge(avail.navigation_total),
                      },
                    ]
                  : [
                      {
                        label: 'Views',
                        val: formatMetricNumber(ov.views),
                        hint: 'Total times this post was viewed',
                        badge: getAvailabilityBadge(avail.views),
                      },
                      {
                        label: 'Accounts Reached',
                        val: formatMetricNumber(ov.accounts_reached),
                        hint: 'Unique accounts reached',
                        badge: getAvailabilityBadge(avail.reach),
                      },
                      {
                        label: ov.interactions_is_calculated
                          ? ov.interactions_label || 'Available Interactions'
                          : 'Total Interactions',
                        val: formatMetricNumber(ov.total_interactions),
                        hint: ov.interactions_is_calculated
                          ? ov.interactions_formula_note ||
                            'Partial interactions calculated from available engagement metrics'
                          : 'Likes, comments, shares, saves, reposts',
                        badge: getAvailabilityBadge(avail.total_interactions),
                      },
                      {
                        label: 'Profile Activity',
                        val: formatMetricNumber(ov.profile_activity),
                        hint: 'Profile visits and follows attributed to this post',
                        badge: getAvailabilityBadge(avail.profile_activity),
                      },
                    ];

  const engagementItemsMap: Record<
    string,
    { label: string; val: number | null | undefined; icon: typeof Heart; badge: string | null }
  > = {
    likes: {
      label: plat === 'facebook' ? 'Reactions' : 'Likes',
      val: eng.likes,
      icon: Heart,
      badge: getAvailabilityBadge(avail.likes),
    },
    comments: {
      label: plat === 'x' ? 'Replies' : 'Comments',
      val: eng.comments,
      icon: MessageCircle,
      badge: getAvailabilityBadge(avail.comments),
    },
    shares: {
      label: plat === 'x' ? 'Reposts' : 'Shares',
      val: eng.shares,
      icon: Send,
      badge: getAvailabilityBadge(avail.shares),
    },
    saves: {
      label: plat === 'x' ? 'Bookmarks' : 'Saves',
      val: eng.saves,
      icon: Bookmark,
      badge: getAvailabilityBadge(avail.saves),
    },
    reposts: {
      label: plat === 'x' ? 'Quotes' : 'Reposts',
      val: eng.reposts,
      icon: Repeat2,
      badge: getAvailabilityBadge(avail.reposts),
    },
    clicks: {
      label: 'Clicks',
      val: ov.clicks ?? pm?.clicks,
      icon: MousePointerClick,
      badge: getAvailabilityBadge(avail.clicks),
    },
    pin_clicks: {
      label: 'Pin Clicks',
      val: pm?.pin_clicks,
      icon: MousePointerClick,
      badge: getAvailabilityBadge(avail.pin_clicks),
    },
    outbound_clicks: {
      label: 'Outbound Clicks',
      val: pm?.outbound_clicks,
      icon: ExternalLink,
      badge: getAvailabilityBadge(avail.outbound_clicks),
    },
    replies: {
      label: 'Replies',
      val: eng.replies,
      icon: MessageCircle,
      badge: getAvailabilityBadge(avail.replies),
    },
  };
  const visibleEngagementItems = platConfig.engagementMetrics.map((key) => engagementItemsMap[key]).filter(Boolean);
  const showTrafficSourcesPanel =
    platConfig.showTrafficSources && (plat !== 'facebook' || insights.views_breakdown.top_sources_supported);
  const hasPositiveInteractionsBreakdown = insights.interactions_breakdown.items.some(
    (row) => row.value > 0
  );
  const showInteractionsBreakdownCard =
    platConfig.showFollowerBreakdown || hasPositiveInteractionsBreakdown;

  return (
    <div className="space-y-4">
      {/* Full-Width Header */}
      <header className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:gap-3">
          <Link
            to={`/app/history${backSearch}`}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)]"
          >
            <ArrowLeft size={14} />
            <span>Back to History</span>
          </Link>

          <div className="flex min-w-0 w-full items-center gap-2.5 sm:w-auto">
            <SocialAvatar
              src={acct.profile_image_url}
              alt={acct.display_name || acct.username || PLATFORM_LABELS[insights.platform]}
              className="h-9 w-9 shrink-0 rounded-full border border-[var(--border-subtle)] object-cover"
              fallback={
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                  <PlatformIcon platform={insights.platform} size={16} />
                </span>
              }
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <PlatformPill platform={insights.platform} />
                <h1 className="text-base font-bold tracking-tight text-[var(--fg-ink)] sm:text-lg">
                  {ContentTypeTitle(isShorts ? 'shorts' : insights.content_type, insights.platform)}
                </h1>
                <PublicationStatusBadge
                  status={insights.publication_status || (isDisconnected ? 'account_disconnected' : insights.publishing_status)}
                />
                <ProviderStatusBadge
                  providerStatus={insights.provider_status}
                  publicationStatus={insights.publication_status}
                />
                <AnalyticsSyncBadge status={insights.analytics_sync_status} />
                {isStory && insights.story_status && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      insights.story_status === 'active'
                        ? 'bg-[var(--accent)]/20 text-[var(--fg-ink)]'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    Story {insights.story_status}
                  </span>
                )}
              </div>
              <p className="mt-0.5 break-words text-xs text-[var(--fg-muted)]">
                <span className="font-semibold text-[var(--fg-ink)]">
                  {acct.display_name || PLATFORM_LABELS[insights.platform]}
                </span>
                {acct.username ? ` (@${String(acct.username).replace(/^@/, '')})` : ''}
                {insights.published_date_ist && insights.published_time_ist
                  ? ` • Published ${insights.published_date_ist}, ${insights.published_time_ist}`
                  : ''}
              </p>
            </div>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[var(--fg-muted)] sm:w-auto">
            {insights.last_updated_ist && (
              <span className="inline-flex items-center gap-1">
                <Clock size={12} /> Synced {insights.last_updated_ist}
              </span>
            )}
            {insights.last_attempted_ist && insights.last_attempted_ist !== insights.last_updated_ist && (
              <span>Attempted {insights.last_attempted_ist}</span>
            )}
          </div>
          <button
            type="button"
            disabled={isDisconnected || isDeleted || refreshing || cooldownLeft > 0}
            title={
              isDeleted
                ? 'Publication deleted on social media; live sync disabled.'
                : isDisconnected
                  ? 'Account disconnected. Reconnect this account to refresh insights.'
                  : 'Refresh live analytics from provider'
            }
            onClick={() => void handleRefresh()}
            className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[#1B1B1B] hover:opacity-95 disabled:opacity-50 sm:flex-none"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            <span>
              {refreshing
                ? 'Refreshing...'
                : cooldownLeft > 0
                  ? `Cooldown (${cooldownLeft}s)`
                  : 'Refresh Insights'}
            </span>
          </button>
          <button
            type="button"
            disabled={isDisconnected || insights.publication_status === 'deleted_through_socialsphere' || checkingStatus}
            onClick={() => void handleSyncStatus()}
            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)] disabled:opacity-45"
          >
            <RefreshCw size={12} className={checkingStatus ? 'animate-spin' : ''} />
            <span>Check Status</span>
          </button>
          {insights.permalink && !isDeleted && (
            <a
              href={insights.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)] sm:flex-none"
            >
              <span>View Original Post</span>
              <ExternalLink size={12} />
            </a>
          )}
          <button
            type="button"
            onClick={() => setDeleteModalOpen(true)}
            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-red-500/35 bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-red-600 hover:border-red-500 dark:text-red-400"
          >
            <Trash2 size={12} />
            <span>Delete</span>
          </button>
        </div>
      </header>

      {/* Account Disconnected Notice (exact copy required) */}
      {isDisconnected && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/45 bg-amber-500/10 p-3.5 text-xs text-[var(--fg-ink)]">
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <ShieldAlert size={16} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-bold">
                {insights.disconnected_message ||
                  'Account disconnected. Reconnect this account to refresh insights.'}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--fg-muted)]">
                Previously collected analytics, archived media, and history metadata remain preserved. Actions requiring provider authorization are disabled until the matching account is reconnected.
              </p>
            </div>
          </div>
          {acct?.id && (
            <button
              type="button"
              disabled={Boolean(reconnectingAccountId)}
              onClick={() => void handleReconnect(String(acct.id), insights.platform)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[#1B1B1B] disabled:opacity-50"
            >
              {reconnectingAccountId ? (
                <>
                  <Loader2 size={12} className="animate-spin" />
                  Reconnecting...
                </>
              ) : (
                'Reconnect Account'
              )}
            </button>
          )}
        </div>
      )}

      {/* External Deletion Notice */}
      {insights.publication_status === 'deleted_externally' && (
        <div className="flex items-start gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-[var(--fg-ink)]">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
          <div>
            <p className="font-bold">Deleted directly on {PLATFORM_LABELS[insights.platform]}</p>
            <p className="mt-0.5 text-[var(--fg-muted)]">
              This post was deleted externally on {PLATFORM_LABELS[insights.platform]}. Last successfully collected analytics and archived media are preserved cleanly below.
            </p>
          </div>
        </div>
      )}

      {/* YouTube / Processing Delay Notice */}
      {insights.processing_delay_note && !isDisconnected && (
        <div className="flex items-start gap-2 rounded-2xl border border-sky-500/35 bg-sky-500/10 p-3.5 text-xs text-[var(--fg-ink)]">
          <Info size={15} className="mt-0.5 shrink-0 text-sky-600 dark:text-sky-400" />
          <div>
            <p className="font-bold">Analytics processing in progress</p>
            <p className="mt-0.5 text-[var(--fg-muted)]">{insights.processing_delay_note}</p>
          </div>
        </div>
      )}

      {/* Diagnostic Notices (never hide valid partial metrics) */}
      {insights.permission_required && !isDisconnected && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-[var(--fg-ink)]">
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="min-w-0">
              <p className="font-bold">
                {PLATFORM_LABELS[insights.platform] ?? insights.platform} insights permission required
              </p>
              <p className="mt-0.5 text-[var(--fg-muted)]">
                Missing or revoked scope(s):{' '}
                {insights.missing_permissions.join(', ') || 'insights read permission'}. Reconnect this account to retrieve full analytics.
              </p>
              {insights.safe_error && (
                <p className="mt-1 text-[11px] text-[var(--fg-muted)]">{insights.safe_error}</p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={refreshing || cooldownLeft > 0}
              onClick={() => void handleRefresh()}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[11px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)] disabled:opacity-50"
            >
              {refreshing ? 'Checking...' : 'Retry sync'}
            </button>
            {insights.connected_account?.id ? (
              <button
                type="button"
                disabled={Boolean(reconnectingAccountId)}
                onClick={() =>
                  void handleReconnect(String(insights.connected_account.id), insights.platform)
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[11px] font-semibold text-[#1B1B1B] disabled:opacity-50"
              >
                {reconnectingAccountId ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    Reconnecting...
                  </>
                ) : (
                  'Reconnect Account'
                )}
              </button>
            ) : (
              <Link
                to="/app/connects/accounts"
                className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[11px] font-semibold text-[#1B1B1B]"
              >
                Reconnect Account
              </Link>
            )}
          </div>
        </div>
      )}

      {isStory && insights.story_status === 'expired' && (
        <div className="flex items-start gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3.5 text-xs text-[var(--fg-ink)]">
          <Info size={15} className="mt-0.5 shrink-0 text-[var(--accent)]" />
          <div>
            <p className="font-bold">
              {insights.last_updated_ist
                ? 'Story expired — displaying last collected snapshot'
                : 'Story expired before analytics were collected'}
            </p>
            <p className="mt-0.5 text-[var(--fg-muted)]">
              Stories expire after 24 hours. Stored snapshot metrics are preserved without overwriting with zeros.
            </p>
          </div>
        </div>
      )}

      {isDeleted && (
        <div className="flex flex-wrap items-start gap-2.5 rounded-2xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-[var(--fg-ink)]">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
          <div className="min-w-0">
            <p className="font-bold">
              {insights.publication_status === 'deleted_externally'
                ? 'This publication was deleted on the social platform'
                : 'This publication was deleted through SocialSphere'}
              {insights.deleted_at_ist ? ` (${insights.deleted_at_ist})` : ''}
            </p>
            <p className="mt-0.5 text-[var(--fg-muted)]">
              Published text, archived media, and last collected analytics remain preserved for auditing. Live provider links and sync requests are disabled.
            </p>
          </div>
        </div>
      )}

      {insights.stale_warning &&
        !isDisconnected &&
        !isDeleted &&
        !insights.permission_required &&
        !(isStory && insights.story_status === 'expired') &&
        !insights.processing_delay_note && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-[var(--fg-ink)]">
          <span className="flex items-center gap-2">
            <AlertTriangle size={14} className="shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{insights.stale_warning}</span>
          </span>
          <button
            type="button"
            disabled={refreshing || cooldownLeft > 0}
            onClick={() => void handleRefresh()}
            className="font-semibold text-[var(--accent)] hover:underline disabled:opacity-50"
          >
            Retry sync
          </button>
        </div>
      )}

      {/* SECTION A + SECTION B: Published Media Preview & Performance Overview */}
      <div className="grid items-start gap-4 lg:grid-cols-12">
        {/* SECTION A: Published Media Preview & Caption (or clean Text-Only Preview) */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 lg:col-span-5">
          {isTextOnly ? (
            <div className="space-y-3">
              <TextPostPreviewCard
                platform={insights.platform}
                accountDisplayName={acct.display_name}
                accountUsername={acct.username}
                accountProfileImageUrl={acct.profile_image_url}
                caption={insights.caption}
                publishedDateIst={insights.published_date_ist}
                publishedTimeIst={insights.published_time_ist}
                visibility={insights.visibility}
                contentTypeLabel={isShorts ? 'Shorts' : 'TEXT'}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-[var(--fg-muted)]">
                <span>{PLATFORM_LABELS[insights.platform]} ID: {insights.external_post_id || '—'}</span>
                <span>
                  Account: {acct.display_name || PLATFORM_LABELS[insights.platform]} • {acct.account_type || 'profile'}
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PlatformIcon platform={insights.platform} size={14} />
                  <span className="text-xs font-bold text-[var(--fg-ink)]">
                    @{String(acct.username || insights.platform).replace(/^@/, '')}
                  </span>
                  <span className="rounded-md bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--fg-muted)]">
                    {isShorts ? 'Shorts' : insights.content_type}
                  </span>
                </div>
                {previewSlides.length > 1 && (
                  <span className="text-[11px] font-semibold tabular-nums text-[var(--fg-muted)]">
                    Slide {slideIdx + 1} / {previewSlides.length}
                  </span>
                )}
              </div>

              {/* Media Surface preserving natural proportions without stretching/cropping */}
              <div className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black/95">
                {activeSlide && activeSlide.url ? (
                  activeSlide.mediaType === 'video' ? (
                    <div
                      className={`relative mx-auto w-full ${
                        isReel || isStory || isShorts ? 'aspect-[9/16] max-h-[440px]' : 'aspect-video max-h-[400px]'
                      }`}
                    >
                      <video
                        ref={videoRef}
                        src={activeSlide.url}
                        poster={activeSlide.posterUrl ?? undefined}
                        muted={isMuted}
                        playsInline
                        preload="metadata"
                        onEnded={() => setIsPlaying(false)}
                        className="h-full w-full object-contain"
                      />
                      <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            const vid = videoRef.current;
                            if (!vid) return;
                            if (vid.paused) {
                              void vid.play().catch(() => undefined);
                              setIsPlaying(true);
                            } else {
                              vid.pause();
                              setIsPlaying(false);
                            }
                          }}
                          aria-label={isPlaying ? 'Pause video' : 'Play video'}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-white hover:bg-black"
                        >
                          {isPlaying ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsMuted((m) => !m)}
                          aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-white hover:bg-black"
                        >
                          {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`flex items-center justify-center ${
                        isStory ? 'mx-auto aspect-[9/16] max-h-[440px]' : 'max-h-[460px]'
                      }`}
                    >
                      <img
                        src={activeSlide.url}
                        alt={
                          insights.caption ||
                          `Published ${PLATFORM_LABELS[insights.platform] ?? insights.platform} media`
                        }
                        className="max-h-[460px] w-full object-contain"
                      />
                    </div>
                  )
                ) : (
                  <div className="flex h-52 flex-col items-center justify-center gap-2 text-[var(--fg-muted)]">
                    <FileText size={24} />
                    <p className="text-xs">Provider media preview unavailable (archived or expired).</p>
                  </div>
                )}

                {previewSlides.length > 1 && (
                  <>
                    <button
                      type="button"
                      disabled={slideIdx <= 0}
                      onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                      aria-label="Previous carousel item"
                      className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-black/70 p-1.5 text-white disabled:opacity-30"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      type="button"
                      disabled={slideIdx >= previewSlides.length - 1}
                      onClick={() => setSlideIdx((i) => Math.min(previewSlides.length - 1, i + 1))}
                      aria-label="Next carousel item"
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-black/70 p-1.5 text-white disabled:opacity-30"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </>
                )}
              </div>

              {activeSlide?.isStoredFallback && (
                <p className="mt-1.5 text-[10px] text-[var(--fg-muted)]">
                  Showing authorized SocialSphere high-resolution archive copy (live provider media URL unavailable or expired).
                </p>
              )}

              <div className="mt-3 space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--fg-ink)]">
                  {insights.caption || (
                    <span className="italic text-[var(--fg-muted)]">No caption included.</span>
                  )}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[var(--fg-muted)]">
                  <span>{PLATFORM_LABELS[insights.platform]} ID: {insights.external_post_id || '—'}</span>
                  <span>Account: {acct.display_name || PLATFORM_LABELS[insights.platform]} • {acct.account_type || 'business'}</span>
                </div>
              </div>
            </>
          )}
        </section>

        {/* SECTION B + SECTION C: Platform-Specific Performance Overview & Engagement Row */}
        <div className="space-y-4 lg:col-span-7">
          {plat === 'whatsapp' ? (
            <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <TrendingUp size={15} className="text-[#25D366]" />
                  <h2 className="text-sm font-bold text-[var(--fg-ink)]">
                    WhatsApp Business Message Insights
                  </h2>
                </div>
                <span className="rounded-full bg-[#25D366]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#15803D] dark:text-[#4ADE80]">
                  {insights.whatsapp_details?.message_status || 'accepted'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
                  <p className="text-[10px] font-semibold uppercase text-[var(--fg-muted)]">Sender Business</p>
                  <p className="mt-1 font-bold text-[var(--fg-ink)]">
                    {insights.whatsapp_details?.sender_business_name || acct.display_name || 'WhatsApp Business'}
                  </p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    {insights.whatsapp_details?.sender_phone || acct.username || '—'}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
                  <p className="text-[10px] font-semibold uppercase text-[var(--fg-muted)]">Recipient (Masked)</p>
                  <p className="mt-1 font-mono font-bold text-[var(--fg-ink)]">
                    {insights.whatsapp_details?.recipient_masked || 'Hidden'}
                  </p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    Type: {insights.whatsapp_details?.message_type || insights.content_type}
                    {insights.whatsapp_details?.template_name ? ` (${insights.whatsapp_details.template_name})` : ''}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { label: 'Sent Time (IST)', val: insights.whatsapp_details?.sent_at_ist || 'Pending webhook' },
                  { label: 'Delivered Time (IST)', val: insights.whatsapp_details?.delivered_at_ist || 'Pending webhook' },
                  { label: 'Read Time (IST)', val: insights.whatsapp_details?.read_at_ist || 'Not read / unavailable' },
                  { label: 'Last Sync (IST)', val: insights.whatsapp_details?.last_sync_ist || insights.last_updated_ist || '—' },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs"
                  >
                    <p className="text-[10px] font-semibold text-[var(--fg-muted)]">{row.label}</p>
                    <p className="mt-1 font-semibold text-[var(--fg-ink)]">{row.val}</p>
                  </div>
                ))}
              </div>

              {insights.whatsapp_details?.failed_reason && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300"
                >
                  <p className="font-bold">Delivery Failure Reason</p>
                  <p className="mt-0.5">{insights.whatsapp_details.failed_reason}</p>
                </div>
              )}

              {insights.whatsapp_details?.campaign_summary && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
                  <p className="mb-2 text-[11px] font-bold uppercase text-[var(--fg-ink)]">
                    Campaign Aggregate Delivery Counts
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    <div>
                      <span className="text-[10px] text-[var(--fg-muted)]">Total</span>
                      <p className="font-bold tabular-nums">{insights.whatsapp_details.campaign_summary.total ?? 0}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--fg-muted)]">Sent</span>
                      <p className="font-bold tabular-nums">{insights.whatsapp_details.campaign_summary.sent ?? 0}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--fg-muted)]">Delivered</span>
                      <p className="font-bold tabular-nums">{insights.whatsapp_details.campaign_summary.delivered ?? 0}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--fg-muted)]">Read</span>
                      <p className="font-bold tabular-nums">{insights.whatsapp_details.campaign_summary.read ?? 0}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--fg-muted)]">Failed</span>
                      <p className="font-bold tabular-nums">{insights.whatsapp_details.campaign_summary.failed ?? 0}</p>
                    </div>
                  </div>
                </div>
              )}

              <p className="text-[11px] text-[var(--fg-muted)]">
                Provider WAMID: <code className="font-mono">{insights.whatsapp_details?.provider_message_id || insights.external_post_id || '—'}</code>.
                WhatsApp Business Cloud API provides real delivery status events via webhook and does not expose social likes, comments, or reach metrics.
              </p>
            </section>
          ) : plat === 'telegram' ? (
            <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <TrendingUp size={15} className="text-[#229ED9]" />
                  <h2 className="text-sm font-bold text-[var(--fg-ink)]">
                    Telegram Bot Post Insights
                  </h2>
                </div>
                <span className="rounded-full bg-[#229ED9]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#0369A1] dark:text-[#38BDF8]">
                  {insights.telegram_details?.chat_type || 'channel'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
                  <p className="text-[10px] font-semibold uppercase text-[var(--fg-muted)]">Channel / Group</p>
                  <p className="mt-1 font-bold text-[var(--fg-ink)]">
                    {insights.telegram_details?.chat_name || acct.display_name || 'Telegram Chat'}
                  </p>
                  <p className="font-mono text-[11px] text-[var(--fg-muted)]">
                    Chat ID: {insights.telegram_details?.chat_id || '—'}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
                  <p className="text-[10px] font-semibold uppercase text-[var(--fg-muted)]">Message Identifiers</p>
                  <p className="mt-1 font-mono font-bold text-[var(--fg-ink)]">
                    {insights.telegram_details?.message_ids?.length
                      ? `IDs: ${insights.telegram_details.message_ids.join(', ')}`
                      : `ID: ${insights.telegram_details?.message_id || insights.external_post_id || '—'}`}
                  </p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    Last Sync (IST): {insights.last_updated_ist || '—'}
                    {insights.telegram_details?.last_edited_ist ? ` • Edited ${insights.telegram_details.last_edited_ist}` : ''}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
                <p className="text-[11px] font-bold text-[var(--fg-ink)]">
                  Reactions Recorded via Webhook ({insights.telegram_details?.reactions_total ?? 0})
                </p>
                {insights.telegram_details?.reactions && Object.keys(insights.telegram_details.reactions).length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {Object.entries(insights.telegram_details.reactions).map(([emoji, count]) => (
                      <span
                        key={emoji}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-0.5 text-xs font-semibold"
                      >
                        <span>{emoji}</span>
                        <span className="tabular-nums">{count}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-[11px] text-[var(--fg-muted)]">
                    No webhook reaction events received yet.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-[var(--fg-ink)]">
                <p className="font-bold">Telegram Bot API Analytics Limitations</p>
                <p className="mt-0.5 text-[var(--fg-muted)]">
                  {insights.telegram_details?.bot_api_limitation_note ||
                    'Standard Telegram Bot API does not provide post views, reach, impressions, watch time, or audience demographics. Unavailable metrics are never fabricated.'}
                </p>
              </div>
            </section>
          ) : (
            <>
              {plat === 'linkedin' && insights.linkedin_details && !insights.linkedin_details.analytics_supported && (
                <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-[var(--fg-ink)]">
                  <p className="font-bold">LinkedIn Analytics Access Limitation</p>
                  <p className="mt-0.5 text-[var(--fg-muted)]">
                    {insights.linkedin_details.analytics_access_note ||
                      insights.linkedin_details.unsupported_reason ||
                      'Personal profile analytics are not exposed with w_member_social alone. Publication record is preserved cleanly; organization analytics require approved Community Management / Page analytics scopes.'}
                  </p>
                </div>
              )}

              <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <TrendingUp size={15} className="text-[var(--accent)]" />
                    <h2 className="text-sm font-bold text-[var(--fg-ink)]">
                      {PLATFORM_LABELS[plat] ?? plat} Performance Overview
                    </h2>
                  </div>
                  <span className="text-[10px] text-[var(--fg-muted)]">
                    API {insights.provider_api_version}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {kpiCards.map((card) => (
                    <div
                      key={card.label}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-3"
                    >
                      <div className="flex items-start justify-between gap-1.5 sm:items-center sm:gap-2">
                        <span className="text-[11px] font-semibold leading-tight text-[var(--fg-muted)] sm:text-xs">
                          {card.label}
                        </span>
                        {card.badge && (
                          <span className="shrink-0 rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--fg-muted)]">
                            {card.badge}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-lg font-bold tracking-tight tabular-nums text-[var(--fg-ink)] sm:text-2xl">
                        {card.val}
                      </p>
                      <p className="mt-1 text-[10px] leading-snug text-[var(--fg-muted)]">{card.hint}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* SECTION C: Engagement Metrics (strictly platform-supported fields) */}
              <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
                <h2 className="mb-3 text-sm font-bold text-[var(--fg-ink)]">
                  {PLATFORM_LABELS[plat] ?? plat} Engagement Metrics
                </h2>
                <div
                  className={`grid gap-2.5 ${
                    visibleEngagementItems.length <= 2
                      ? 'grid-cols-2'
                      : visibleEngagementItems.length === 3
                        ? 'grid-cols-3'
                        : visibleEngagementItems.length === 4
                          ? 'grid-cols-2 sm:grid-cols-4'
                          : 'grid-cols-2 sm:grid-cols-5'
                  }`}
                >
                  {visibleEngagementItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="flex flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-center"
                      >
                        <Icon size={15} className="text-[var(--accent)]" />
                        <span className="mt-1.5 text-lg font-bold tabular-nums text-[var(--fg-ink)]">
                          {formatMetricNumber(item.val)}
                        </span>
                        <span className="text-[11px] font-medium text-[var(--fg-muted)]">
                          {item.label}
                        </span>
                        {item.badge && (
                          <span className="mt-0.5 text-[9px] text-[var(--fg-muted)]">{item.badge}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                {ov.interactions_formula_note && (
                  <p className="mt-2.5 text-[10px] text-[var(--fg-muted)]">
                    Note: {ov.interactions_formula_note}
                  </p>
                )}
              </section>
            </>
          )}

          {/* Facebook Reactions Breakdown */}
          {platConfig.showReactionsBreakdown && reactionsEntries.length > 0 && (
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
              <h2 className="mb-2.5 text-sm font-bold text-[var(--fg-ink)]">Facebook Reactions Breakdown</h2>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {reactionsEntries.map(([rType, count]) => (
                  <div
                    key={rType}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-center"
                  >
                    <p className="text-sm font-bold tabular-nums text-[var(--fg-ink)]">{count.toLocaleString()}</p>
                    <p className="text-[10px] capitalize text-[var(--fg-muted)]">{rType}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* SECTION D & E: Follower / Traffic Sources & Interactions Breakdown (rendered ONLY for platforms/data that support them) */}
      {(platConfig.showFollowerBreakdown || showTrafficSourcesPanel || showInteractionsBreakdownCard) && (
        <div
          className={`grid gap-4 ${
            (platConfig.showFollowerBreakdown || showTrafficSourcesPanel) && showInteractionsBreakdownCard
              ? 'md:grid-cols-2'
              : ''
          }`}
        >
          {(platConfig.showFollowerBreakdown || showTrafficSourcesPanel) && (
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Eye size={15} className="text-[var(--accent)]" />
                  <h2 className="text-sm font-bold text-[var(--fg-ink)]">
                    {plat === 'youtube' ? 'Traffic Sources & Views' : 'Views & Reach'}
                  </h2>
                </div>
                {platConfig.showFollowerBreakdown && (
                  <span className="flex items-center gap-1.5 text-xs font-semibold tabular-nums text-[var(--fg-ink)]">
                    <span>Reach: {formatMetricNumber(insights.views_breakdown.accounts_reached)}</span>
                    {getAvailabilityBadge(avail.reach) && (
                      <span className="rounded bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--fg-muted)]">
                        {getAvailabilityBadge(avail.reach)}
                      </span>
                    )}
                  </span>
                )}
              </div>

              {platConfig.showFollowerBreakdown && (
                <BreakdownDonut
                  title="Views"
                  total={insights.views_breakdown.total_views}
                  followers={insights.views_breakdown.follower_breakdown.followers}
                  nonFollowers={insights.views_breakdown.follower_breakdown.non_followers}
                  followersPct={insights.views_breakdown.follower_breakdown.followers_pct}
                  nonFollowersPct={insights.views_breakdown.follower_breakdown.non_followers_pct}
                  supported={insights.views_breakdown.follower_breakdown.supported}
                  unavailableReason={insights.views_breakdown.follower_breakdown.reason}
                />
              )}

              {showTrafficSourcesPanel && (
                <div className={platConfig.showFollowerBreakdown ? 'mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3' : 'space-y-2'}>
                  <h3 className="text-xs font-bold text-[var(--fg-ink)]">
                    {plat === 'youtube' ? 'YouTube Traffic Sources' : 'Top sources of views'}
                  </h3>
                  {insights.views_breakdown.top_sources_supported ? (
                    insights.views_breakdown.top_sources.map((src) => (
                      <div key={src.label} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[var(--fg-ink)]">{src.label}</span>
                          <span className="font-semibold tabular-nums text-[var(--fg-ink)]">
                            {src.value.toLocaleString()} ({src.pct ?? 0}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                          <div
                            className="h-full rounded-full bg-[#7FB23A]"
                            style={{ width: `${Math.min(100, src.pct ?? 0)}%` }}
                          />
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      {insights.views_breakdown.top_sources_reason}
                    </p>
                  )}
                </div>
              )}
            </section>
          )}

          {showInteractionsBreakdownCard && (
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <BarChart3 size={15} className="text-[var(--accent)]" />
                  <h2 className="text-sm font-bold text-[var(--fg-ink)]">Interactions Breakdown</h2>
                </div>
                {insights.interactions_breakdown.is_calculated && (
                  <span className="rounded bg-[var(--bg-canvas)] px-2 py-0.5 text-[9px] font-semibold text-[var(--fg-muted)]">
                    Available Interactions (Partial)
                  </span>
                )}
              </div>

              {platConfig.showFollowerBreakdown && (
                <BreakdownDonut
                  title="Interactions"
                  total={insights.interactions_breakdown.total_interactions}
                  followers={insights.interactions_breakdown.follower_breakdown.followers}
                  nonFollowers={insights.interactions_breakdown.follower_breakdown.non_followers}
                  followersPct={insights.interactions_breakdown.follower_breakdown.followers_pct}
                  nonFollowersPct={insights.interactions_breakdown.follower_breakdown.non_followers_pct}
                  supported={insights.interactions_breakdown.follower_breakdown.supported}
                  unavailableReason={insights.interactions_breakdown.follower_breakdown.reason}
                />
              )}

              <div className={platConfig.showFollowerBreakdown ? 'mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3' : 'space-y-2'}>
                {insights.interactions_breakdown.items.length === 0 ? (
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    No interaction breakdown metrics available for this publication.
                  </p>
                ) : (
                  insights.interactions_breakdown.items.map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[var(--fg-ink)]">{row.label}</span>
                        <span className="font-semibold tabular-nums text-[var(--fg-ink)]">
                          {row.value.toLocaleString()} ({row.pct ?? 0}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                        <div
                          className="h-full rounded-full bg-[#7FB23A]"
                          style={{ width: `${Math.min(100, row.pct ?? 0)}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* SECTION F (Video / Reel Watch Performance — Instagram Reels or Facebook Video/Reels ONLY) */}
      {insights.reel_performance.applicable && (plat === 'instagram' || plat === 'facebook') && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
          <h2 className="mb-3 text-sm font-bold text-[var(--fg-ink)]">
            {plat === 'facebook' ? 'Facebook Video & Reel Watch Performance' : 'Reel Video Performance'}
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-3">
              <p className="text-[11px] leading-tight text-[var(--fg-muted)]">Total Watch Time</p>
              <p className="mt-1 text-base font-bold tabular-nums text-[var(--fg-ink)] sm:text-lg">
                {insights.reel_performance.total_watch_time_formatted ?? '—'}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-3">
              <p className="text-[11px] leading-tight text-[var(--fg-muted)]">Average Watch Time</p>
              <p className="mt-1 text-base font-bold tabular-nums text-[var(--fg-ink)] sm:text-lg">
                {insights.reel_performance.avg_watch_time_formatted ?? '—'}
              </p>
            </div>
            {plat === 'instagram' && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-3">
                <p className="text-[11px] leading-tight text-[var(--fg-muted)]">Skip Rate</p>
                <p className="mt-1 text-base font-bold tabular-nums text-[var(--fg-ink)] sm:text-lg">
                  {insights.reel_performance.skip_rate !== null &&
                  insights.reel_performance.skip_rate !== undefined
                    ? `${insights.reel_performance.skip_rate.toFixed(1)}%`
                    : '—'}
                </p>
              </div>
            )}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-3">
              <p className="text-[11px] leading-tight text-[var(--fg-muted)]">Replays</p>
              <p className="mt-1 text-base font-bold tabular-nums text-[var(--fg-ink)] sm:text-lg">
                {formatMetricNumber(insights.reel_performance.replays)}
              </p>
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-[var(--fg-muted)]">
            {insights.reel_performance.retention_curve_note}
          </p>
        </section>
      )}

      {/* SECTION G (Instagram Stories Only) */}
      {platConfig.showStoryNavigation && insights.story_navigation.applicable && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[var(--fg-ink)]">Story Navigation</h2>
            <span className="text-xs font-semibold text-[var(--fg-muted)]">
              Total Actions: {formatMetricNumber(insights.story_navigation.total_navigation)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            {[
              { label: 'Tap Forward', val: insights.story_navigation.taps_forward },
              { label: 'Tap Back', val: insights.story_navigation.taps_back },
              { label: 'Next Story (Swipe)', val: insights.story_navigation.swipe_forward },
              { label: 'Exits', val: insights.story_navigation.exits },
            ].map((nav) => (
              <div
                key={nav.label}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-3"
              >
                <p className="text-[11px] leading-tight text-[var(--fg-muted)]">{nav.label}</p>
                <p className="mt-1 text-base font-bold tabular-nums text-[var(--fg-ink)] sm:text-lg">
                  {formatMetricNumber(nav.val)}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-[11px] text-[var(--fg-muted)]">
            {insights.story_navigation.viewer_list_note}
          </p>
        </section>
      )}

      {/* SECTION H & I: Profile Activity (Instagram ONLY) + Audience Demographics (Instagram or YouTube ONLY) */}
      {(platConfig.showProfileActivity || platConfig.showDemographics) && (
        <div
          className={`grid gap-4 ${
            platConfig.showProfileActivity && platConfig.showDemographics ? 'md:grid-cols-2' : ''
          }`}
        >
          {platConfig.showProfileActivity && (
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <UserCheck size={15} className="text-[var(--accent)]" />
                  <h2 className="text-sm font-bold text-[var(--fg-ink)]">
                    Profile Activity (Publication-Attributed)
                  </h2>
                </div>
                <span className="text-sm font-bold tabular-nums text-[var(--fg-ink)]">
                  {formatMetricNumber(insights.profile_activity.total)}
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2">
                  <span className="text-[var(--fg-muted)]">Profile visits</span>
                  <span className="font-semibold tabular-nums text-[var(--fg-ink)]">
                    {formatMetricNumber(insights.profile_activity.profile_visits)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2">
                  <span className="text-[var(--fg-muted)]">Follows</span>
                  <span className="font-semibold tabular-nums text-[var(--fg-ink)]">
                    {formatMetricNumber(insights.profile_activity.follows)}
                  </span>
                </div>
                {Object.entries(insights.profile_activity.action_breakdown).map(([act, count]) => (
                  <div
                    key={act}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <span className="capitalize text-[var(--fg-muted)]">{act.replace(/_/g, ' ')}</span>
                    <span className="font-semibold tabular-nums text-[var(--fg-ink)]">
                      {count.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
              {insights.profile_activity.reason && (
                <p className="mt-2.5 text-[11px] text-[var(--fg-muted)]">
                  {insights.profile_activity.reason}
                </p>
              )}
            </section>
          )}

          {platConfig.showDemographics && (
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Users size={15} className="text-[var(--accent)]" />
                  <h2 className="text-sm font-bold text-[var(--fg-ink)]">Audience Demographics</h2>
                </div>
                {insights.audience_demographics.timeframe && (
                  <span className="text-[10px] text-[var(--fg-muted)]">
                    {insights.audience_demographics.timeframe.replace(/_/g, ' ')}
                  </span>
                )}
              </div>
              <p className="mb-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[10px] font-semibold text-[var(--fg-muted)]">
                {insights.audience_demographics.disclaimer}
              </p>

              <div className="mb-3 flex flex-wrap gap-1.5">
                {(plat === 'youtube' ? (['gender', 'age'] as const) : (['gender', 'age', 'country', 'city'] as const)).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setAudienceTab(tab)}
                    className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold capitalize transition ${
                      audienceTab === tab
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-ink)]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {!insights.audience_demographics.eligible ||
              insights.audience_demographics[audienceTab].length === 0 ? (
                <p className="text-[11px] text-[var(--fg-muted)]">
                  {insights.audience_demographics.reason ||
                    `No ${audienceTab} breakdown data available for this account.`}
                </p>
              ) : (
                <div className="space-y-2">
                  {insights.audience_demographics[audienceTab].map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[var(--fg-ink)]">{row.label}</span>
                        <span className="font-semibold tabular-nums text-[var(--fg-ink)]">
                          {row.pct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                        <div
                          className="h-full rounded-full bg-[#7FB23A]"
                          style={{ width: `${Math.min(100, row.pct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* SECTION K: Historical Analytics Trends (platform-specific metrics) */}
      {platConfig.trendMetrics.length > 0 &&
        (!insights.permission_required || (trends?.points.length ?? 0) > 0) && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[var(--fg-ink)]">Historical Analytics Trends</h2>
              <p className="text-[11px] text-[var(--fg-muted)]">
                {trends?.metric_type === 'provider_daily_reports'
                  ? `Official daily historical reports from ${PLATFORM_LABELS[plat] ?? plat} (IST Asia/Kolkata).`
                  : 'Cumulative lifetime snapshots collected chronologically (IST Asia/Kolkata).'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                aria-label="Trend metric"
                value={platConfig.trendMetrics.some((m) => m.key === trendMetric) ? trendMetric : platConfig.trendMetrics[0].key}
                onChange={(e) => setTrendMetric(e.target.value as TrendMetricKey)}
                className="h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--fg-ink)]"
              >
                {platConfig.trendMetrics.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
              {(
                [
                  { id: 'since_publication', label: 'Since publication' },
                  { id: '7d', label: '7d' },
                  { id: '30d', label: '30d' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTrendRange(opt.id)}
                  className={`h-8 rounded-lg border px-2.5 text-[11px] font-semibold transition ${
                    trendRange === opt.id
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {trends ? (
            <TrendsSvgChart
              trends={trends}
              metricKey={platConfig.trendMetrics.some((m) => m.key === trendMetric) ? trendMetric : platConfig.trendMetrics[0].key}
            />
          ) : (
            <p className="text-xs text-[var(--fg-muted)]">Snapshot trend data unavailable.</p>
          )}
        </section>
      )}

      {/* SECTION J: Real Live Comments & Moderation (Instagram Posts & Reels Only) */}
      {platConfig.showCommentsPanel && !isStory && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageCircle size={15} className="text-[var(--accent)]" />
              <h2 className="text-sm font-bold text-[var(--fg-ink)]">
                Instagram Comments
                {typeof commentsData?.total_count === 'number'
                  ? ` (${commentsData.total_count.toLocaleString()})`
                  : ''}
              </h2>
            </div>
            <button
              type="button"
              disabled={commentsLoading}
              onClick={() => void loadComments(publicationId)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)]"
            >
              <RefreshCw size={11} className={commentsLoading ? 'animate-spin' : ''} /> Reload
            </button>
          </div>

          {commentsLoading ? (
            <div className="flex items-center gap-2 py-4 text-xs text-[var(--fg-muted)]">
              <Loader2 size={14} className="animate-spin" /> Loading comments from Instagram...
            </div>
          ) : commentsData && !commentsData.supported ? (
            <p className="text-xs text-[var(--fg-muted)]">
              {commentsData.reason || 'Live comments unavailable for this publication.'}
            </p>
          ) : commentItems.length === 0 ? (
            <p className="text-xs text-[var(--fg-muted)]">No comments recorded on this post yet.</p>
          ) : (
            <div className="space-y-2.5">
              {commentItems.map((cmt) => (
                <div
                  key={cmt.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--fg-ink)]">
                        @{cmt.username || 'instagram_user'}
                      </span>
                      {cmt.timestamp_ist && (
                        <span className="text-[10px] text-[var(--fg-muted)]">{cmt.timestamp_ist}</span>
                      )}
                      {cmt.hidden && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-amber-600 dark:text-amber-400">
                          Hidden
                        </span>
                      )}
                    </div>
                    {commentsData?.can_moderate && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyTargetId((cur) => (cur === cmt.id ? null : cmt.id));
                            setReplyDraft('');
                          }}
                          className="rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)]"
                        >
                          Reply
                        </button>
                        <button
                          type="button"
                          disabled={moderatingCommentId === cmt.id}
                          onClick={() =>
                            void handleModerate(cmt.id, cmt.hidden ? 'unhide' : 'hide', false)
                          }
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)]"
                        >
                          {cmt.hidden ? <Eye size={10} /> : <EyeOff size={10} />}
                          {cmt.hidden ? 'Unhide' : 'Hide'}
                        </button>
                        <button
                          type="button"
                          disabled={moderatingCommentId === cmt.id}
                          onClick={() => setDeleteConfirmCommentId(cmt.id)}
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-semibold text-red-500 hover:border-red-500"
                        >
                          <Trash2 size={10} /> Delete
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="mt-1.5 text-[var(--fg-ink)]">{cmt.text}</p>

                  {replyTargetId === cmt.id && (
                    <form
                      onSubmit={(e) => void handleReplySubmit(e, cmt.id)}
                      className="mt-2.5 flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder={`Reply to @${cmt.username || 'user'}...`}
                        className="h-8 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-muted)] px-2.5 text-xs text-[var(--fg-ink)]"
                      />
                      <button
                        type="submit"
                        disabled={submittingReply || !replyDraft.trim()}
                        className="h-8 rounded-lg bg-[var(--accent)] px-3 text-[11px] font-semibold text-[#1B1B1B] disabled:opacity-50"
                      >
                        {submittingReply ? 'Sending...' : 'Send Reply'}
                      </button>
                    </form>
                  )}

                  {cmt.replies.length > 0 && (
                    <div className="mt-2.5 space-y-1.5 border-l-2 border-[var(--border-subtle)] pl-3">
                      {cmt.replies.map((rep) => (
                        <div key={rep.id} className="text-[11px]">
                          <span className="font-semibold text-[var(--fg-ink)]">
                            @{rep.username || 'reply'}
                          </span>
                          {rep.timestamp_ist && (
                            <span className="ml-2 text-[10px] text-[var(--fg-muted)]">
                              {rep.timestamp_ist}
                            </span>
                          )}
                          <p className="mt-0.5 text-[var(--fg-muted)]">{rep.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {commentsData?.has_more && commentsData.next_cursor && (
                <button
                  type="button"
                  disabled={loadingMoreComments}
                  onClick={() => void loadComments(publicationId, commentsData.next_cursor!)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 text-xs font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)]"
                >
                  {loadingMoreComments ? <Loader2 size={12} className="animate-spin" /> : null}
                  Load more comments
                </button>
              )}
            </div>
          )}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(deleteConfirmCommentId)}
        onClose={() => setDeleteConfirmCommentId(null)}
        onConfirm={() => {
          if (deleteConfirmCommentId) {
            void handleModerate(deleteConfirmCommentId, 'delete', true);
          }
        }}
        title="Delete Instagram comment?"
        description="This permanently removes the comment on Instagram and cannot be undone."
        confirmLabel="Delete Comment"
      />

      {deleteModalOpen && (
        <PublicationDeleteModal
          open={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDeletePublication}
        platform={insights.platform}
        accountDisplayName={acct.display_name}
        accountUsername={acct.username}
        caption={insights.caption}
        externalPostId={insights.external_post_id}
        externalPostUrl={insights.permalink}
        deletionSupported={Boolean(insights.deletion_supported)}
        accountDisconnected={isDisconnected}
        alreadyDeletedFromProvider={
          insights.publication_status === 'deleted_externally' ||
          insights.publication_status === 'deleted_through_socialsphere'
        }
        />
      )}
    </div>
  );
}
