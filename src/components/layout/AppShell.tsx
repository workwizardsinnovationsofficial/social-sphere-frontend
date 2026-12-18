import {
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  History,
  Home,
  Link2,
  LogOut,
  MailCheck,
  MessageSquare,
  MessagesSquare,
  Moon,
  PenSquare,
  Plus,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { EmailVerificationModal } from '../auth/EmailVerificationModal';
import { getWebmailTarget } from '../../services/authService';
import { useAccountStore } from '../../store/accountStore';
import { useAuthStore } from '../../store/authStore';
import { useNotificationStore } from '../../store/notificationStore';
import { usePostStore } from '../../store/postStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useThemeStore } from '../../store/themeStore';
import { useToastStore } from '../../store/toastStore';
import { BrandLogo } from '../ui/BrandLogo';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { SUBSCRIPTION_PLANS } from '../../data/demoPlans';
import { getSideMenuTranslations, type SideMenuTranslations } from '../../utils/indianLanguages';
import {
  INDIA_TIME_ZONE,
  formatIstDate,
  formatIstTime12h,
} from '../../utils/istTime';

const APP_NAV_ITEMS: readonly {
  to: string;
  labelKey: keyof SideMenuTranslations;
  icon: typeof Home;
}[] = [
  { to: '/app/dashboard', labelKey: 'dashboard', icon: Home },
  { to: '/app/dms', labelKey: 'dms', icon: MessageSquare },
  { to: '/app/comments', labelKey: 'comments', icon: MessagesSquare },
  { to: '/app/connects', labelKey: 'connects', icon: Link2 },
  { to: '/app/posting', labelKey: 'posting', icon: PenSquare },
  { to: '/app/scheduling', labelKey: 'scheduling', icon: CalendarDays },
  { to: '/app/history', labelKey: 'history', icon: History },
];

function getIndiaHour(date: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: INDIA_TIME_ZONE,
    hour: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(date);
  return Number(parts.find((part) => part.type === 'hour')?.value ?? '0');
}

function formatIndiaDate(date: Date): string {
  const iso = date.toISOString();
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: INDIA_TIME_ZONE,
    weekday: 'long',
  }).format(date);
  return `${weekday}, ${formatIstDate(iso)} • ${formatIstTime12h(iso)}`;
}

function getGreeting(hour: number) {
  if (hour >= 5 && hour < 12) {
    return { label: 'Good Morning', emoji: '🌅' };
  }
  if (hour >= 12 && hour < 17) {
    return { label: 'Good Afternoon', emoji: '☀️' };
  }
  if (hour >= 17 && hour < 21) {
    return { label: 'Good Evening', emoji: '🌇' };
  }
  return { label: 'Good Night', emoji: '🌙' };
}

