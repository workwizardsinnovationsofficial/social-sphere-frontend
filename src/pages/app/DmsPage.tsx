import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Mic,
  Paperclip,
  Search,
  Send,
  SlidersHorizontal,
  Smile,
  X,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AutomationFlow } from '../../components/dms/AutomationFlow';
import { PLATFORM_LABELS, PlatformIcon } from '../../components/ui/PlatformIcon';
import { useInboxStore } from '../../store/inboxStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useToastStore } from '../../store/toastStore';
import type { Conversation } from '../../types';
import { formatRelativeTime } from '../../utils/formatters';

const DM_PLATFORMS: ('all' | Conversation['platform'])[] = [
  'all',
  'instagram',
  'whatsapp',
  'facebook',
  'linkedin',
  'x',
  'telegram',
];

export function DmsPage() {
  const [searchParams] = useSearchParams();
  const [sectionTab, setSectionTab] = useState<'inbox' | 'automation'>(
    searchParams.get('tab') === 'automation' ? 'automation' : 'inbox',
  );
  const [platformFilter, setPlatformFilter] = useState<'all' | Conversation['platform']>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'archived'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [dateWindow, setDateWindow] = useState<'all' | '24h' | '7d' | '30d'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [isThreadLoading, setIsThreadLoading] = useState(false);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachedFile, setAttachedFile] = useState<string | null>(null);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const threadTimerRef = useRef<number | null>(null);
  const replyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (threadTimerRef.current) window.clearTimeout(threadTimerRef.current);
    };
  }, []);

  const {
    conversations,
    rules,
    sendReply,
    markReadState,
    toggleArchive,
    addRule,
    updateRule,
    deleteRule,
  } = useInboxStore();
  const profile = useSettingsStore((s) => s.profile);
  const addToast = useToastStore((s) => s.addToast);

  const [refNow] = useState(() => Date.now());

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = conversations.filter((c) => {
      if (platformFilter !== 'all' && c.platform !== platformFilter) return false;
      if (statusFilter === 'active' && c.isArchived) return false;
      if (statusFilter === 'archived' && !c.isArchived) return false;

      if (dateWindow !== 'all') {
        const ts = new Date(c.lastMessageAt).getTime();
        const diffDays = (refNow - ts) / (1000 * 60 * 60 * 24);
        if (dateWindow === '24h' && diffDays > 1.5) return false;
        if (dateWindow === '7d' && diffDays > 7) return false;
        if (dateWindow === '30d' && diffDays > 30) return false;
      }

      if (
        q &&
        !c.customerName.toLowerCase().includes(q) &&
        !c.customerHandle.toLowerCase().includes(q) &&
        !c.messages.some((m) => m.content.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const tA = new Date(a.lastMessageAt).getTime();
      const tB = new Date(b.lastMessageAt).getTime();
      return sortOrder === 'newest' ? tB - tA : tA - tB;
    });
  }, [conversations, platformFilter, statusFilter, sortOrder, dateWindow, searchQuery, refNow]);

  const activeConversation = selectedConvId
    ? (conversations.find((c) => c.id === selectedConvId) ?? null)
    : null;

  const handleSelectConversation = (conv: Conversation) => {
    if (threadTimerRef.current) window.clearTimeout(threadTimerRef.current);
    setSelectedConvId(conv.id);
    setMobileShowThread(true);
    setIsThreadLoading(true);
    setEmojiOpen(false);
    if (conv.unreadCount > 0) {
      markReadState(conv.id, false);
    }
    threadTimerRef.current = window.setTimeout(() => {
      setIsThreadLoading(false);
      threadTimerRef.current = null;
    }, 500);
  };

  const resetReplyComposer = () => {
    setReplyText('');
    setAttachedFile(null);
    setEmojiOpen(false);
    if (replyTextareaRef.current) {
      replyTextareaRef.current.style.height = 'auto';
    }
  };

  const handleReplyChange = (value: string) => {
    setReplyText(value);
    const el = replyTextareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 136)}px`;
    }
  };

  const handleAttachFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAttachedFile(file.name);
  };

  const handleVoiceToggle = () => {
    if (!activeConversation) return;
    if (!isRecordingVoice) {
      setIsRecordingVoice(true);
      return;
    }
    setIsRecordingVoice(false);
    sendReply(activeConversation.id, '🎤 Voice message (0:04)', profile.fullName || 'Alex Rivera');
    addToast({ title: 'Voice message sent', variant: 'success' });
  };

  const handleSendReply = (e?: FormEvent) => {
    e?.preventDefault();
    if (!activeConversation) return;
    const text = replyText.trim();
    if (!text && !attachedFile) return;
    const finalMessage = attachedFile
      ? text
        ? `📎 ${attachedFile}\n${text}`
        : `📎 ${attachedFile}`
      : text;
    sendReply(activeConversation.id, finalMessage, profile.fullName || 'Alex Rivera');
    resetReplyComposer();
    addToast({
      title: 'Demo DM reply saved',
      description: `Added to local thread with ${activeConversation.customerName}. Not sent externally.`,
      variant: 'success',
    });
  };

  const handleReplyKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendReply();
    }
  };

  return (
    <div
      className={
        sectionTab === 'inbox'
          ? 'flex h-[calc(100dvh-11.5rem)] flex-col gap-2.5 overflow-hidden md:h-[calc(100dvh-7.5rem)] md:gap-3'
          : 'space-y-3'
      }
    >
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-bold tracking-tight">DMs</h1>

        <div className="inline-flex rounded-lg border border-[var(--border-strong)] p-0.5">
          <button
            type="button"
            onClick={() => setSectionTab('inbox')}
            className={`min-h-8 rounded-md px-3 text-xs font-semibold transition ${
              sectionTab === 'inbox' ? 'bg-[var(--accent)] text-[#1B1B1B]' : 'text-[var(--fg-muted)]'
            }`}
          >
            Inbox ({conversations.filter((c) => !c.isArchived).length})
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('automation')}
            className={`min-h-8 rounded-md px-3 text-xs font-semibold transition ${
              sectionTab === 'automation'
                ? 'bg-[var(--accent)] text-[#1B1B1B]'
                : 'text-[var(--fg-muted)]'
            }`}
          >
            Automation ({rules.length})
          </button>
          <Link
            to="/app/comments"
            className="inline-flex min-h-8 items-center rounded-md px-3 text-xs font-semibold text-[var(--fg-muted)] transition hover:text-[var(--fg-ink)] sm:hidden"
          >
            Comments
          </Link>
        </div>
      </div>

      {sectionTab === 'inbox' ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden md:gap-3">
          {/* Top Platform Filter Icons */}
          <div
            role="tablist"
            aria-label="Filter conversations by platform"
            className="flex shrink-0 flex-nowrap items-center gap-1.5 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap"
          >
            {DM_PLATFORMS.map((plat) => {
              const active = platformFilter === plat;
              const count =
                plat === 'all'
                  ? conversations.length
                  : conversations.filter((c) => c.platform === plat).length;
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
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active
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
                  placeholder="Search DMs..."
                  aria-label="Search conversations"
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
                        { id: 'active', label: 'Active' },
                        { id: 'archived', label: 'Archived' },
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

          {/* Desktop Filters & Search Bar */}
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
                placeholder="Search customer, handle, or message..."
                aria-label="Search conversations"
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
              <option value="active">Active Inbox</option>
              <option value="archived">Archived</option>
            </select>

            <select
              aria-label="Sort conversations"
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

          <div className="grid min-h-0 flex-1 gap-3 overflow-hidden lg:grid-cols-12">
            {/* Left: Conversation List (scrolls independently) */}
            <section
              aria-label="Conversations list"
              className={`min-h-0 flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2.5 lg:col-span-5 ${
                mobileShowThread ? 'hidden lg:flex' : 'flex'
              }`}
            >
              <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {filteredConversations.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[var(--border-strong)] p-5 text-center text-xs text-[var(--fg-muted)]">
                    No conversations match your current filters.
                  </div>
                ) : (
                  filteredConversations.map((conv) => {
                    const lastMsg = conv.messages[conv.messages.length - 1];
                    const isActive = activeConversation?.id === conv.id;
                    return (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => handleSelectConversation(conv)}
                        className={`w-full rounded-lg border p-2.5 text-left transition ${
                          isActive
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[11px] font-bold text-[var(--fg-ink)]">
                              {conv.customerInitials}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold">{conv.customerName}</p>
                              <p className="flex items-center gap-1 text-[10px] text-[var(--fg-muted)]">
                                <PlatformIcon platform={conv.platform} size={10} />
                                <span className="truncate">{conv.customerHandle}</span>
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-[10px] text-[var(--fg-subtle)]">
                              {formatRelativeTime(conv.lastMessageAt)}
                            </p>
                            {conv.unreadCount > 0 && (
                              <span className="mt-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[9px] font-bold text-[#1B1B1B]">
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                        {lastMsg && (
                          <p className="mt-1.5 line-clamp-2 text-[11px] text-[var(--fg-muted)]">
                            {lastMsg.content}
                          </p>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </section>

            {/* Right: Message History & Reply (scrolls messages independently) */}
            <section
              aria-label="Conversation thread"
              className={`min-h-0 flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] lg:col-span-7 ${
                mobileShowThread ? 'flex' : 'hidden lg:flex'
              }`}
            >
              {activeConversation && !isThreadLoading ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setMobileShowThread(false)}
                        aria-label="Back to conversation list"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] lg:hidden"
                      >
                        <ArrowLeft size={14} />
                      </button>
                      <div>
                        <h2 className="text-xs font-bold">{activeConversation.customerName}</h2>
                        <p className="flex items-center gap-1 text-[11px] text-[var(--fg-muted)]">
                          <PlatformIcon platform={activeConversation.platform} size={11} />
                          <span>{PLATFORM_LABELS[activeConversation.platform]}</span>
                          <span>•</span>
                          <span>{activeConversation.customerHandle}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          toggleArchive(activeConversation.id);
                          addToast({
                            title: activeConversation.isArchived
                              ? 'Conversation restored to active inbox'
                              : 'Conversation archived',
                            variant: 'info',
                          });
                        }}
                        className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-[11px] font-medium hover:bg-[var(--surface-hover)]"
                      >
                        {activeConversation.isArchived ? (
                          <>
                            <ArchiveRestore size={12} /> Unarchive
                          </>
                        ) : (
                          <>
                            <Archive size={12} /> Archive
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Messages */}
                  <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3">
                    {activeConversation.messages.map((msg) => {
                      const isCustomer = msg.sender === 'customer';
                      const isAutomation = msg.sender === 'automation';
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isCustomer ? 'items-start' : 'items-end'}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-xl border px-3 py-2 text-xs ${
                              isCustomer
                                ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-ink)]'
                                : isAutomation
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg-ink)]'
                                  : 'border-[var(--border-strong)] bg-[var(--surface-muted)] text-[var(--fg-ink)]'
                            }`}
                          >
                            <p className="mb-0.5 text-[10px] font-semibold opacity-70">
                              {msg.senderName}
                            </p>
                            <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                          </div>
                          <span className="mt-0.5 text-[10px] text-[var(--fg-subtle)]">
                            {formatRelativeTime(msg.timestamp)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Reply Composer (WhatsApp-style compact pill, auto-grows on multi-line) */}
                  <form
                    onSubmit={handleSendReply}
                    className="relative px-2.5 pt-1 pb-2.5"
                  >
                    {emojiOpen && (
                      <div className="mb-2 flex flex-wrap gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-2 shadow-lg">
                        {['😊', '👍', '🔥', '✨', '❤️', '🙏', '🎉', '👏', '😂', '🚀', '💯', '✅'].map(
                          (em) => (
                            <button
                              key={em}
                              type="button"
                              onClick={() => {
                                handleReplyChange(`${replyText}${em}`);
                                setEmojiOpen(false);
                              }}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-base hover:bg-[var(--surface-hover)]"
                            >
                              {em}
                            </button>
                          ),
                        )}
                      </div>
                    )}

                    {attachedFile && (
                      <div className="mb-2 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium">
                        <Paperclip size={11} className="text-[var(--accent)]" />
                        <span className="max-w-[200px] truncate">{attachedFile}</span>
                        <button
                          type="button"
                          onClick={() => setAttachedFile(null)}
                          aria-label="Remove attachment"
                          className="text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
                        >
                          <X size={11} />
                        </button>
                      </div>
                    )}

                    {isRecordingVoice && (
                      <div className="mb-2 flex items-center justify-between rounded-xl border border-red-400/50 bg-red-500/10 px-3 py-1.5 text-[11px] font-medium text-red-600 dark:text-red-400">
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                          Recording voice... tap mic to send
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsRecordingVoice(false)}
                          className="text-[10px] underline"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    <label htmlFor="dm-reply-box" className="visually-hidden">
                      Type a message
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleAttachFile}
                      className="hidden"
                    />

                    <div className="flex items-end gap-1.5 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 shadow-sm">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        aria-label="Attach file"
                        title="Attach file"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg-ink)]"
                      >
                        <Paperclip size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setEmojiOpen((v) => !v)}
                        aria-label="Add emoji"
                        aria-expanded={emojiOpen}
                        title="Emoji"
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition ${
                          emojiOpen
                            ? 'bg-[var(--accent-soft)] text-[var(--fg-ink)]'
                            : 'text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg-ink)]'
                        }`}
                      >
                        <Smile size={15} />
                      </button>

                      <textarea
                        ref={replyTextareaRef}
                        id="dm-reply-box"
                        rows={1}
                        value={replyText}
                        onChange={(e) => handleReplyChange(e.target.value)}
                        onKeyDown={handleReplyKeyDown}
                        placeholder="Type a message"
                        className="max-h-34 min-h-7 flex-1 resize-none border-0 bg-transparent py-1 text-xs leading-snug text-[var(--fg-ink)] !outline-none focus:!outline-none focus-visible:!outline-none focus:ring-0 placeholder:text-[var(--fg-muted)]"
                      />

                      {replyText.trim() || attachedFile ? (
                        <button
                          type="submit"
                          aria-label="Send message"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[#1B1B1B] transition hover:opacity-90"
                        >
                          <Send size={14} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleVoiceToggle}
                          aria-label={isRecordingVoice ? 'Send voice message' : 'Record voice message'}
                          title={isRecordingVoice ? 'Tap to send voice' : 'Voice message'}
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                            isRecordingVoice
                              ? 'bg-red-500 text-white'
                              : 'text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg-ink)]'
                          }`}
                        >
                          <Mic size={15} />
                        </button>
                      )}
                    </div>
                  </form>
                </>
              ) : (
                /* Right-side Skeleton Structure (until user clicks a DM, or 0.5s loading) */
                <div className="flex flex-1 flex-col justify-between">
                  {/* Skeleton Header */}
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`h-8 w-8 rounded-lg bg-[var(--bg-canvas)] ${
                          isThreadLoading ? 'animate-pulse' : ''
                        }`}
                      />
                      <div className="space-y-1.5">
                        <div
                          className={`h-3 w-28 rounded bg-[var(--bg-canvas)] ${
                            isThreadLoading ? 'animate-pulse' : ''
                          }`}
                        />
                        <div
                          className={`h-2.5 w-20 rounded bg-[var(--bg-canvas)]/70 ${
                            isThreadLoading ? 'animate-pulse' : ''
                          }`}
                        />
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <div className="h-7 w-14 rounded-md bg-[var(--bg-canvas)]" />
                      <div className="h-7 w-16 rounded-md bg-[var(--bg-canvas)]" />
                    </div>
                  </div>

                  {/* Skeleton Message Bubbles */}
                  <div className="flex flex-1 flex-col justify-center space-y-3 p-4">
                    <div
                      className={`h-12 w-3/5 self-start rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 ${
                        isThreadLoading ? 'animate-pulse' : ''
                      }`}
                    />
                    <div
                      className={`h-10 w-2/5 self-end rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 ${
                        isThreadLoading ? 'animate-pulse' : ''
                      }`}
                    />
                    <div
                      className={`h-14 w-2/3 self-start rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 ${
                        isThreadLoading ? 'animate-pulse' : ''
                      }`}
                    />
                    {!isThreadLoading && (
                      <p className="pt-2 text-center text-xs text-[var(--fg-muted)]">
                        Click any conversation on the left to open messages
                      </p>
                    )}
                  </div>

                  {/* Skeleton Reply Bar */}
                  <div className="border-t border-[var(--border-subtle)] p-2.5">
                    <div
                      className={`h-10 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 ${
                        isThreadLoading ? 'animate-pulse' : ''
                      }`}
                    />
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      ) : (
        <AutomationFlow
          rules={rules}
          onSaveRule={(payload) => addRule(payload)}
          onToggleRule={(id, enabled) => updateRule(id, { enabled })}
          onDeleteRule={(id) => {
            deleteRule(id);
            addToast({ title: 'Automation deleted', variant: 'info' });
          }}
          onNotify={(title, description, variant = 'info') =>
            addToast({ title, description, variant })
          }
          onBackToInbox={() => setSectionTab('inbox')}
        />
      )}
    </div>
  );
}
