import { CheckCircle2, ChevronDown, Laptop, Mail, RotateCcw, Shield, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TwoFactorSetupModal } from '../../components/auth/TwoFactorSetupModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Switch } from '../../components/ui/Switch';
import { apiClient, getApiErrorMessage } from '../../services/apiClient';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useToastStore } from '../../store/toastStore';
import type { TwoFactorStatusOut } from '../../types/api';
import { INDIAN_LANGUAGES } from '../../utils/indianLanguages';
import { formatIstDateTime } from '../../utils/istTime';

export function SettingsPage() {
  const {
    profile,
    settings,
    updateProfile,
    updateSettings,
    revokeOtherSession,
    loadFromBackend,
    refreshSessions,
  } = useSettingsStore();
  const addToast = useToastStore((s) => s.addToast);
  const openVerificationModal = useAuthStore((s) => s.openVerificationModal);
  const refreshSession = useAuthStore((s) => s.refreshSession);
  const location = useLocation();

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'lang' | 'voice' | null>(null);
  const [twoFactorStatus, setTwoFactorStatus] = useState<TwoFactorStatusOut | null>(null);
  const [twoFactorLoading, setTwoFactorLoading] = useState(true);
  const [twoFactorModalMode, setTwoFactorModalMode] = useState<'enable' | 'disable' | null>(null);
  const contentPrefRef = useRef<HTMLDivElement>(null);
  const securitySectionRef = useRef<HTMLElement>(null);

  const loadTwoFactorStatus = useCallback(async () => {
    setTwoFactorLoading(true);
    try {
      const status = await authService.getTwoFactorStatus();
      setTwoFactorStatus(status);
    } catch {
      // Handled gracefully
    } finally {
      setTwoFactorLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFromBackend();
    void refreshSessions();
    void loadTwoFactorStatus();
  }, [loadFromBackend, refreshSessions, loadTwoFactorStatus]);

  useEffect(() => {
    if (location.search.includes('section=security') || location.hash === '#two-factor') {
      securitySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.search, location.hash]);

  useEffect(() => {
    if (!openDropdown) return;
    const onDown = (e: MouseEvent) => {
      if (contentPrefRef.current && !contentPrefRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [openDropdown]);

  const handleResetDemoData = async () => {
    try {
      const exported = await apiClient.get<Record<string, unknown>>('/users/me/export');
      const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `socialsphere-export-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      addToast({
        title: 'Data export ready',
        description: 'Downloaded your SocialSphere workspace export.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Export failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Settings</h1>
        <p className="mt-0.5 text-xs text-[var(--fg-muted)] sm:text-sm">
          Customize notifications, language, content defaults, and security.
        </p>
      </div>

      {/* Notification Preferences */}
      <section className="min-w-0 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 sm:p-6">
        <h2 className="text-sm font-bold sm:text-lg">Notification Preferences</h2>
        <div className="mt-2.5 divide-y divide-[var(--border-subtle)] sm:mt-4 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:divide-y-0">
          <div className="py-1.5 sm:py-2">
            <Switch
              id="notif-pub"
              label="Publishing Results"
              description="Alerts when jobs succeed or fail."
              checked={settings.notifications.publishResults}
              onChange={(val) =>
                updateSettings({
                  notifications: { ...settings.notifications, publishResults: val },
                })
              }
            />
          </div>
          <div className="py-1.5 sm:py-2">
            <Switch
              id="notif-dm"
              label="New Direct Messages"
              description="Highlight unread DM threads."
              checked={settings.notifications.newMessages}
              onChange={(val) =>
                updateSettings({
                  notifications: { ...settings.notifications, newMessages: val },
                })
              }
            />
          </div>
          <div className="py-1.5 sm:py-2">
            <Switch
              id="notif-cmt"
              label="Comment Replies"
              description="Track unanswered comments."
              checked={settings.notifications.newComments}
              onChange={(val) =>
                updateSettings({
                  notifications: { ...settings.notifications, newComments: val },
                })
              }
            />
          </div>
          <div className="py-1.5 sm:py-2">
            <Switch
              id="notif-auto"
              label="Automation Alerts"
              description="Notify when keyword rule triggers."
              checked={settings.notifications.automationTriggers}
              onChange={(val) =>
                updateSettings({
                  notifications: { ...settings.notifications, automationTriggers: val },
                })
              }
            />
          </div>
        </div>
      </section>

      {/* Content Preferences */}
      <section
        ref={contentPrefRef}
        className="min-w-0 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 sm:p-6"
      >
        <h2 className="text-sm font-bold sm:text-lg">Content Preferences</h2>

        <div className="mt-3 grid gap-3 sm:mt-4 sm:grid-cols-2 sm:gap-4">
          <div className="relative min-w-0">
            <span className="mb-1.5 block text-xs font-semibold">Language</span>
            <button
              type="button"
              onClick={() => setOpenDropdown((v) => (v === 'lang' ? null : 'lang'))}
              aria-expanded={openDropdown === 'lang'}
              className="flex min-h-10 w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-left text-xs sm:min-h-11 sm:text-sm"
            >
              <span className="truncate">
                {(
                  INDIAN_LANGUAGES.find((l) => l.value === profile.preferredLanguage) ??
                  INDIAN_LANGUAGES[0]
                ).label}
              </span>
              <ChevronDown size={14} className="shrink-0 text-[var(--fg-muted)]" />
            </button>

            {openDropdown === 'lang' && (
              <div className="absolute right-0 left-0 z-30 mt-1 max-h-48 overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-1 shadow-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {INDIAN_LANGUAGES.map((lang) => {
                  const active =
                    (profile.preferredLanguage || 'English') === lang.value;
                  return (
                    <button
                      key={lang.value}
                      type="button"
                      onClick={() => {
                        updateProfile({ preferredLanguage: lang.value });
                        updateSettings({ language: lang.value });
                        addToast({ title: `Language changed to ${lang.value}`, variant: 'info' });
                        setOpenDropdown(null);
                      }}
                      className={`flex w-full items-center rounded-lg px-2.5 py-2 text-left text-xs transition ${
                        active
                          ? 'bg-[var(--accent)] font-semibold text-[#1B1B1B]'
                          : 'text-[var(--fg-ink)] hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      <span className="truncate">{lang.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="relative min-w-0">
            <span className="mb-1.5 block text-xs font-semibold">
              Default Brand Voice
            </span>
            <button
              type="button"
              onClick={() => setOpenDropdown((v) => (v === 'voice' ? null : 'voice'))}
              aria-expanded={openDropdown === 'voice'}
              className="flex min-h-10 w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-left text-xs sm:min-h-11 sm:text-sm"
            >
              <span className="truncate">{settings.aiPreferences.brandVoice}</span>
              <ChevronDown size={14} className="shrink-0 text-[var(--fg-muted)]" />
            </button>

            {openDropdown === 'voice' && (
              <div className="absolute right-0 left-0 z-30 mt-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-1 shadow-xl">
                {(
                  [
                    'Balanced & Clear',
                    'Bold & Direct',
                    'Warm & Community',
                    'Executive & Analytical',
                  ] as const
                ).map((voice) => {
                  const active = settings.aiPreferences.brandVoice === voice;
                  return (
                    <button
                      key={voice}
                      type="button"
                      onClick={() => {
                        updateSettings({
                          aiPreferences: {
                            ...settings.aiPreferences,
                            brandVoice: voice,
                          },
                        });
                        setOpenDropdown(null);
                      }}
                      className={`flex w-full items-center rounded-lg px-2.5 py-2 text-left text-xs transition ${
                        active
                          ? 'bg-[var(--accent)] font-semibold text-[#1B1B1B]'
                          : 'text-[var(--fg-ink)] hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      <span className="truncate">{voice}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="set-tags" className="mb-1.5 block text-xs font-semibold">
              Default Hashtags
            </label>
            <input
              id="set-tags"
              type="text"
              value={settings.aiPreferences.defaultHashtags}
              onChange={(e) =>
                updateSettings({
                  aiPreferences: { ...settings.aiPreferences, defaultHashtags: e.target.value },
                })
              }
              className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs sm:min-h-11 sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="set-cta" className="mb-1.5 block text-xs font-semibold">
              Default CTA
            </label>
            <input
              id="set-cta"
              type="text"
              value={settings.aiPreferences.defaultCta}
              onChange={(e) =>
                updateSettings({
                  aiPreferences: { ...settings.aiPreferences, defaultCta: e.target.value },
                })
              }
              className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs sm:min-h-11 sm:text-sm"
            />
          </div>
        </div>
      </section>

      {/* Security — Two-Step Verification */}
      <section
        id="two-factor"
        ref={securitySectionRef}
        className={`min-w-0 rounded-2xl border bg-[var(--surface-muted)] p-4 sm:p-6 ${
          location.search.includes('section=security') || location.hash === '#two-factor'
            ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/30'
            : 'border-[var(--border-subtle)]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold tracking-wider text-[var(--fg-muted)] uppercase sm:text-[11px]">
              Settings &bull; Security
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <ShieldCheck size={18} className="shrink-0 text-[var(--accent)]" />
              <h2 className="text-sm font-bold sm:text-lg">Two-Step Verification</h2>
              {!twoFactorLoading && twoFactorStatus && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold sm:text-xs ${
                    twoFactorStatus.two_factor_enabled
                      ? 'bg-[var(--accent)] text-[#1B1B1B]'
                      : 'border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-muted)]'
                  }`}
                >
                  {twoFactorStatus.two_factor_enabled && <CheckCircle2 size={11} />}
                  {twoFactorStatus.two_factor_enabled ? 'Enabled' : 'Disabled'}
                </span>
              )}
            </div>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[var(--fg-muted)] sm:text-sm">
              Add an extra layer of security to your SocialSphere account. When enabled, you will be required to enter a verification code sent to your registered email during login.
            </p>
          </div>

          <div className="shrink-0 pt-1">
            <Switch
              id="toggle-two-factor"
              label=""
              ariaLabel="Toggle Two-Step Verification"
              checked={Boolean(twoFactorStatus?.two_factor_enabled)}
              disabled={twoFactorLoading || !twoFactorStatus}
              onChange={(nextChecked) => {
                if (!twoFactorStatus) return;
                setTwoFactorModalMode(nextChecked ? 'enable' : 'disable');
              }}
            />
          </div>
        </div>

        <div className="mt-4 grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 sm:grid-cols-3 sm:gap-4 sm:p-4">
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-[var(--fg-muted)] uppercase">
              Verification Method
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-ink)] sm:text-sm">
              <Mail size={14} className="shrink-0 text-[var(--accent)]" />
              <span>Email Verification (6-Digit OTP)</span>
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold tracking-wide text-[var(--fg-muted)] uppercase">
              Registered Email
            </p>
            <p className="mt-1 truncate text-xs font-semibold text-[var(--fg-ink)] sm:text-sm">
              {twoFactorLoading
                ? 'Loading...'
                : twoFactorStatus?.masked_email || 'Unavailable'}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold tracking-wide text-[var(--fg-muted)] uppercase">
              Last Updated (IST)
            </p>
            <p className="mt-1 text-xs font-semibold text-[var(--fg-ink)] sm:text-sm">
              {twoFactorLoading
                ? 'Loading...'
                : twoFactorStatus?.two_factor_updated_at
                  ? formatIstDateTime(twoFactorStatus.two_factor_updated_at)
                  : 'Not configured yet'}
            </p>
          </div>
        </div>

        {!twoFactorLoading && twoFactorStatus && !twoFactorStatus.email_verified && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs">
            <span className="font-medium text-[var(--fg-ink)]">
              Verify your registered email address before enabling Two-Step Verification.
            </span>
            <button
              type="button"
              onClick={openVerificationModal}
              className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[#1B1B1B] hover:opacity-90"
            >
              Verify Email
            </button>
          </div>
        )}
      </section>

      {/* Row 3: Security & Active Sessions (Left) + Account Data Reset (Right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
        <section className="min-w-0 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <Shield size={16} className="shrink-0 text-[var(--accent)] sm:h-[18px] sm:w-[18px]" />
            <h2 className="truncate text-sm font-bold sm:text-lg">Security & Sessions</h2>
          </div>
          <p className="mt-1 text-xs leading-snug text-[var(--fg-muted)]">
            Workspace login is isolated from social OAuth tokens.
          </p>

          <div className="mt-3 space-y-2 sm:mt-4 sm:space-y-2.5">
            {settings.activeSessions.map((sess) => (
              <div
                key={sess.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs sm:p-3"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Laptop size={14} className="shrink-0 text-[var(--accent)] sm:h-4 sm:w-4" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{sess.device}</p>
                    <p className="truncate text-[var(--fg-muted)]">
                      {sess.location} • {sess.lastActive}
                    </p>
                  </div>
                </div>
                {sess.current ? (
                  <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[9px] font-bold text-[#1B1B1B] sm:px-2.5 sm:text-[10px]">
                    Current
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await revokeOtherSession(sess.id);
                        addToast({ title: 'Session revoked', variant: 'info' });
                      } catch (err) {
                        addToast({
                          title: 'Unable to revoke session',
                          description: getApiErrorMessage(err),
                          variant: 'error',
                        });
                      }
                    }}
                    className="rounded-lg border border-[var(--border-strong)] px-2 py-0.5 text-[10px] font-semibold hover:bg-[var(--surface-hover)] sm:px-2.5 sm:py-1 sm:text-xs"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="flex min-w-0 flex-col justify-between rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] p-4 sm:p-6">
          <div>
            <h2 className="text-sm font-bold sm:text-lg">Workspace Data Export</h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
              Download your account profile, settings, connected social channels, posts, and media metadata as JSON in IST.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-xs font-semibold hover:bg-[var(--surface-hover)] sm:mt-5 sm:min-h-11 sm:px-4"
          >
            <RotateCcw size={14} className="sm:h-[15px] sm:w-[15px]" /> Export Data
          </button>
        </section>
      </div>

      <TwoFactorSetupModal
        open={twoFactorModalMode !== null}
        mode={twoFactorModalMode ?? 'enable'}
        status={twoFactorStatus}
        onClose={() => setTwoFactorModalMode(null)}
        onCompleted={(updated) => {
          setTwoFactorStatus(updated);
          void refreshSession();
          void loadTwoFactorStatus();
        }}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleResetDemoData}
        title="Export workspace data?"
        description="Download a JSON snapshot of your SocialSphere account data."
        confirmLabel="Download Export"
      />
    </div>
  );
}
