import {
  ArrowLeft,
  Bookmark,
  FileText,
  Heart,
  Info,
  MessageCircle,
  RefreshCw,
  Repeat2,
  Send,
} from 'lucide-react';
import { useState } from 'react';
import { analyticsService } from '../../services/analyticsService';
import { getApiErrorMessage } from '../../services/apiClient';
import { useToastStore } from '../../store/toastStore';
import type { Post, PublishingJob } from '../../types';
import type { PostAnalyticsOut } from '../../types/api';
import { formatDateByPreference } from '../../utils/formatters';
import { PLATFORM_LABELS, PlatformIcon } from '../ui/PlatformIcon';

interface PostInsightsViewProps {
  job: PublishingJob;
  matchedPost?: Post;
  backendAnalytics?: PostAnalyticsOut;
  onAnalyticsSynced?: (synced: PostAnalyticsOut[]) => void;
  dateFormat: 'MMM dd, yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd';
  onBack: () => void;
  hideTopBar?: boolean;
}

interface InsightsMetrics {
  views: number | null;
  accountsReached: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  reposts: number | null;
  saves: number | null;
  interactions: number | null;
  profileVisits: number | null;
  follows: number | null;
  profileActivity: number | null;
  viewsFollowersPct: number | null;
  interactionsFollowersPct: number | null;
  sources: { label: string; pct: number }[];
  audience: {
    gender: { label: string; pct: number }[];
    country: { label: string; pct: number }[];
    age: { label: string; pct: number }[];
  };
  unsupportedReason: string | null;
}

function buildInsightsForJob(
  matchedPost?: Post,
  backendAnalytics?: PostAnalyticsOut,
): InsightsMetrics {
  const likes = backendAnalytics?.likes ?? matchedPost?.metrics?.likes ?? null;
  const comments = backendAnalytics?.comments ?? matchedPost?.metrics?.comments ?? null;
  const shares = backendAnalytics?.shares ?? matchedPost?.metrics?.shares ?? null;
  const views =
    backendAnalytics?.views ??
    backendAnalytics?.impressions ??
    matchedPost?.metrics?.impressions ??
    null;
  const accountsReached = backendAnalytics?.reach ?? matchedPost?.metrics?.reach ?? null;
  const interactions =
    backendAnalytics?.total_interactions ?? backendAnalytics?.engagement ?? null;

  return {
    views,
    accountsReached,
    likes,
    comments,
    shares,
    reposts: backendAnalytics?.reposts ?? null,
    saves: backendAnalytics?.saves ?? null,
    interactions,
    profileVisits: backendAnalytics?.profile_visits ?? null,
    follows: backendAnalytics?.follows ?? null,
    profileActivity: null,
    viewsFollowersPct: null,
    interactionsFollowersPct: null,
    sources: [],
    audience: {
      gender: [],
      country: [],
      age: [],
    },
    unsupportedReason:
      backendAnalytics && !backendAnalytics.supported
        ? backendAnalytics.unsupported_reason || 'Platform analytics unavailable.'
        : null,
  };
}

