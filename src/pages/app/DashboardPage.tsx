import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Eye,
  FileText,
  Heart,
  MessageCircle,
  Plus,
  Send,
  Share2,
  SlidersHorizontal,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PLATFORM_LABELS, PlatformIcon } from '../../components/ui/PlatformIcon';
import { AnimatedNumber } from '../../components/ui/AnimatedNumber';
import { analyticsService } from '../../services/analyticsService';
import { STORAGE_KEYS, storageService } from '../../services/storageService';
import { useAccountStore } from '../../store/accountStore';
import { useAuthStore } from '../../store/authStore';
import { usePostStore } from '../../store/postStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useThemeStore } from '../../store/themeStore';
import type { DateRangeKey, Post, SocialPlatform } from '../../types';
import type { DashboardSummaryOut, HistoryPublicationOut, PostAnalyticsOut } from '../../types/api';
import { formatCompactNumber, formatDateByPreference } from '../../utils/formatters';

type ContentTab = 'upcoming' | 'published' | 'drafts' | 'failed' | 'best';

function LastPostMediaThumb({
  thumbUrl,
  videoUrl,
  isVideo,
  fallbackUrl,
}: {
  thumbUrl: string | null;
  videoUrl: string | null;
  isVideo: boolean;
  fallbackUrl: string | null;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imgSrc = thumbUrl || (!isVideo ? fallbackUrl : null);
  const usableImg = imgSrc && failedUrl !== imgSrc ? imgSrc : null;

  if (usableImg) {
    return (
      <img
        src={usableImg}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(usableImg)}
        className="h-10 w-10 shrink-0 rounded-lg border border-[var(--border-subtle)] object-cover"
      />
    );
  }
  if (isVideo && videoUrl && failedUrl !== videoUrl) {
    return (
      <video
        src={videoUrl}
        muted
        playsInline
        preload="metadata"
        onError={() => setFailedUrl(videoUrl)}
        className="h-10 w-10 shrink-0 rounded-lg border border-[var(--border-subtle)] bg-black/10 object-cover"
      />
    );
  }
  return null;
}