export function AppShell({ children }: { children: ReactNode }) {
  const [tabletCollapsed, setTabletCollapsed] = useState(false);
  const [tabletDrawerOpen, setTabletDrawerOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const mobileProfileRef = useRef<HTMLDivElement>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const {
    session,
    logout,
    refreshSession,
    openVerificationModal,
    verificationModalOpen,
    verificationEmailSent,
  } = useAuthStore();
  const profile = useSettingsStore((s) => s.profile);
  const loadFromBackend = useSettingsStore((s) => s.loadFromBackend);
  const resetSettings = useSettingsStore((s) => s.reset);
  const currentPlanId = useSettingsStore((s) => s.planState.currentPlanId);
  const currentPlanName =
    SUBSCRIPTION_PLANS.find((p) => p.id === currentPlanId)?.name ?? 'Free';
  const { resolvedTheme, toggleLightDark } = useThemeStore();
  const {
    unreadCount,
    loadNotifications,
    reset: resetNotifications,
  } = useNotificationStore();
  const { jobs } = usePostStore();
  const addToast = useToastStore((s) => s.addToast);

  const failedJobsCount = jobs.filter((j) => j.status === 'failed').length;
  const totalNotifications = unreadCount > 0 ? unreadCount : failedJobsCount;

  useEffect(() => {
    if (!session?.userId) return;
    void loadFromBackend();
    void loadNotifications();
  }, [session?.userId, loadFromBackend, loadNotifications]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('verified') === 'true') {
      void refreshSession();
      addToast({
        title: 'Email verified successfully!',
        description: 'All SocialSphere features are now unlocked.',
        variant: 'success',
      });
      params.delete('verified');
      const nextSearch = params.toString();
      navigate(`${location.pathname}${nextSearch ? `?${nextSearch}` : ''}`, { replace: true });
    }
  }, [location.pathname, location.search, navigate, refreshSession, addToast]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!profileMenuOpen && !mobileProfileOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
      if (mobileProfileRef.current && !mobileProfileRef.current.contains(event.target as Node)) {
        setMobileProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [profileMenuOpen, mobileProfileOpen]);

  const greeting = getGreeting(getIndiaHour(now));
  const indiaDate = formatIndiaDate(now);
  const firstName = (profile.fullName || session?.fullName || 'Creator').split(' ')[0];
  const t = getSideMenuTranslations(profile.preferredLanguage);

  const requestLogoutConfirm = () => {
    setProfileMenuOpen(false);
    setMobileProfileOpen(false);
    setMobileMoreOpen(false);
    setTabletDrawerOpen(false);
    setLogoutConfirmOpen(true);
  };

  const handleLogout = async () => {
    setLogoutConfirmOpen(false);
    await logout();
    resetSettings();
    resetNotifications();
    useAccountStore.getState().resetAccounts();
    usePostStore.getState().reset();
    addToast({
      title: 'Signed out',
      description: 'You have been signed out of your workspace.',
      variant: 'info',
    });
    navigate('/login');
  };

  const initials = (profile.fullName || session?.fullName || 'AR')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-h-dvh bg-[var(--bg-canvas)] text-[var(--fg-ink)]">
      {/* Desktop & Tablet Left Sidebar */}
      <aside
        aria-label="Application navigation"
        className={`hidden shrink-0 flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] text-[var(--sidebar-ink)] md:flex ${
          tabletCollapsed ? 'md:w-20 lg:w-64' : 'md:w-64'
        } sticky top-0 h-dvh transition-[width] duration-200`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--sidebar-border)] px-4">
          <BrandLogo to="/app/dashboard" inverted compact={tabletCollapsed} />
          <button
            type="button"
            onClick={() => setTabletCollapsed((v) => !v)}
            aria-label={tabletCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden h-9 w-9 items-center justify-center rounded-lg border border-[var(--sidebar-border)] text-[#F4F1E9] hover:bg-[rgba(244, 241, 233,0.08)] md:inline-flex lg:hidden"
          >
            {tabletCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pt-4 pb-2">
          {APP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const label = t[item.labelKey];

            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={label}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#4A4A50] text-[#F4F1E9] font-semibold shadow-sm'
                      : 'text-[rgba(244, 241, 233,0.82)] hover:bg-[#353539] hover:text-[#F4F1E9] active:bg-[#5A5A62]'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon size={18} className="shrink-0" aria-hidden="true" />
                  <span className={tabletCollapsed ? 'md:hidden lg:inline' : ''}>
                    {label}
                  </span>
                </span>
              </NavLink>
            );
          })}
        </nav>

        <div ref={profileMenuRef} className="relative border-t border-[var(--sidebar-border)] p-3">
          {profileMenuOpen && (
            <div className="absolute bottom-full left-3 z-50 mb-2 w-60 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-2 text-[var(--fg-ink)] shadow-xl">
              <div className="border-b border-[var(--border-subtle)] px-3 py-2">
                <p className="truncate text-sm font-semibold">{profile.fullName || session?.fullName}</p>
                <p className="truncate text-xs text-[var(--fg-muted)]">{profile.email || session?.email}</p>
              </div>
              <div className="mt-1 space-y-1">
                <Link
                  to="/app/profile"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--surface-hover)]"
                >
                  <User size={15} /> {t.profile}
                </Link>
                <Link
                  to="/app/billing"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--surface-hover)]"
                >
                  <CreditCard size={15} /> {t.billing}
                </Link>
                <Link
                  to="/app/settings"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--surface-hover)]"
                >
                  <Settings size={15} /> {t.settings}
                </Link>
                <button
                  type="button"
                  onClick={requestLogoutConfirm}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-[var(--surface-hover)]"
                >
                  <LogOut size={15} /> {t.logout}
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setProfileMenuOpen((v) => !v);
            }}
            aria-expanded={profileMenuOpen}
            aria-label="Open profile menu"
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[rgba(244, 241, 233,0.9)] transition hover:bg-[#353539] hover:text-[#F4F1E9] active:bg-[#5A5A62]"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--accent)] text-xs font-bold text-[#1B1B1B]">
              {profile.avatarUrl ? (
                <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                initials
              )}
            </span>
            <span className={`min-w-0 text-left ${tabletCollapsed ? 'md:hidden lg:block' : ''}`}>
              <span className="block truncate text-sm font-medium leading-tight">
                {profile.fullName || session?.fullName || 'Workspace User'}
              </span>
              <span className="block truncate text-[11px] font-normal text-[rgba(244,241,233,0.65)]">
                {currentPlanName} Plan
              </span>
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:h-20 sm:px-6">
            <div className="flex items-center md:hidden">
              <BrandLogo to="/app/dashboard" />
            </div>

            {/* India-time greeting (replaces the global search) */}
            <div className="hidden min-w-0 flex-1 items-center gap-3 sm:flex">
              <span className="shrink-0 text-3xl leading-none select-none" aria-hidden="true">
                {greeting.emoji}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xl font-bold tracking-tight text-[var(--fg-ink)] sm:text-2xl">
                  {greeting.label}, {firstName}!
                </p>
                <p className="truncate text-sm font-medium text-[var(--fg-muted)]">
                  {indiaDate}
                </p>
              </div>
            </div>

            {/* Right Actions */}
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={toggleLightDark}
                aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)] sm:h-10 sm:w-10 sm:rounded-xl"
              >
                {resolvedTheme === 'dark' ? (
                  <Sun size={15} className="sm:h-[18px] sm:w-[18px]" />
                ) : (
                  <Moon size={15} className="sm:h-[18px] sm:w-[18px]" />
                )}
              </button>

              {/* Notifications (Dedicated Page) */}
              <NavLink
                to="/app/notifications"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setMobileProfileOpen(false);
                }}
                aria-label="Notifications"
                className={({ isActive }) =>
                  `relative inline-flex h-8 w-8 items-center justify-center rounded-lg border transition sm:h-10 sm:w-10 sm:rounded-xl ${
                    isActive
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg-ink)]'
                      : 'border-[var(--border-subtle)] text-[var(--fg-ink)] hover:bg-[var(--surface-hover)]'
                  }`
                }
              >
                <Bell size={15} className="sm:h-[18px] sm:w-[18px]" />
                {totalNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[9px] font-bold text-[#1B1B1B] sm:h-5 sm:min-w-5 sm:text-[10px]">
                    {totalNotifications}
                  </span>
                )}
              </NavLink>

              {/* Mobile Navbar Profile Icon */}
              <div ref={mobileProfileRef} className="relative md:hidden">
                <button
                  type="button"
                  onClick={() => {
                    setMobileProfileOpen((v) => !v);
                  }}
                  aria-expanded={mobileProfileOpen}
                  aria-label="Open profile menu"
                  className="inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--accent)] text-[11px] font-bold text-[#1B1B1B]"
                >
                  {profile.avatarUrl ? (
                    <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    initials
                  )}
                </button>

                {mobileProfileOpen && (
                  <div className="absolute right-0 z-40 mt-2 w-56 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-2 text-[var(--fg-ink)] shadow-xl">
                    <div className="border-b border-[var(--border-subtle)] px-3 py-2">
                      <p className="truncate text-sm font-semibold">{profile.fullName || session?.fullName}</p>
                      <p className="truncate text-[11px] text-[var(--fg-muted)]">
                        {currentPlanName} Plan
                      </p>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <Link
                        to="/app/profile"
                        onClick={() => setMobileProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--surface-hover)]"
                      >
                        <User size={15} /> {t.profile}
                      </Link>
                      <Link
                        to="/app/comments"
                        onClick={() => setMobileProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--surface-hover)]"
                      >
                        <MessagesSquare size={15} /> {t.comments}
                      </Link>
                      <Link
                        to="/app/connects"
                        onClick={() => setMobileProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--surface-hover)]"
                      >
                        <Link2 size={15} /> {t.connects}
                      </Link>
                      <Link
                        to="/app/notifications"
                        onClick={() => setMobileProfileOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-[var(--surface-hover)]"
                      >
                        <span className="flex items-center gap-2">
                          <Bell size={15} /> Notifications
                        </span>
                        {totalNotifications > 0 && (
                          <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold text-[#1B1B1B]">
                            {totalNotifications}
                          </span>
                        )}
                      </Link>
                      <Link
                        to="/app/billing"
                        onClick={() => setMobileProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--surface-hover)]"
                      >
                        <CreditCard size={15} /> {t.billing}
                      </Link>
                      <Link
                        to="/app/settings"
                        onClick={() => setMobileProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--surface-hover)]"
                      >
                        <Settings size={15} /> {t.settings}
                      </Link>
                      <button
                        type="button"
                        onClick={requestLogoutConfirm}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-[var(--surface-hover)]"
                      >
                        <LogOut size={15} /> {t.logout}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="w-full flex-1 px-4 pt-5 pb-24 sm:px-6 md:pb-8 lg:px-10">
          {session && !session.isVerified && !verificationModalOpen && (
            <div
              role="region"
              aria-label="Email verification reminder"
              className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <MailCheck size={15} className="shrink-0 text-[var(--accent)]" />
                <span className="truncate font-medium text-[var(--fg-ink)]">
                  Verify <span className="font-semibold">{session.email}</span> to connect social accounts, create posts, and publish.
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {verificationEmailSent && (
                  <a
                    href={getWebmailTarget(session.email).url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 text-xs font-semibold text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)]"
                  >
                    <span>{getWebmailTarget(session.email).label}</span>
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={openVerificationModal}
                  className="inline-flex h-8 items-center rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90"
                >
                  {verificationEmailSent ? 'Verification Status' : 'Verify Email'}
                </button>
              </div>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <NavLink
          to="/app/dashboard"
          className={({ isActive }) =>
            `flex min-h-11 min-w-12 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[11px] font-medium ${
              isActive ? 'text-[var(--accent)] font-semibold' : 'text-[var(--fg-muted)]'
            }`
          }
        >
          <Home size={18} />
          <span>{t.home}</span>
        </NavLink>

        <NavLink
          to="/app/dms"
          className={({ isActive }) =>
            `relative flex min-h-11 min-w-12 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[11px] font-medium ${
              isActive ? 'text-[var(--accent)] font-semibold' : 'text-[var(--fg-muted)]'
            }`
          }
        >
          <MessageSquare size={18} />
          <span>{t.dms}</span>
        </NavLink>

        <Link
          to="/app/posting"
          aria-label="Create Post"
          className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent)] text-[#1B1B1B] shadow-md"
        >
          <Plus size={22} />
        </Link>

        <NavLink
          to="/app/scheduling"
          className={({ isActive }) =>
            `flex min-h-11 min-w-12 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[11px] font-medium ${
              isActive ? 'text-[var(--accent)] font-semibold' : 'text-[var(--fg-muted)]'
            }`
          }
        >
          <CalendarDays size={18} />
          <span>{t.schedule}</span>
        </NavLink>

        <NavLink
          to="/app/history"
          className={({ isActive }) =>
            `relative flex min-h-11 min-w-12 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[11px] font-medium ${
              isActive ? 'text-[var(--accent)] font-semibold' : 'text-[var(--fg-muted)]'
            }`
          }
        >
          <History size={18} />
          <span>{t.history}</span>
          {failedJobsCount > 0 && (
            <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[var(--accent)]" />
          )}
        </NavLink>
      </nav>

      {/* Mobile Drawer / Tablet Drawer */}
      <Modal
        open={tabletDrawerOpen}
        onClose={() => setTabletDrawerOpen(false)}
        title="SOCIAL SPHERE Navigation"
        subtitle="Switch between workspace modules"
      >
        <div className="space-y-1.5">
          {APP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setTabletDrawerOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#3F3F46] text-[#F4F1E9] font-semibold'
                      : 'border border-[var(--border-subtle)] text-[var(--fg-ink)] hover:bg-[var(--surface-hover)] active:bg-[var(--border-subtle)]'
                  }`
                }
              >
                <Icon size={18} />
                <span>{t[item.labelKey]}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={requestLogoutConfirm}
            className="mt-2 flex min-h-12 w-full items-center gap-3 rounded-xl border border-[var(--border-strong)] px-3.5 text-sm font-medium"
          >
            <LogOut size={18} />
            <span>{t.logout}</span>
          </button>
        </div>
      </Modal>

      {/* Mobile More Menu Sheet */}
      <Modal
        open={mobileMoreOpen}
        onClose={() => setMobileMoreOpen(false)}
        title="More Workspace Tools"
        subtitle="Access every SOCIAL SPHERE module"
      >
        <div className="grid grid-cols-2 gap-2.5">
          {APP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMoreOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-14 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B] font-semibold'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-ink)]'
                  }`
                }
              >
                <Icon size={18} className="shrink-0" />
                <span className="truncate">{t[item.labelKey]}</span>
              </NavLink>
            );
          })}
        </div>
        <button
          type="button"
          onClick={requestLogoutConfirm}
          className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] px-4 text-sm font-medium"
        >
          <LogOut size={17} /> {t.logout}
        </button>
      </Modal>

      <ConfirmDialog
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={() => void handleLogout()}
        title="Log out of SOCIAL SPHERE?"
        description="You will remain signed in on this browser unless you log out. Are you sure you want to log out?"
        confirmLabel={t.logout}
        cancelLabel="Stay signed in"
      />

      <EmailVerificationModal />
    </div>
  );
}