function DonutRing({
  label,
  total,
  followersPct,
}: {
  label: string;
  total: number | null;
  followersPct: number | null;
}) {
  if (followersPct === null || total === null || total === 0) {
    return (
      <div className="space-y-3 text-center">
        <div className="flex justify-center">
          <div className="relative h-32 w-32">
            <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
              <circle
                cx="70"
                cy="70"
                r={58}
                fill="none"
                stroke="currentColor"
                className="text-[var(--border-strong)]/40"
                strokeWidth="8"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium text-[var(--fg-muted)]">{label}</span>
              <span className="mt-0.5 text-2xl font-bold tracking-tight text-[var(--fg-ink)]">
                {total === null ? '—' : total.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
        <div className="space-y-1.5 text-xs text-[var(--fg-muted)]">
          <div className="flex items-center justify-between">
            <span>Followers</span>
            <span className="font-semibold">—</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Non-followers</span>
            <span className="font-semibold">—</span>
          </div>
        </div>
        <p className="text-[10px] text-[var(--fg-muted)]">
          Follower breakdown is not available for this publication.
        </p>
      </div>
    );
  }
  const nonFollowersPct = Number((100 - followersPct).toFixed(1));
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const followersLen = (followersPct / 100) * circumference;
  const nonFollowersLen = circumference - followersLen;

  return (
    <div className="space-y-3">
      <div className="flex justify-center">
        <div className="relative h-32 w-32">
          <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="#2F5E38"
              strokeWidth="8"
              strokeDasharray={`${nonFollowersLen} ${circumference}`}
              strokeDashoffset={-followersLen}
              strokeLinecap="round"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="#7FB23A"
              strokeWidth="8"
              strokeDasharray={`${followersLen} ${circumference}`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-medium text-[var(--fg-muted)]">{label}</span>
            <span className="mt-0.5 text-2xl font-bold tracking-tight text-[var(--fg-ink)]">
              {total.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 font-medium text-[var(--fg-ink)]">
            <span className="h-2 w-2 rounded-full bg-[#7FB23A]" />
            Followers
          </span>
          <span className="font-semibold tabular-nums text-[var(--fg-ink)]">{followersPct}%</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 font-medium text-[var(--fg-ink)]">
            <span className="h-2 w-2 rounded-full bg-[#2F5E38]" />
            Non-followers
          </span>
          <span className="font-semibold tabular-nums text-[var(--fg-ink)]">
            {nonFollowersPct}%
          </span>
        </div>
      </div>
    </div>
  );
}

export function PostInsightsView({
  job,
  matchedPost,
  backendAnalytics,
  onAnalyticsSynced,
  dateFormat,
  onBack,
  hideTopBar = false,
}: PostInsightsViewProps) {
  const [audienceTab, setAudienceTab] = useState<'gender' | 'country' | 'age'>('gender');
  const [syncing, setSyncing] = useState(false);
  const addToast = useToastStore((s) => s.addToast);
  const m = buildInsightsForJob(matchedPost, backendAnalytics);

  const handleSyncMetrics = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const synced = await analyticsService.syncPostAnalytics(job.postId);
      onAnalyticsSynced?.(synced);
      addToast({
        title: synced.length > 0 ? 'Analytics synced' : 'No published analytics available yet',
        variant: synced.length > 0 ? 'success' : 'info',
      });
    } catch (err) {
      addToast({
        title: 'Sync failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-3 text-[var(--fg-ink)]">
      {/* Top Bar */}
      {!hideTopBar && (
        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3.5 py-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to history"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--surface-hover)]"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="flex items-center gap-2">
            <PlatformIcon platform={job.platform} size={15} />
            <h1 className="text-sm font-bold tracking-tight sm:text-base">Post insights</h1>
          </div>
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncMetrics}
            aria-label="Sync post metrics"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--accent)] hover:bg-[var(--surface-hover)] disabled:opacity-50"
          >
            <RefreshCw size={15} className={syncing ? 'animate-spin' : ''} />
          </button>
        </div>
      )}

      {/* Insights Body */}
      <div className="space-y-2.5">
        {/* Media Preview + Date + 5 Quick Icons */}
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
          <div className="flex flex-col items-center text-center">
            {job.media ? (
              <img
                src={job.media.previewUrl}
                alt=""
                className="h-28 w-24 rounded-xl border border-[var(--border-subtle)] object-cover shadow-sm"
              />
            ) : (
              <div className="flex h-24 w-28 flex-col items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2">
                <FileText size={18} className="text-[var(--fg-muted)]" />
                <p className="line-clamp-2 text-[10px] text-[var(--fg-muted)]">
                  {job.captionSnapshot}
                </p>
              </div>
            )}

            <p className="mt-2 text-[11px] text-[var(--fg-muted)]">
              {formatDateByPreference(job.executedAt, dateFormat, true)} •{' '}
              {PLATFORM_LABELS[job.platform]}
            </p>

            <div className="mt-3 grid w-full grid-cols-5 gap-1.5 text-center">
              <div className="flex flex-col items-center gap-0.5">
                <Heart size={14} />
                <span className="text-[11px] font-bold tabular-nums">{m.likes ?? '—'}</span>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <MessageCircle size={14} />
                <span className="text-[11px] font-bold tabular-nums">{m.comments ?? '—'}</span>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <Send size={14} />
                <span className="text-[11px] font-bold tabular-nums">{m.shares ?? '—'}</span>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <Repeat2 size={14} />
                <span className="text-[11px] font-bold tabular-nums">{m.reposts ?? '—'}</span>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <Bookmark size={14} />
                <span className="text-[11px] font-bold tabular-nums">{m.saves ?? '—'}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Overview */}
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-bold">Overview</h3>
            <Info size={13} className="text-[var(--fg-muted)]" />
          </div>
          <div className="mt-2 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[var(--fg-muted)]">Views</span>
              <span className="font-semibold tabular-nums">
                {m.views === null ? '—' : m.views.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--fg-muted)]">Interactions</span>
              <span className="font-semibold tabular-nums">
                {m.interactions === null ? '—' : m.interactions.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--fg-muted)]">Profile activity</span>
              <span className="font-semibold tabular-nums">
                {m.profileActivity === null ? '—' : m.profileActivity.toLocaleString()}
              </span>
            </div>
          </div>
        </section>

        {/* Views + Top Sources */}
        <section className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-bold">Views</h3>
            <Info size={13} className="text-[var(--fg-muted)]" />
          </div>

          <DonutRing label="Views" total={m.views} followersPct={m.viewsFollowersPct} />

          <div className="space-y-2 border-t border-[var(--border-subtle)] pt-2.5">
            <h4 className="text-xs font-bold">Top sources of views</h4>
            {m.sources.map((src) => (
              <div key={src.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span>{src.label}</span>
                  <span className="font-semibold tabular-nums">{src.pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                  <div
                    className="h-full rounded-full bg-[#7FB23A]"
                    style={{ width: `${Math.min(100, src.pct)}%` }}
                  />
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between pt-1 text-xs">
              <span className="text-[var(--fg-muted)]">Accounts reached</span>
              <span className="font-semibold tabular-nums">
                {m.accountsReached === null ? '—' : m.accountsReached.toLocaleString()}
              </span>
            </div>
          </div>
        </section>

        {/* Interactions */}
        <section className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-bold">Interactions</h3>
            <Info size={13} className="text-[var(--fg-muted)]" />
          </div>

          <DonutRing
            label="Interactions"
            total={m.interactions}
            followersPct={m.interactionsFollowersPct}
          />

          <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
            {[
              { label: 'Likes', val: m.likes },
              { label: 'Shares', val: m.shares },
              { label: 'Comments', val: m.comments },
              { label: 'Saves', val: m.saves },
              { label: 'Reposts', val: m.reposts },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <span className="text-[var(--fg-muted)]">{row.label}</span>
                <span className="font-semibold tabular-nums">{row.val ?? '—'}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Profile activity */}
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-bold">Profile activity</h3>
              <Info size={13} className="text-[var(--fg-muted)]" />
            </div>
            <span className="text-sm font-bold tabular-nums">{m.profileActivity ?? '—'}</span>
          </div>
          <div className="mt-2 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[var(--fg-muted)]">Profile visits</span>
              <span className="font-semibold tabular-nums">{m.profileVisits ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--fg-muted)]">Follows</span>
              <span className="font-semibold tabular-nums">{m.follows ?? '—'}</span>
            </div>
          </div>
        </section>

        {/* Audience */}
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-bold">Audience</h3>
            <Info size={13} className="text-[var(--fg-muted)]" />
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {(
              [
                { id: 'gender', label: 'Gender' },
                { id: 'country', label: 'Country' },
                { id: 'age', label: 'Age' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAudienceTab(tab.id)}
                className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold transition ${
                  audienceTab === tab.id
                    ? 'border-[var(--fg-ink)] bg-[var(--bg-canvas)] text-[var(--fg-ink)]'
                    : 'border-[var(--border-subtle)] text-[var(--fg-muted)] hover:border-[var(--border-strong)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-2">
            {m.audience[audienceTab].length === 0 ? (
              <p className="text-[11px] text-[var(--fg-muted)]">
                {m.unsupportedReason || 'Demographic breakdown is not provided by the backend analytics API.'}
              </p>
            ) : (
              m.audience[audienceTab].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span>{row.label}</span>
                    <span className="font-semibold tabular-nums">{row.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                    <div
                      className="h-full rounded-full bg-[#7FB23A]"
                      style={{ width: `${Math.min(100, row.pct)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