export function DashboardPage() {
  const [dateRange, setDateRange] = useState<DateRangeKey>('7d');
  const [selectedPlatform, setSelectedPlatform] = useState<SocialPlatform | null>(null);
  const [contentTab, setContentTab] = useState<ContentTab>('upcoming');
  const [pipelineFilterOpen, setPipelineFilterOpen] = useState(false);
  const pipelineFilterRef = useRef<HTMLDivElement>(null);
  const [dashboardData, setDashboardData] = useState<DashboardSummaryOut | null>(null);
  const [analyticsItems, setAnalyticsItems] = useState<PostAnalyticsOut[]>([]);
  const [historyItems, setHistoryItems] = useState<HistoryPublicationOut[]>([]);
  const [onboardingDismissed, setOnboardingDismissed] = useState<boolean>(() =>
    storageService.get<boolean>(STORAGE_KEYS.ONBOARDING_DISMISSED, false),
  );

  useEffect(() => {
    if (!pipelineFilterOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (pipelineFilterRef.current && !pipelineFilterRef.current.contains(e.target as Node)) {
        setPipelineFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [pipelineFilterOpen]);

  const session = useAuthStore((s) => s.session);
  const { settings } = useSettingsStore();
  const accounts = useAccountStore((s) => s.accounts);
  const providers = useAccountStore((s) => s.providers);
  const syncAccounts = useAccountStore((s) => s.syncAll);
  const { posts, schedules, jobs, loadAll: loadPostsAndSchedules } = usePostStore();
  const resolvedTheme = useThemeStore((s) => s.resolvedTheme);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const dash = await analyticsService.fetchDashboard();
        if (active) setDashboardData(dash);
      } catch {
        // Ignore network errors cleanly
      }
      await syncAccounts();
      if (session?.isVerified) {
        await Promise.all([
          loadPostsAndSchedules(),
          analyticsService
            .listAnalytics({ page: 1, page_size: 100 })
            .then((res) => {
              if (active) setAnalyticsItems(res.items);
            })
            .catch(() => undefined),
          analyticsService
            .listHistoryPublications({ page: 1, page_size: 20 })
            .then((res) => {
              if (active) setHistoryItems(res.items);
            })
            .catch(() => undefined),
        ]);
      }
    })();
    return () => {
      active = false;
    };
  }, [session?.userId, session?.isVerified, syncAccounts, loadPostsAndSchedules]);

  const chartInk = resolvedTheme === 'dark' ? '#F4F1E9' : '#1B1B1B';
  const chartSurface = resolvedTheme === 'dark' ? '#1B1B1B' : '#F4F1E9';
  const chartGrid =
    resolvedTheme === 'dark' ? 'rgba(244, 241, 233,0.14)' : 'rgba(27,27,27,0.12)';
  const chartMuted =
    resolvedTheme === 'dark' ? 'rgba(244, 241, 233,0.55)' : 'rgba(27,27,27,0.55)';
  const chartAccent = '#7FB23A';

  const summary = useMemo(
    () =>
      analyticsService.buildDashboardSummary({
        range: dateRange,
        dashboard: dashboardData,
        analytics: analyticsItems,
        selectedPlatform,
      }),
    [dateRange, dashboardData, analyticsItems, selectedPlatform],
  );

  const connectedAccounts = useMemo(() => {
    if (accounts.length > 0) {
      return accounts.filter((a) => a.connected);
    }
    return (dashboardData?.account_health ?? [])
      .filter((a) => a.status === 'connected')
      .map((a) => ({
        id: a.id,
        platform: a.platform as SocialPlatform,
        accountName: a.display_name || a.username,
        username: a.username,
        followers: 0,
        connected: true,
        canPublish: true,
        canMessage: false,
        canManageComments: false,
        lastSyncedAt: null,
        statusLabel: 'Connected' as const,
        permissionsGranted: [],
      }));
  }, [accounts, dashboardData]);

  const totalProviderCount = Math.max(providers.length || 8, connectedAccounts.length);

  const upcomingSchedules = useMemo(() => {
    if (schedules.length > 0) {
      return schedules.filter((s) => s.status === 'scheduled');
    }
    return (dashboardData?.upcoming_scheduled_posts ?? []).map((s) => ({
      id: s.id,
      postId: s.post_id,
      title: 'Scheduled Post',
      captionPreview: s.scheduled_at_ist || s.scheduled_at_utc,
      media: null,
      platforms: [] as Post['platforms'],
      scheduledAt: s.scheduled_at_ist || s.scheduled_at_utc,
      timezone: s.user_timezone || 'Asia/Kolkata',
      status: s.status === 'scheduled' ? ('scheduled' as const) : ('paused' as const),
      createdAt: s.created_at,
      simulatedNote: '',
    }));
  }, [schedules, dashboardData]);

  const publishedPosts = posts.filter((p) => p.status === 'published');
  const draftPosts = posts.filter((p) => p.status === 'draft' || p.status === 'pending_approval');
  const failedJobs = jobs.filter((j) => j.status === 'failed');

  const analyticsByPostId = useMemo(() => {
    const map = new Map<string, { likes: number; comments: number; shares: number; reach: number; impressions: number }>();
    for (const row of analyticsItems) {
      if (!row.post_id) continue;
      const cur = map.get(row.post_id) ?? { likes: 0, comments: 0, shares: 0, reach: 0, impressions: 0 };
      cur.likes += row.likes ?? 0;
      cur.comments += row.comments ?? 0;
      cur.shares += row.shares ?? 0;
      cur.reach += row.reach ?? 0;
      cur.impressions += row.impressions ?? 0;
      map.set(row.post_id, cur);
    }
    return map;
  }, [analyticsItems]);

  const bestPosts = useMemo(
    () =>
      [...publishedPosts].sort((a, b) => {
        const ma = analyticsByPostId.get(a.id) ?? a.metrics;
        const mb = analyticsByPostId.get(b.id) ?? b.metrics;
        return (mb?.likes ?? 0) + (mb?.comments ?? 0) - ((ma?.likes ?? 0) + (ma?.comments ?? 0));
      }),
    [publishedPosts, analyticsByPostId],
  );

  const postPerformanceChartData = useMemo(() => {
    const source = selectedPlatform
      ? bestPosts.filter((p) => (p.platforms as SocialPlatform[]).includes(selectedPlatform))
      : bestPosts;
    return source.slice(0, 5).map((p) => {
      const m = analyticsByPostId.get(p.id) ?? p.metrics;
      return {
        name: p.title.length > 16 ? `${p.title.slice(0, 15)}…` : p.title,
        likes: m?.likes ?? 0,
        comments: m?.comments ?? 0,
        shares: m?.shares ?? 0,
      };
    });
  }, [bestPosts, selectedPlatform, analyticsByPostId]);

  const dismissOnboarding = () => {
    setOnboardingDismissed(true);
    storageService.set(STORAGE_KEYS.ONBOARDING_DISMISSED, true);
  };

  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 640px)').matches : true,
  );

  const lastPostCards = useMemo(() => {
    const cards: Array<{
      key: string;
      platform: SocialPlatform;
      accountLabel: string | null;
      dateText: string;
      title: string;
      summary: string;
      likes: number;
      comments: number;
      reach: number;
      thumbUrl: string | null;
      videoUrl: string | null;
      fallbackUrl: string | null;
      isVideo: boolean;
      targetTo: string;
    }> = [];

    const seenAccountIds = new Set<string>();
    const sortedPubs = [...historyItems].sort((a, b) => {
      const ta = new Date(a.published_at || a.created_at).getTime();
      const tb = new Date(b.published_at || b.created_at).getTime();
      return tb - ta;
    });

    const addPubCard = (pub: HistoryPublicationOut) => {
      const firstMedia = pub.media_items?.[0] ?? null;
      const isVid = firstMedia?.media_type === 'video';
      const fallbackUrl =
        firstMedia?.original_url || firstMedia?.preview_url || firstMedia?.provider_url || null;
      const thumbUrl = firstMedia?.thumbnail_url || null;
      const ap = pub.analytics_preview;
      const postMatch = posts.find((p) => p.id === pub.post_id);
      const caption = (pub.caption || postMatch?.summary || '').trim();
      const rawDate =
        pub.published_date_ist ||
        formatDateByPreference(pub.published_at || pub.created_at, settings.dateFormat);
      cards.push({
        key: pub.id,
        platform: pub.platform as SocialPlatform,
        accountLabel: pub.account_username
          ? `@${String(pub.account_username).replace(/^@/, '')}`
          : pub.account_display_name || null,
        dateText: rawDate,
        title: (postMatch?.title || caption || 'Published Post').slice(0, 80),
        summary: caption || 'Published on this connected channel.',
        likes: ap?.likes ?? 0,
        comments: ap?.comments ?? 0,
        reach: ap?.reach ?? ap?.views ?? 0,
        thumbUrl: thumbUrl || postMatch?.media?.thumbnailUrl || null,
        videoUrl: isVid ? fallbackUrl || postMatch?.media?.previewUrl || null : null,
        fallbackUrl: fallbackUrl || postMatch?.media?.previewUrl || null,
        isVideo: isVid || postMatch?.media?.type === 'video',
        targetTo: `/app/history/insights/${pub.id}`,
      });
    };

    for (const pub of sortedPubs) {
      if (cards.length >= 4) break;
      if (seenAccountIds.has(pub.social_account_id)) continue;
      seenAccountIds.add(pub.social_account_id);
      addPubCard(pub);
    }

    for (const pub of sortedPubs) {
      if (cards.length >= 4) break;
      if (cards.some((c) => c.key === pub.id)) continue;
      addPubCard(pub);
    }

    if (cards.length < 4) {
      for (const acc of connectedAccounts) {
        if (cards.length >= 4) break;
        if (seenAccountIds.has(acc.id)) continue;
        const latestPost = posts.find(
          (p) => p.status === 'published' && (p.platforms as SocialPlatform[]).includes(acc.platform),
        );
        const latestJob = jobs.find((j) => j.platform === acc.platform);
        const realMetrics = latestPost
          ? analyticsByPostId.get(latestPost.id) ?? latestPost.metrics
          : undefined;
        cards.push({
          key: `acc-${acc.id}`,
          platform: acc.platform,
          accountLabel: acc.username
            ? `@${String(acc.username).replace(/^@/, '')}`
            : acc.accountName,
          dateText: latestPost
            ? formatDateByPreference(latestPost.createdAt, settings.dateFormat)
            : latestJob
              ? formatDateByPreference(latestJob.executedAt, settings.dateFormat)
              : 'No post yet',
          title: latestPost?.title ?? (latestJob ? 'Published Update' : 'No post'),
          summary:
            latestPost?.summary ??
            latestJob?.captionSnapshot ??
            'Publish a post on this platform to track its likes, comments, and new followers.',
          likes: realMetrics?.likes ?? 0,
          comments: realMetrics?.comments ?? 0,
          reach: realMetrics?.reach ?? 0,
          thumbUrl: latestPost?.media?.thumbnailUrl ?? null,
          videoUrl: latestPost?.media?.type === 'video' ? latestPost.media.previewUrl : null,
          fallbackUrl: latestPost?.media?.previewUrl ?? null,
          isVideo: latestPost?.media?.type === 'video',
          targetTo: '/app/history',
        });
      }
    }

    return cards.slice(0, 4);
  }, [historyItems, posts, connectedAccounts, jobs, analyticsByPostId, settings.dateFormat]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)');
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div
          role="group"
          aria-label="Select analytics date range"
          className="inline-flex rounded-xl border border-[var(--border-strong)] p-1"
        >
          {(['7d', '30d', '90d'] as DateRangeKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setDateRange(key)}
              className={`min-h-8 rounded-lg px-2.5 text-xs font-semibold transition sm:min-h-9 sm:px-3 ${
                dateRange === key
                  ? 'bg-[var(--accent)] text-[#1B1B1B]'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
              }`}
            >
              {key === '7d' ? 'Last 7 days' : key === '30d' ? 'Last 30 days' : 'Last 90 days'}
            </button>
          ))}
        </div>

        <Link
          to="/app/posting"
          className="hidden min-h-10 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[#1B1B1B] transition hover:opacity-90 sm:inline-flex"
        >
          <Plus size={17} /> Create Post
        </Link>
      </div>

      {/* First-time Workflow Guide */}
      {!onboardingDismissed && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[var(--accent)] uppercase">
                Core Workflow
              </p>
              <h2 className="mt-0.5 text-base font-bold">
                From one idea to every platform in 5 steps
              </h2>
            </div>
            <button
              type="button"
              onClick={dismissOnboarding}
              aria-label="Dismiss workflow guide"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--surface-hover)]"
            >
              <X size={16} />
            </button>
          </div>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: '1. Connect Accounts', to: '/app/connects', done: connectedAccounts.length > 0 },
              { label: '2. Create Content', to: '/app/posting', done: (dashboardData?.total_drafts ?? 0) + posts.length > 0 },
              { label: '3. Review Drafts', to: '/app/posting', done: draftPosts.length > 0 || (dashboardData?.total_published_posts ?? 0) > 0 },
              { label: '4. Publish or Schedule', to: '/app/scheduling', done: upcomingSchedules.length > 0 || (dashboardData?.total_scheduled_posts ?? 0) > 0 || (dashboardData?.total_published_posts ?? 0) > 0 },
              { label: '5. Track Performance', to: '/app/history', done: jobs.length > 0 || (dashboardData?.recent_publishing_activity.length ?? 0) > 0 },
            ].map((step) => (
              <Link
                key={step.label}
                to={step.to}
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs font-semibold transition hover:border-[var(--accent)]"
              >
                <span>{step.label}</span>
                {step.done && <CheckCircle2 size={14} className="text-[var(--accent)]" />}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Metric Cards — 2 cols x 4 rows on mobile, 4 cols x 2 rows on desktop */}
      <section aria-label="Key metrics">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            {
              label: 'Followers',
              value: summary.totalFollowers,
              compact: true,
              icon: Users,
              color: 'text-[#2563EB]',
              bg: 'bg-[#2563EB]/12',
              fill: true,
              note: 'Connected',
            },
            {
              label: 'Likes',
              value: summary.likes,
              compact: true,
              icon: Heart,
              color: 'text-[#4ADE80]',
              bg: 'bg-[#4ADE80]/15',
              fill: true,
              note: `Last ${dateRange}`,
            },
            {
              label: 'Comments',
              value: summary.comments,
              compact: true,
              icon: MessageCircle,
              color: 'text-[#F59E0B]',
              bg: 'bg-[#F59E0B]/12',
              fill: true,
              note: `Last ${dateRange}`,
            },
            {
              label: 'Shares',
              value: summary.shares,
              compact: true,
              icon: Share2,
              color: 'text-[#8B5CF6]',
              bg: 'bg-[#8B5CF6]/12',
              fill: false,
              note: `Last ${dateRange}`,
            },
            {
              label: 'Reach',
              value: summary.reach,
              compact: true,
              icon: TrendingUp,
              color: 'text-[#10B981]',
              bg: 'bg-[#10B981]/12',
              fill: false,
              note: 'Unique',
            },
            {
              label: 'Impressions',
              value: summary.impressions,
              compact: true,
              icon: Eye,
              color: 'text-[#0EA5E9]',
              bg: 'bg-[#0EA5E9]/12',
              fill: false,
              note: 'Total views',
            },
            {
              label: 'Published',
              value: summary.publishedPosts,
              compact: false,
              icon: Send,
              color: 'text-[#F97316]',
              bg: 'bg-[#F97316]/12',
              fill: true,
              note: 'Live posts',
            },
            {
              label: 'Ready to Go',
              value: dashboardData?.total_scheduled_posts ?? upcomingSchedules.length,
              compact: false,
              icon: CalendarClock,
              color: 'text-[#7FB23A]',
              bg: 'bg-[#7FB23A]/15',
              fill: false,
              note: 'Scheduled',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[11px] font-medium text-[var(--fg-muted)]">
                    {card.label}
                  </span>
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${card.bg} ${card.color}`}
                  >
                    <Icon
                      size={13}
                      fill={card.fill ? 'currentColor' : 'none'}
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                  </span>
                </div>
                <p className="mt-1.5 text-lg font-bold tracking-tight sm:mt-1 sm:text-xl">
                  <AnimatedNumber value={card.value} compact={card.compact} />
                </p>
                <p className="mt-0.5 truncate text-[10px] text-[var(--fg-subtle)]">
                  {card.note}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Connected Platform Overview */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3.5 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-2 sm:mb-4 sm:grid sm:grid-cols-[auto_1fr_auto] sm:items-center">
          <div className="order-1 text-left">
            <span className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-bold text-[var(--fg-ink)]">
              {connectedAccounts.length}/{totalProviderCount}
            </span>
          </div>

          <div className="order-3 min-w-0 basis-full text-left sm:order-2 sm:basis-auto sm:text-center">
            <h2 className="text-sm font-bold leading-snug sm:truncate sm:text-lg">
              Connected Platforms Overview
            </h2>
            {selectedPlatform && (
              <p className="truncate text-[11px] text-[var(--fg-muted)] sm:text-xs">
                Showing {PLATFORM_LABELS[selectedPlatform]} analytics
              </p>
            )}
          </div>

          <div className="order-2 flex shrink-0 items-center gap-2 sm:order-3 sm:gap-2.5">
            <button
              type="button"
              aria-pressed={selectedPlatform === null}
              onClick={() => setSelectedPlatform(null)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition sm:rounded-xl sm:px-3 sm:py-1.5 ${
                selectedPlatform === null
                  ? 'border-[#B5B1A6] bg-[#E6E3DA] text-[#1B1B1B] shadow-sm dark:border-[#63636E] dark:bg-[#3F3F46] dark:text-[#F4F1E9]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-ink)] hover:border-[#D8D4CA] hover:bg-[#EFECE4] active:bg-[#DDDAD1] dark:hover:border-[#4A4A52] dark:hover:bg-[#323238] dark:active:bg-[#4A4A52]'
              }`}
            >
              All
            </button>
            <Link
              to="/app/connects"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold underline underline-offset-4"
            >
              <span className="hidden sm:inline">Manage Connects</span>
              <span className="sm:hidden">Connects</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>

        {connectedAccounts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-6 text-center">
            <p className="text-sm font-medium">No channels are currently connected.</p>
            <Link
              to="/app/connects"
              className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B]"
            >
              Connect an Account
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 min-[340px]:grid-cols-2 sm:grid-flow-col sm:grid-rows-2 sm:auto-cols-[minmax(170px,1fr)] sm:gap-2.5 sm:overflow-x-auto sm:pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {connectedAccounts.map((acc) => {
              const isSelected = selectedPlatform === acc.platform;
              return (
                <button
                  key={acc.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    setSelectedPlatform((prev) => (prev === acc.platform ? null : acc.platform))
                  }
                  className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition ${isSelected
                      ? 'border-[#B5B1A6] bg-[#E6E3DA] text-[#1B1B1B] shadow-sm dark:border-[#63636E] dark:bg-[#3F3F46] dark:text-[#F4F1E9]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-ink)] hover:border-[#D8D4CA] hover:bg-[#EFECE4] active:bg-[#DDDAD1] dark:hover:border-[#4A4A52] dark:hover:bg-[#323238] dark:active:bg-[#4A4A52]'
                    }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
                    <span className="inline-flex shrink-0 items-center justify-center">
                      <PlatformIcon platform={acc.platform} size={20} className="sm:h-[22px] sm:w-[22px]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold sm:hidden">
                        {acc.username || acc.accountName || PLATFORM_LABELS[acc.platform]}
                      </p>
                      <p className="hidden truncate text-xs font-semibold sm:block">
                        {acc.accountName}
                      </p>
                      <p
                        className={`truncate text-[10px] ${isSelected
                            ? 'text-[#1B1B1B]/75 dark:text-[#F4F1E9]/80'
                            : 'text-[var(--fg-muted)]'
                          }`}
                      >
                        {PLATFORM_LABELS[acc.platform]}
                      </p>
                    </div>
                  </div>
                  <div className="hidden shrink-0 text-right sm:block">
                    <p className="max-w-[110px] truncate text-xs font-bold">
                      {acc.username || PLATFORM_LABELS[acc.platform]}
                    </p>
                    <p
                      className={`text-[10px] font-semibold ${isSelected
                          ? 'text-[#4E7A1E] dark:text-[#A3E635]'
                          : 'text-[var(--accent)]'
                        }`}
                    >
                      Active
                    </p>
                  </div>
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full sm:hidden ${isSelected
                        ? 'bg-[#4E7A1E] dark:bg-[#A3E635]'
                        : 'bg-[var(--accent)]'
                      }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Analytics Charts Grid */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6">
        {/* Follower Growth */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 sm:rounded-2xl sm:p-5">
          <div className="mb-2 flex items-center justify-between sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold sm:text-base">Follower Growth</h2>
              <p className="hidden text-xs text-[var(--fg-muted)] sm:block">
                Audience trajectory across {dateRange}
              </p>
            </div>
            <span className="hidden rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-[11px] font-medium sm:inline-flex">
              Followers
            </span>
          </div>
          <div className="h-44 w-full sm:h-64">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <AreaChart data={summary.series} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={chartGrid} strokeDasharray="3 3" />
                <XAxis dataKey="dateLabel" stroke={chartInk} fontSize={10} />
                <YAxis
                  width={40}
                  stroke={chartInk}
                  fontSize={10}
                  tickFormatter={(v: number) => formatCompactNumber(v)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: chartSurface,
                    borderColor: chartInk,
                    borderRadius: 12,
                    color: chartInk,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="followers"
                  name="Followers"
                  stroke={chartAccent}
                  fill={chartAccent}
                  fillOpacity={0.22}
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Engagement Over Time */}
        {isDesktop && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2.5 sm:rounded-2xl sm:p-5">
          <div className="mb-2 flex items-center justify-between sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-xs font-bold sm:text-base">Engagement Over Time</h2>
              <p className="hidden text-xs text-[var(--fg-muted)] sm:block">
                Likes, comments & shares kept distinct
              </p>
            </div>
            <span className="hidden rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-[11px] font-medium sm:inline-flex">
              Interactions
            </span>
          </div>
          <div className="h-36 w-full sm:h-64">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <LineChart data={summary.series} margin={{ top: 6, right: 6, left: -10, bottom: 0 }}>
                <CartesianGrid stroke={chartGrid} strokeDasharray="3 3" />
                <XAxis dataKey="dateLabel" stroke={chartInk} fontSize={10} />
                <YAxis width={36} stroke={chartInk} fontSize={10} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: chartSurface,
                    borderColor: chartInk,
                    borderRadius: 12,
                    color: chartInk,
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="likes"
                  name="Likes"
                  stroke={chartAccent}
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="shares"
                  name="Shares"
                  stroke={chartInk}
                  strokeWidth={2}
                  dot={{ r: 2.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="comments"
                  name="Comments"
                  stroke={chartMuted}
                  strokeDasharray="4 4"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        )}

        {/* Platform Comparison */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 sm:rounded-2xl sm:p-5">
          <div className="mb-2 flex items-center justify-between sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold sm:text-base">Platform Comparison</h2>
              <p className="hidden text-xs text-[var(--fg-muted)] sm:block">
                Reach vs Impressions by connected network
              </p>
            </div>
            <span className="hidden rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-[11px] font-medium sm:inline-flex">
              Reach & Impressions
            </span>
          </div>
          <div className="h-44 w-full sm:h-64">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <BarChart data={summary.platformComparison} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={chartGrid} strokeDasharray="3 3" />
                <XAxis dataKey="platform" stroke={chartInk} fontSize={10} />
                <YAxis
                  width={40}
                  stroke={chartInk}
                  fontSize={10}
                  tickFormatter={(v: number) => formatCompactNumber(v)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: chartSurface,
                    borderColor: chartInk,
                    borderRadius: 12,
                    color: chartInk,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="reach" name="Reach" fill={chartAccent} radius={[6, 6, 0, 0]} />
                <Bar dataKey="impressions" name="Impressions" fill={chartInk} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Post Performance */}
        {isDesktop && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2.5 sm:rounded-2xl sm:p-5">
          <div className="mb-2 flex items-center justify-between sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-xs font-bold sm:text-base">Post Performance</h2>
              <p className="hidden text-xs text-[var(--fg-muted)] sm:block">
                Top published posts by interaction
              </p>
            </div>
            <span className="hidden rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-[11px] font-medium sm:inline-flex">
              Top Posts
            </span>
          </div>
          <div className="h-36 w-full sm:h-64">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <BarChart data={postPerformanceChartData} margin={{ top: 6, right: 6, left: -10, bottom: 0 }}>
                <CartesianGrid stroke={chartGrid} strokeDasharray="3 3" />
                <XAxis dataKey="name" stroke={chartInk} fontSize={10} />
                <YAxis width={38} stroke={chartInk} fontSize={10} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: chartSurface,
                    borderColor: chartInk,
                    borderRadius: 12,
                    color: chartInk,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="likes" name="Likes" fill={chartAccent} radius={[6, 6, 0, 0]} />
                <Bar dataKey="shares" name="Shares" fill={chartInk} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        )}
      </section>

      {/* Content Overview Section */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3.5 sm:p-5">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3 sm:items-center sm:pb-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold sm:text-lg">Content Pipeline</h2>
            <p className="mt-0.5 text-[11px] leading-snug text-[var(--fg-muted)] sm:text-xs">
              Live view synced with Posting, Scheduling, and History
            </p>
          </div>

          {/* Mobile: compact filter icon + dropdown inside card */}
          <div ref={pipelineFilterRef} className="relative shrink-0 sm:hidden">
            <button
              type="button"
              onClick={() => setPipelineFilterOpen((v) => !v)}
              aria-expanded={pipelineFilterOpen}
              aria-label="Filter content pipeline"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 text-[11px] font-semibold text-[var(--fg-ink)]"
            >
              <SlidersHorizontal size={13} />
              <span className="capitalize">{contentTab}</span>
            </button>

            {pipelineFilterOpen && (
              <div className="absolute right-0 z-30 mt-1.5 w-44 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-1.5 shadow-lg">
                {(
                  [
                    { id: 'upcoming', label: `Upcoming (${upcomingSchedules.length})` },
                    { id: 'published', label: `Published (${publishedPosts.length})` },
                    { id: 'drafts', label: `Drafts (${draftPosts.length})` },
                    { id: 'failed', label: `Failed (${failedJobs.length})` },
                    { id: 'best', label: 'Best Performing' },
                  ] as { id: ContentTab; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setContentTab(tab.id);
                      setPipelineFilterOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition ${
                      contentTab === tab.id
                        ? 'bg-[var(--accent)] text-[#1B1B1B]'
                        : 'text-[var(--fg-ink)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Desktop / Tablet: inline filter tabs */}
          <div className="hidden shrink-0 flex-nowrap items-center gap-1.5 sm:flex">
            {(
              [
                { id: 'upcoming', label: `Upcoming (${upcomingSchedules.length})` },
                { id: 'published', label: `Published (${dashboardData?.total_published_posts ?? publishedPosts.length})` },
                { id: 'drafts', label: `Drafts (${dashboardData?.total_drafts ?? draftPosts.length})` },
                { id: 'failed', label: `Failed (${dashboardData?.total_failed_posts ?? failedJobs.length})` },
                { id: 'best', label: 'Best Performing' },
              ] as { id: ContentTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setContentTab(tab.id)}
                className={`min-h-9 shrink-0 whitespace-nowrap rounded-xl px-3 text-xs font-semibold transition ${
                  contentTab === tab.id
                    ? 'bg-[var(--accent)] text-[#1B1B1B]'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid min-h-[168px] grid-cols-1 content-start gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
          {contentTab === 'upcoming' &&
            (upcomingSchedules.length === 0 ? (
              <p className="col-span-full flex min-h-[168px] items-center justify-center text-center text-sm text-[var(--fg-muted)]">
                <span>
                  No upcoming scheduled posts.{' '}
                  <Link to="/app/scheduling" className="font-semibold underline">
                    Schedule one now
                  </Link>
                  .
                </span>
              </p>
            ) : (
              upcomingSchedules.slice(0, isDesktop ? 6 : 4).map((item) => (
                <div
                  key={item.id}
                  className="flex min-w-0 flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--accent)] sm:text-xs">
                        <CalendarClock size={12} className="sm:h-[14px] sm:w-[14px]" /> Scheduled
                      </span>
                      <span className="truncate text-[10px] text-[var(--fg-muted)] sm:text-[11px]">
                        {formatDateByPreference(item.scheduledAt, settings.dateFormat, true)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 truncate text-xs font-semibold sm:mt-2 sm:text-sm">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 line-clamp-2 text-[10px] text-[var(--fg-muted)] sm:mt-1 sm:text-xs">
                      {item.captionPreview}
                    </p>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1 sm:mt-3 sm:gap-1.5">
                    {item.platforms.map((p) => (
                      <span
                        key={p}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] sm:px-2 sm:text-[11px]"
                      >
                        <PlatformIcon platform={p} size={11} />{' '}
                        <span className="hidden sm:inline">{PLATFORM_LABELS[p]}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))
            ))}

          {(contentTab === 'published' || contentTab === 'best') &&
            (contentTab === 'published' ? publishedPosts : bestPosts)
              .slice(0, isDesktop ? 6 : 4)
              .map((post) => (
                <div
                  key={post.id}
                  className="flex min-w-0 flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--accent)] sm:text-xs">
                        <CheckCircle2 size={12} className="sm:h-[14px] sm:w-[14px]" /> Published
                      </span>
                      <span className="truncate text-[10px] text-[var(--fg-muted)] sm:text-[11px]">
                        {formatDateByPreference(post.createdAt, settings.dateFormat)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 truncate text-xs font-semibold sm:mt-2 sm:text-sm">
                      {post.title}
                    </h3>
                    <p className="mt-0.5 line-clamp-2 text-[10px] text-[var(--fg-muted)] sm:mt-1 sm:text-xs">
                      {post.summary}
                    </p>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[10px] text-[var(--fg-muted)] sm:mt-3 sm:pt-2.5 sm:text-xs">
                    <span>Likes: {formatCompactNumber(post.metrics?.likes ?? 0)}</span>
                    <span>Reach: {formatCompactNumber(post.metrics?.reach ?? 0)}</span>
                  </div>
                </div>
              ))}

          {contentTab === 'drafts' &&
            (draftPosts.length === 0 ? (
              <p className="col-span-full flex min-h-[168px] items-center justify-center text-center text-sm text-[var(--fg-muted)]">
                No drafts saved yet.
              </p>
            ) : (
              draftPosts.slice(0, isDesktop ? 6 : 4).map((post) => (
                <div
                  key={post.id}
                  className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-4"
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <FileText size={12} className="sm:h-[14px] sm:w-[14px]" />{' '}
                      {post.status === 'pending_approval' ? 'Pending' : 'Draft'}
                    </span>
                    <span className="truncate text-[var(--fg-muted)]">
                      {formatDateByPreference(post.updatedAt, settings.dateFormat)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 truncate text-xs font-semibold sm:mt-2 sm:text-sm">
                    {post.title}
                  </h3>
                  <p className="mt-0.5 line-clamp-2 text-[10px] text-[var(--fg-muted)] sm:mt-1 sm:text-xs">
                    {post.summary}
                  </p>
                </div>
              ))
            ))}

          {(contentTab === 'failed' &&
            (failedJobs.length === 0 ? (
              <p className="col-span-full flex min-h-[168px] items-center justify-center text-center text-sm text-[var(--fg-muted)]">
                Zero failed posts right now.
              </p>
            ) : (
              failedJobs.slice(0, isDesktop ? 6 : 4).map((job) => (
                <div
                  key={job.id}
                  className="min-w-0 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-2.5 sm:p-4"
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <AlertTriangle size={12} className="text-[var(--accent)] sm:h-[14px] sm:w-[14px]" />{' '}
                      Failed
                    </span>
                    <span className="truncate">{PLATFORM_LABELS[job.platform]}</span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[10px] text-[var(--fg-muted)] sm:mt-2 sm:text-xs">
                    {job.resultMessage}
                  </p>
                  <Link
                    to="/app/history"
                    className="mt-2 inline-flex text-[10px] font-semibold underline underline-offset-4 sm:mt-3 sm:text-xs"
                  >
                    Retry in History
                  </Link>
                </div>
              ))
            )))}
        </div>
      </section>

      {/* Last Post Performance Across All Platforms */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3.5 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3 sm:mb-4">
          <div>
            <h2 className="text-sm font-bold sm:text-lg">Last Post Across All Platforms</h2>
            <p className="mt-0.5 text-[11px] text-[var(--fg-muted)] sm:text-xs">
              Latest posted content with likes, comments, and new followers per platform
            </p>
          </div>
          <Link
            to="/app/history"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--fg-ink)] hover:border-[var(--border-strong)]"
          >
            See All <ArrowUpRight size={12} />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
          {lastPostCards.map((card) => (
            <div
              key={card.key}
              className="flex min-w-0 flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-3.5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                  <PlatformIcon platform={card.platform} size={13} />
                  <span className="truncate text-xs font-bold sm:text-sm">
                    {PLATFORM_LABELS[card.platform]}
                  </span>
                  {card.accountLabel && (
                    <span className="truncate text-[10px] text-[var(--fg-muted)]">
                      {card.accountLabel}
                    </span>
                  )}
                </div>
                <span className="shrink-0 text-[10px] font-medium text-[var(--fg-muted)]">
                  {card.dateText}
                </span>
              </div>

              <div className="mt-2.5 flex items-start gap-2.5">
                <LastPostMediaThumb
                  thumbUrl={card.thumbUrl}
                  videoUrl={card.videoUrl}
                  isVideo={card.isVideo}
                  fallbackUrl={card.fallbackUrl}
                />
                <div className="min-w-0 flex-1">
                  <Link
                    to={card.targetTo}
                    className="block truncate text-xs font-semibold text-[var(--fg-ink)] hover:underline"
                  >
                    {card.title}
                  </Link>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--fg-muted)]">
                    {card.summary}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-[var(--border-subtle)] pt-2.5 text-center">
                <div className="rounded-lg bg-[var(--surface-muted)] px-1.5 py-1.5">
                  <p className="inline-flex items-center justify-center gap-1 text-[10px] text-[var(--fg-muted)]">
                    <Heart size={9} className="text-[var(--accent)]" />{' '}
                    <span>Likes</span>
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[var(--fg-ink)]">
                    {formatCompactNumber(card.likes)}
                  </p>
                </div>
                <div className="rounded-lg bg-[var(--surface-muted)] px-1.5 py-1.5">
                  <p className="inline-flex items-center justify-center gap-1 text-[10px] text-[var(--fg-muted)]">
                    <MessageCircle size={9} className="text-[var(--accent)]" />{' '}
                    <span>Comments</span>
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[var(--fg-ink)]">
                    {formatCompactNumber(card.comments)}
                  </p>
                </div>
                <div className="rounded-lg bg-[var(--surface-muted)] px-1.5 py-1.5">
                  <p className="inline-flex items-center justify-center gap-1 text-[10px] text-[var(--fg-muted)]">
                    <TrendingUp size={9} className="text-[var(--accent)]" />{' '}
                    <span>Reach</span>
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[var(--fg-ink)]">
                    {formatCompactNumber(card.reach)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
