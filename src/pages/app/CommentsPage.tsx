import { Reply, Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PLATFORM_LABELS, PlatformIcon } from '../../components/ui/PlatformIcon';
import { useInboxStore } from '../../store/inboxStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useToastStore } from '../../store/toastStore';
import type { Comment, PublishablePlatform } from '../../types';
import { formatDateByPreference } from '../../utils/formatters';

const COMMENT_PLATFORMS: ('all' | PublishablePlatform)[] = [
  'all',
  'instagram',
  'facebook',
  'linkedin',
  'youtube',
  'x',
  'pinterest',
];

// Light gray action chip in light mode, readable light-blue chip in dark mode.
const COMMENT_ACTION_BUTTON =
  'inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[#E5E7EB] px-2 py-1 text-[10px] font-medium text-[#1B1B1B] transition hover:bg-[#D1D5DB] dark:border-[#93C5FD]/60 dark:bg-[#BFDBFE] dark:text-[#1E3A8A] dark:hover:bg-[#A7CBF9]';

export function CommentsPage() {
  const [platformFilter, setPlatformFilter] = useState<'all' | PublishablePlatform>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'replied'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [dateWindow, setDateWindow] = useState<'all' | '24h' | '7d' | '30d'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const { comments, replyToComment, reloadInbox } = useInboxStore();
  const { profile, settings } = useSettingsStore();
  const addToast = useToastStore((s) => s.addToast);

  // Self-heal a stale store (e.g. after hot reload) so the preview comments
  // always appear while the comments backend is pending.
  useEffect(() => {
    if (comments.length === 0) reloadInbox();
  }, [comments.length, reloadInbox]);

  const [refNow] = useState(() => Date.now());

  const filteredComments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = comments.filter((c) => {
      if (platformFilter !== 'all' && c.platform !== platformFilter) return false;
      if (statusFilter === 'replied' && c.status !== 'replied') return false;

      if (dateWindow !== 'all') {
        const ts = new Date(c.createdAt).getTime();
        const diffDays = (refNow - ts) / (1000 * 60 * 60 * 24);
        if (dateWindow === '24h' && diffDays > 1.5) return false;
        if (dateWindow === '7d' && diffDays > 7) return false;
        if (dateWindow === '30d' && diffDays > 30) return false;
      }

      if (
        q &&
        !c.authorName.toLowerCase().includes(q) &&
        !c.authorUsername.toLowerCase().includes(q) &&
        !c.content.toLowerCase().includes(q) &&
        !c.postTitle.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const tA = new Date(a.createdAt).getTime();
      const tB = new Date(b.createdAt).getTime();
      return sortOrder === 'newest' ? tB - tA : tA - tB;
    });
  }, [comments, platformFilter, statusFilter, sortOrder, dateWindow, searchQuery, refNow]);

  const handleSubmitReply = (e: FormEvent, comment: Comment) => {
    e.preventDefault();
    if (!replyDraft.trim()) return;
    replyToComment(comment.id, replyDraft, profile.fullName || 'Social Sphere Team');
    setActiveReplyId(null);
    setReplyDraft('');
    addToast({
      title: 'Reply posted',
      description: `Replied to ${comment.authorUsername}.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-3">
      {/* Mobile Header with Inbox / Automation / Comments switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:hidden">
        <h1 className="text-lg font-bold tracking-tight">Comments</h1>
        <div className="inline-flex rounded-lg border border-[var(--border-strong)] p-0.5">
          <Link
            to="/app/dms"
            className="inline-flex min-h-8 items-center rounded-md px-3 text-xs font-semibold text-[var(--fg-muted)]"
          >
            Inbox
          </Link>
          <Link
            to="/app/dms?tab=automation"
            className="inline-flex min-h-8 items-center rounded-md px-3 text-xs font-semibold text-[var(--fg-muted)]"
          >
            Automation
          </Link>
          <span className="inline-flex min-h-8 items-center rounded-md bg-[var(--accent)] px-3 text-xs font-semibold text-[#1B1B1B]">
            Comments
          </span>
        </div>
      </div>

      {/* Mobile Single-Line Search + Filters Button */}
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
              placeholder="Search comments..."
              aria-label="Search comments"
              className="min-h-8 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] pr-2.5 pl-8 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            aria-expanded={mobileFiltersOpen}
            className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${mobileFiltersOpen ||
              statusFilter !== 'all' ||
              sortOrder !== 'newest' ||
              dateWindow !== 'all'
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
                    { id: 'replied', label: 'Replied' },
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
                Sort
              </p>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'newest', label: 'Newest' },
                    { id: 'oldest', label: 'Oldest' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSortOrder(opt.id);
                      setMobileFiltersOpen(false);
                    }}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                      sortOrder === opt.id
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
                      setDateWindow(opt.id);
                      setMobileFiltersOpen(false);
                    }}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                      dateWindow === opt.id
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

      {/* Desktop Filters & Search Bar - at top */}
      <div className="hidden gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2.5 sm:grid sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search
            size={13}
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--fg-muted)]"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search username, post title, or comment..."
            aria-label="Search comments"
            className="min-h-8 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] pr-2.5 pl-8 text-xs"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="min-h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 text-xs"
        >
          <option value="all">Status: All</option>
          <option value="replied">Replied</option>
        </select>

        <select
          aria-label="Sort comments"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
          className="min-h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 text-xs"
        >
          <option value="newest">Sort: Newest first</option>
          <option value="oldest">Sort: Oldest first</option>
        </select>

        <select
          aria-label="Filter by date range"
          value={dateWindow}
          onChange={(e) => setDateWindow(e.target.value as typeof dateWindow)}
          className="min-h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 text-xs"
        >
          <option value="all">Date: All time</option>
          <option value="24h">Last 24 hours</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
        </select>
      </div>

      {/* Platform Filter Icons (apps) - at top, below filters */}
      <div
        role="tablist"
        aria-label="Filter comments by platform"
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap"
      >
        {COMMENT_PLATFORMS.map((plat) => {
          const active = platformFilter === plat;
          const count =
            plat === 'all' ? comments.length : comments.filter((c) => c.platform === plat).length;
          return (
            <button
              key={plat}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={plat === 'all' ? 'All platforms' : PLATFORM_LABELS[plat]}
              onClick={() => setPlatformFilter(plat)}
              className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2 text-[11px] font-semibold transition sm:px-2.5 ${active
                ? 'border-[#B5B1A6] bg-[#E6E3DA] text-[#27272A] dark:border-[#63636E] dark:bg-[#3F3F46] dark:text-[#F4F1E9]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-ink)] hover:bg-[#EFECE4] dark:hover:bg-[#323238]'
                }`}
            >
              {plat !== 'all' && <PlatformIcon platform={plat} size={13} />}
              <span className={plat === 'all' ? '' : 'hidden sm:inline'}>
                {plat === 'all' ? 'All' : PLATFORM_LABELS[plat]}
              </span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${active
                  ? 'border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-ink)]'
                  : 'bg-[var(--surface-muted)]'
                  }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Comments heading - desktop */}
      <div className="hidden sm:block">
        <h1 className="text-lg font-bold tracking-tight">Comments</h1>
      </div>

      {/* Comment List */}
      <div className="space-y-2.5">
        {filteredComments.length === 0 ? (
          <div className="border border-dashed border-[var(--border-strong)] p-6 text-center">
            <p className="text-xs font-semibold">No comments match your selected filters.</p>
            <button
              type="button"
              onClick={() => {
                setPlatformFilter('all');
                setStatusFilter('all');
                setDateWindow('all');
                setSearchQuery('');
              }}
              className="mt-2.5 min-h-8 rounded-lg border border-[var(--border-strong)] px-3 text-[11px] font-semibold hover:bg-[#EFECE4] dark:hover:bg-[#323238]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredComments.map((comment) => {
            return (
              <article
                key={comment.id}
                className={`border p-3 ${!comment.isRead
                  ? 'border-[var(--border-strong)] bg-[var(--bg-canvas)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-muted)]'
                  }`}
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E5E7EB] text-[11px] font-bold text-[#1B1B1B] dark:bg-[#9CA3AF] dark:text-[#1B1B1B]">
                    {comment.authorInitials}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-xs font-bold">{comment.authorName}</h2>
                      <span className="text-[11px] text-[var(--fg-muted)]">{comment.authorUsername}</span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-medium">
                        <PlatformIcon platform={comment.platform} size={11} />
                        {PLATFORM_LABELS[comment.platform]}
                      </span>
                      {comment.status === 'replied' && (
                        <span className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-semibold uppercase">
                          {comment.status}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs leading-relaxed text-[var(--fg-ink)]">
                      {comment.content}
                    </p>

                    <p className="mt-1 text-[11px] text-[var(--fg-muted)]">
                      {formatDateByPreference(comment.createdAt, settings.dateFormat, true)} • On{' '}
                      <span className="font-medium text-[var(--fg-ink)]">{comment.postTitle}</span>
                    </p>
                  </div>
                </div>

                {/* Reply button */}
                <div className="mt-2 flex items-center gap-2">
                  <button
                    onClick={() => setActiveReplyId(comment.id)}
                    className={COMMENT_ACTION_BUTTON}
                  >
                    <Reply size={12} /> Reply
                  </button>
                </div>

                {/* Reply Form */}
                {activeReplyId === comment.id && (
                  <form
                    onSubmit={(e) => handleSubmitReply(e, comment)}
                    className="mt-2 border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                  >
                    <div>
                      <textarea
                        rows={2}
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder="Write a reply..."
                        className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-2 text-xs"
                      />
                    </div>

                    <div className="mt-2 flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveReplyId(null)}
                        className="px-3 text-[11px] font-medium hover:bg-[var(--surface-hover)]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-3 text-[11px] font-medium bg-[#E5E7EB] hover:bg-[#D1D5DB] text-[#1B1B1B] dark:bg-[#BFDBFE] dark:text-[#1E3A8A] dark:hover:bg-[#A7CBF9]"
                      >
                        Post
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}