import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Info,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Modal } from '../../components/ui/Modal';
import {
  PLATFORM_BRAND_COLORS,
  PlatformIcon,
} from '../../components/ui/PlatformIcon';
import { SocialAvatar } from '../../components/ui/SocialAvatar';
import {
  CAPABILITY_LABELS,
  PLATFORM_CATALOG,
  PLATFORM_ORDER,
  type PlatformCatalogEntry,
  type PlatformCapabilities,
} from '../../data/platformCatalog';
import { useSocialAccountActions } from '../../hooks/useSocialAccountActions';
import { getApiErrorMessage } from '../../services/apiClient';
import {
  PLATFORM_CONNECTION_SERVICES,
  pinterestConnectionService,
  telegramConnectionService,
  whatsappConnectionService,
  type PinterestBoard,
} from '../../services/connections';
import { useAccountStore } from '../../store/accountStore';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import type { SocialAccount, SocialPlatform } from '../../types';
import type {
  AvailableAccountCandidate,
  BackendSocialPlatform,
  ProviderInfoOut,
  TelegramChallengeOut,
} from '../../types/api';
import {
  launchSocialOAuthPopup,
  subscribeSocialConnectResult,
} from '../../utils/oauthPopup';
import { formatSocialAccountMeta } from '../../utils/socialAccountDisplay';

const INSTAGRAM_URL = 'https://www.instagram.com/';
const FACEBOOK_URL = 'https://www.facebook.com/';

type InstagramConnectStep = 'choose' | 'check';
type InstagramAccountKind = 'professional' | 'personal';

const CAPABILITY_KEYS = [
  'publishing',
  'messaging',
  'comments',
  'analytics',
] as const satisfies readonly (keyof PlatformCapabilities)[];

const PROFESSIONAL_FEATURES = [
  { label: 'Automatic posting', text: "You schedule and we'll post" },
  { label: 'Notifications', text: 'We notify you, then you finish in app' },
  { label: 'Community', text: 'Easily reply to comments' },
  { label: 'Sent Post Metrics', text: 'View past post performance' },
];

function formatAvailabilityLabel(status?: string): string {
  switch (status) {
    case 'configured':
      return 'Ready to connect';
    case 'missing_client_secret':
      return 'Credentials incomplete';
    case 'trial_access_pending':
      return 'Trial access pending';
    case 'verification_pending':
      return 'Verification pending';
    case 'setup_pending':
      return 'Setup pending';
    case 'unsupported':
      return 'Unsupported';
    default:
      return 'Unavailable';
  }
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="text-[11px] font-bold tracking-[0.14em] text-[var(--fg-muted)] uppercase">
      {children}
    </h3>
  );
}

function BulletList({ items, tone = 'default' }: { items: string[]; tone?: 'default' | 'warning' }) {
  return (
    <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          {tone === 'warning' ? (
            <AlertTriangle size={13} className="mt-0.5 shrink-0 text-amber-500" />
          ) : (
            <Check size={13} className="mt-0.5 shrink-0 text-[var(--accent)]" />
          )}
          <span className="min-w-0 break-words">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function CapabilityChips({ capabilities }: { capabilities: PlatformCapabilities }) {
  return (
    <div className="flex flex-wrap gap-1">
      {CAPABILITY_KEYS.filter((key) => capabilities[key]).map((key) => (
        <span
          key={key}
          className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-ink)] dark:border-white/10 dark:bg-white/[0.04] dark:text-[var(--fg-muted)]"
        >
          {CAPABILITY_LABELS[key]}
        </span>
      ))}
    </div>
  );
}

function PlatformMark({ entry, size }: { entry: PlatformCatalogEntry; size: number }) {
  const brand = PLATFORM_BRAND_COLORS[entry.id];
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-xl border"
      style={{
        width: size,
        height: size,
        backgroundColor: brand.bg,
        borderColor: brand.border,
        color: brand.fg,
      }}
      aria-hidden="true"
    >
      <PlatformIcon platform={entry.id} variant="glyph" size={Math.round(size * 0.52)} />
    </span>
  );
}

function FacebookMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="mt-0.5 shrink-0">
      <circle cx="12" cy="12" r="10" fill="#1877F2" />
      <path
        d="M13.5 19.8v-6.9h2.3l.35-2.7H13.5V8.48c0-.78.22-1.31 1.34-1.31h1.43V4.75c-.25-.03-1.1-.11-2.08-.11-2.06 0-3.47 1.26-3.47 3.57v1.99H8.4v2.7h2.32v6.9h2.78Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function ConnectedAccountsList({
  accounts,
  busyId,
  onValidate,
  onReconnect,
  onDisconnect,
}: {
  accounts: SocialAccount[];
  busyId: string | null;
  onValidate: (id: string) => void;
  onReconnect: (id: string) => void;
  onDisconnect: (id: string) => void;
}) {
  if (accounts.length === 0) return null;
  return (
    <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
      <SectionTitle>Connected accounts ({accounts.length})</SectionTitle>
      <div className="space-y-2">
        {accounts.map((acc) => (
          <div
            key={acc.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold text-[var(--fg-ink)]">
                {acc.accountName}{' '}
                <span className="font-normal text-[var(--fg-muted)]">({acc.username})</span>
              </p>
              <p className="text-[10px] text-[var(--fg-muted)]">
                Status: {acc.backendStatus || acc.statusLabel}
                {acc.lastError ? ` • ${acc.lastError}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={busyId === acc.id}
                onClick={() => onValidate(acc.id)}
                className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2 text-[11px] font-semibold hover:bg-[var(--surface-hover)] disabled:opacity-50"
              >
                <ShieldCheck size={12} /> Validate
              </button>
              <button
                type="button"
                disabled={busyId === acc.id}
                onClick={() => onReconnect(acc.id)}
                className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2 text-[11px] font-semibold hover:bg-[var(--surface-hover)] disabled:opacity-50"
              >
                <RefreshCw size={12} /> Reconnect
              </button>
              <button
                type="button"
                disabled={busyId === acc.id}
                onClick={() => onDisconnect(acc.id)}
                aria-label={`Disconnect ${acc.accountName}`}
                className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2 text-[11px] font-semibold text-red-600 hover:bg-[var(--surface-hover)] disabled:opacity-50 dark:text-red-400"
              >
                <Trash2 size={12} /> Disconnect
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AllConnectedAccountsModal({
  platform,
  accounts,
  onClose,
  onAddAccount,
  onManage,
  onRefreshAccounts,
}: {
  platform: SocialPlatform | null;
  accounts: SocialAccount[];
  onClose: () => void;
  onAddAccount: (platform: SocialPlatform) => void;
  onManage: (platform: SocialPlatform) => void;
  onRefreshAccounts: () => Promise<void>;
}) {
  const entry = platform ? PLATFORM_CATALOG[platform] : null;
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalInfo, setModalInfo] = useState<string | null>(null);
  const cleanupPopupWatcherRef = useRef<(() => void) | null>(null);

  const { busyAccountId, clearBusy, handleValidate, handleReconnect, handleDisconnect } =
    useSocialAccountActions({
      platform,
      onRefreshAccounts,
      onError: setModalError,
      onInfo: setModalInfo,
      cleanupPopupWatcherRef,
    });

  const handleClose = () => {
    setModalError(null);
    setModalInfo(null);
    clearBusy();
    cleanupPopupWatcherRef.current?.();
    cleanupPopupWatcherRef.current = null;
    onClose();
  };

  useEffect(() => {
    return () => {
      cleanupPopupWatcherRef.current?.();
      cleanupPopupWatcherRef.current = null;
    };
  }, [platform]);

  useEffect(() => {
    if (!platform) return undefined;
    return subscribeSocialConnectResult((payload) => {
      if (payload.provider !== platform) return;
      cleanupPopupWatcherRef.current?.();
      cleanupPopupWatcherRef.current = null;
      clearBusy();
      if (payload.ok) {
        setModalError(null);
        setModalInfo(`${entry?.label ?? platform} account updated successfully.`);
      } else {
        setModalInfo(null);
        setModalError(payload.error || `Unable to update ${entry?.label ?? platform}.`);
      }
    });
  }, [platform, entry?.label, clearBusy]);

  return (
    <Modal
      open={Boolean(platform)}
      onClose={handleClose}
      title={entry ? `${entry.label} Connected Accounts` : 'Connected Accounts'}
      subtitle={
        accounts.length > 0
          ? `${accounts.length} connected account${accounts.length === 1 ? '' : 's'} in your workspace`
          : 'No connected accounts remaining for this platform.'
      }
      maxWidthClass="max-w-xl"
    >
      {platform && entry && (
        <div className="space-y-3">
          {modalError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-700 dark:text-red-300"
            >
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>{modalError}</span>
            </div>
          )}
          {modalInfo && (
            <div
              role="status"
              className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-2.5 text-xs text-[var(--fg-ink)]"
            >
              {modalInfo}
            </div>
          )}

          {accounts.length > 0 ? (
            <div className="max-h-80 overflow-y-auto pr-0.5">
              <ConnectedAccountsList
                accounts={accounts}
                busyId={busyAccountId}
                onValidate={handleValidate}
                onReconnect={handleReconnect}
                onDisconnect={handleDisconnect}
              />
            </div>
          ) : (
            <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 text-xs text-[var(--fg-muted)]">
              All {entry.label} accounts have been disconnected. Add an account below to connect
              again.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
            <button
              type="button"
              onClick={() => {
                handleClose();
                onManage(platform);
              }}
              className="inline-flex min-h-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3.5 text-xs font-semibold text-[var(--fg-muted)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg-ink)]"
            >
              Platform Details
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="min-h-9 rounded-xl border border-[var(--border-strong)] px-3.5 text-xs font-semibold transition hover:bg-[var(--surface-hover)]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onAddAccount(platform);
                }}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90"
              >
                <Plus size={13} />
                Add Account
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

const CARD_PRIMARY_ACTION_BUTTON_CLASS =
  'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 text-[11px] font-bold text-[var(--fg-ink)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#1B1B1B] dark:border-white/12 dark:bg-white/[0.05] dark:text-[var(--fg-ink)] dark:hover:border-[var(--accent)] dark:hover:bg-[var(--accent)] dark:hover:text-[#1B1B1B]';

function PlatformCatalogCard({
  platform,
  platformAccounts,
  availability,
  onConnect,
  onViewAll,
}: {
  platform: SocialPlatform;
  platformAccounts: SocialAccount[];
  availability: string;
  onConnect: (platform: SocialPlatform) => void;
  onViewAll: (platform: SocialPlatform) => void;
}) {
  const entry = PLATFORM_CATALOG[platform];
  const isConnected = platformAccounts.length > 0;
  const visibleAccounts = platformAccounts.slice(0, 2);
  const hasSeeAll = platformAccounts.length >= 2;

  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 transition hover:border-[var(--border-strong)] dark:border-white/10 dark:bg-[#222224] dark:hover:border-white/25">
      <div className="min-w-0">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <PlatformMark entry={entry} size={40} />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-[var(--fg-ink)]">{entry.label}</h3>
              <span
                className={`text-[10px] font-semibold uppercase tracking-wide ${isConnected ? 'text-[var(--accent)]' : 'text-[var(--fg-subtle)]'
                  }`}
              >
                {isConnected
                  ? `Connected • ${platformAccounts.length} ${platformAccounts.length === 1 ? 'account' : 'accounts'}`
                  : formatAvailabilityLabel(availability)}
              </span>
            </div>
          </div>
          {hasSeeAll && (
            <button
              type="button"
              onClick={() => onViewAll(platform)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-1 text-[10px] font-semibold text-[var(--fg-ink)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#1B1B1B] dark:border-white/12 dark:bg-white/[0.05] dark:hover:border-[var(--accent)] dark:hover:bg-[var(--accent)] dark:hover:text-[#1B1B1B]"
            >
              See all ({platformAccounts.length})
            </button>
          )}
        </div>

        <p className="mt-2.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--fg-muted)]">
          {entry.tagline}
        </p>

        <div className="mt-2.5">
          <CapabilityChips capabilities={entry.capabilities} />
        </div>

        {isConnected && (
          <div className="mt-3 divide-y divide-[var(--border-subtle)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] dark:divide-white/10 dark:border-white/10 dark:bg-black/20">
            {visibleAccounts.map((acc) => {
              const { displayHandle, showHandle, initials } = formatSocialAccountMeta(acc);
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => (hasSeeAll ? onViewAll(platform) : onConnect(platform))}
                  title={`Manage ${acc.accountName}`}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition hover:bg-[var(--surface-hover)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <SocialAvatar
                      src={acc.profileImageUrl}
                      alt={acc.accountName}
                      className="h-7 w-7 shrink-0 rounded-full object-cover"
                      fallback={
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[10px] font-bold text-[var(--fg-ink)]">
                          {initials}
                        </span>
                      }
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--fg-ink)]">
                        {acc.accountName}
                      </p>
                      {showHandle && (
                        <p className="truncate text-[10px] text-[var(--fg-muted)]">
                          {displayHandle}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Connected
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {isConnected ? (
        <div className="mt-3.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onConnect(platform)}
            className={`${CARD_PRIMARY_ACTION_BUTTON_CLASS} flex-1`}
          >
            <Plus size={13} />
            Add Account
          </button>
          <button
            type="button"
            onClick={() => onConnect(platform)}
            className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3.5 text-[11px] font-semibold text-[var(--fg-muted)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg-ink)] dark:border-white/12 dark:bg-white/[0.04]"
          >
            Manage
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onConnect(platform)}
          className={`${CARD_PRIMARY_ACTION_BUTTON_CLASS} mt-3.5 w-full`}
        >
          Connect {entry.label}
          <ArrowRight size={13} />
        </button>
      )}
    </article>
  );
}

function IntroductionModal({
  platform,
  providerInfo,
  providerAccounts,
  availabilityStatus,
  onClose,
  onRefreshAccounts,
}: {
  platform: SocialPlatform | null;
  providerInfo: ProviderInfoOut | null;
  providerAccounts: SocialAccount[];
  availabilityStatus: string;
  onClose: () => void;
  onRefreshAccounts: () => Promise<void>;
}) {
  const entry = platform ? PLATFORM_CATALOG[platform] : null;
  const addToast = useToastStore((s) => s.addToast);

  const [connecting, setConnecting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalInfo, setModalInfo] = useState<string | null>(null);
  const cleanupPopupWatcherRef = useRef<(() => void) | null>(null);
  const { busyAccountId, clearBusy, handleValidate, handleReconnect, handleDisconnect } =
    useSocialAccountActions({
      platform,
      onRefreshAccounts,
      onError: setModalError,
      onInfo: setModalInfo,
      cleanupPopupWatcherRef,
    });

  // Telegram challenge/connect state
  const [tgChatId, setTgChatId] = useState('');
  const [tgChallenge, setTgChallenge] = useState<TelegramChallengeOut | null>(null);
  const [tgCode, setTgCode] = useState('');

  // WhatsApp Cloud API state
  const [waPhoneId, setWaPhoneId] = useState('');
  const [waWabaId, setWaWabaId] = useState('');
  const [waAccessToken, setWaAccessToken] = useState('');

  // Pinterest boards state
  const [boards, setBoards] = useState<PinterestBoard[]>([]);
  const [newBoardName, setNewBoardName] = useState('');

  useEffect(() => {
    setModalError(null);
    setModalInfo(null);
    setTgChallenge(null);
    setTgCode('');
    setBoards([]);
    cleanupPopupWatcherRef.current?.();
    cleanupPopupWatcherRef.current = null;
  }, [platform]);

  useEffect(() => {
    if (!platform) return undefined;
    return subscribeSocialConnectResult((payload) => {
      if (payload.provider !== platform) return;
      cleanupPopupWatcherRef.current?.();
      cleanupPopupWatcherRef.current = null;
      setConnecting(false);
      clearBusy();
      if (payload.ok) {
        setModalError(null);
        setModalInfo(`${entry?.label ?? platform} connected successfully.`);
      } else {
        setModalInfo(null);
        setModalError(payload.error || `Unable to connect ${entry?.label ?? platform}.`);
      }
    });
  }, [platform, entry?.label, clearBusy]);

  useEffect(() => {
    if (platform === 'pinterest' && providerAccounts.length > 0 && providerInfo?.configured) {
      void pinterestConnectionService
        .getBoards(providerAccounts[0].id)
        .then(setBoards)
        .catch(() => undefined);
    }
  }, [platform, providerAccounts, providerInfo?.configured]);

  const handleOAuthStart = async () => {
    if (!platform || connecting) return;
    const svc = PLATFORM_CONNECTION_SERVICES[platform];
    setModalError(null);
    setModalInfo(null);
    setConnecting(true);
    cleanupPopupWatcherRef.current?.();

    await launchSocialOAuthPopup({
      provider: platform as BackendSocialPlatform,
      providerLabel: entry?.label ?? platform,
      windowName: `socialsphere-${platform}-connect`,
      fetchAuthorizationUrl: async () => {
        const res = await svc.beginAuthorization('/connections/callback', true);
        if (res.status === 'unavailable') {
          return { ok: false, reason: res.reason };
        }
        return { ok: true, authorizationUrl: res.authorizationUrl };
      },
      onPopupOpened: (stopWatcher) => {
        cleanupPopupWatcherRef.current = stopWatcher;
      },
      onError: (reason) => {
        setConnecting(false);
        setModalError(reason);
        addToast({
          title: `${entry?.label ?? platform} unavailable`,
          description: reason,
          variant: 'warning',
        });
      },
      onPopupClosedWithoutResult: () => {
        setConnecting(false);
        void onRefreshAccounts();
      },
    });
  };

  const handleTelegramChallenge = async (e: FormEvent) => {
    e.preventDefault();
    if (!tgChatId.trim() || connecting) return;
    setModalError(null);
    setConnecting(true);
    try {
      const res = await telegramConnectionService.requestChallenge(tgChatId);
      setTgChallenge(res);
      setTgCode(res.verification_code);
      setModalInfo(res.instructions);
    } catch (err) {
      setModalError(getApiErrorMessage(err, 'Unable to generate Telegram verification challenge.'));
    } finally {
      setConnecting(false);
    }
  };

  const handleTelegramVerify = async () => {
    if (!tgChatId.trim() || !tgCode.trim() || connecting) return;
    setModalError(null);
    setConnecting(true);
    try {
      await telegramConnectionService.connectWithChallenge(tgChatId, tgCode);
      await onRefreshAccounts();
      setTgChallenge(null);
      setTgCode('');
      setTgChatId('');
      addToast({ title: 'Telegram connected', variant: 'success' });
    } catch (err) {
      setModalError(getApiErrorMessage(err, 'Telegram verification failed.'));
    } finally {
      setConnecting(false);
    }
  };

  const handleWhatsAppConnect = async (e: FormEvent) => {
    e.preventDefault();
    if (!waPhoneId.trim() || !waAccessToken.trim() || connecting) return;
    setModalError(null);
    setConnecting(true);
    try {
      await whatsappConnectionService.connectCloudApi({
        phone_number_id: waPhoneId,
        waba_id: waWabaId,
        access_token: waAccessToken,
      });
      await onRefreshAccounts();
      setWaAccessToken('');
      addToast({ title: 'WhatsApp Cloud API connected', variant: 'success' });
    } catch (err) {
      setModalError(getApiErrorMessage(err, 'WhatsApp Cloud API verification failed.'));
    } finally {
      setConnecting(false);
    }
  };

  const handleCreatePinterestBoard = async () => {
    if (!newBoardName.trim() || providerAccounts.length === 0) return;
    try {
      const board = await pinterestConnectionService.createBoard(providerAccounts[0].id, {
        name: newBoardName.trim(),
      });
      setBoards((prev) => [board, ...prev]);
      setNewBoardName('');
      addToast({ title: 'Pinterest board created', variant: 'success' });
    } catch (err) {
      setModalError(getApiErrorMessage(err, 'Unable to create board.'));
    }
  };

  const isUnsupported = platform === 'snapchat';
  const isConfigured = Boolean(providerInfo?.configured);

  return (
    <Modal
      open={Boolean(entry)}
      onClose={onClose}
      title={entry ? `${entry.label} Integration` : 'Platform Integration'}
      subtitle="Platform overview, supported features, and important restrictions"
      maxWidthClass="max-w-2xl"
    >
      {entry && platform && (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <PlatformMark entry={entry} size={48} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight">{entry.label}</h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">
                  {providerAccounts.length > 0 ? (
                    <>
                      <CheckCircle2 size={11} className="text-[var(--accent)]" /> Connected
                    </>
                  ) : (
                    <>
                      <Clock size={11} /> {formatAvailabilityLabel(availabilityStatus)}
                    </>
                  )}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
                {entry.description}
              </p>
            </div>
          </div>

          <ConnectedAccountsList
            accounts={providerAccounts}
            busyId={busyAccountId}
            onValidate={handleValidate}
            onReconnect={handleReconnect}
            onDisconnect={handleDisconnect}
          />

          <div className="grid gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2">
            <section className="space-y-2">
              <SectionTitle>Used for</SectionTitle>
              <BulletList items={entry.usedFor} />
            </section>
            <section className="space-y-2">
              <SectionTitle>What SOCIAL SPHERE manages</SectionTitle>
              <BulletList items={entry.socialSphereManages} />
            </section>
            <section className="space-y-2">
              <SectionTitle>Available API capabilities</SectionTitle>
              <BulletList items={entry.apiCapabilities} />
            </section>
            <section className="space-y-2">
              <SectionTitle>Important restrictions</SectionTitle>
              <BulletList
                items={
                  providerInfo?.unsupported_notes.length
                    ? providerInfo.unsupported_notes
                    : entry.restrictions
                }
                tone="warning"
              />
            </section>
          </div>

          {/* Telegram Bot Verification Flow */}
          {platform === 'telegram' && isConfigured && (
            <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
              <SectionTitle>Telegram Channel, Group or Bot Chat Setup</SectionTitle>
              <p className="text-[11px] leading-relaxed text-[var(--fg-muted)]">
                For <strong>channels</strong> and <strong>groups</strong>, add the Socialsphere bot
                as an administrator with posting permissions first. For{' '}
                <strong>private bot chats</strong>, send <code className="font-mono">/start</code>{' '}
                to the bot first. Then enter the Chat ID or{' '}
                <code className="font-mono">@channelusername</code> and post the one-time code to
                verify ownership.
              </p>
              <form onSubmit={handleTelegramChallenge} className="flex flex-wrap gap-2">
                <label htmlFor="tg-chat-id" className="sr-only">
                  Telegram Chat ID or @channelusername
                </label>
                <input
                  id="tg-chat-id"
                  type="text"
                  value={tgChatId}
                  onChange={(e) => setTgChatId(e.target.value)}
                  placeholder="Chat ID (e.g. -100...) or @channelusername"
                  className="min-h-9 w-full min-w-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs sm:flex-1"
                />
                <button
                  type="submit"
                  disabled={connecting || !tgChatId.trim()}
                  className="min-h-9 w-full rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[#1B1B1B] disabled:opacity-50 sm:w-auto"
                >
                  {connecting ? 'Generating...' : 'Request Code'}
                </button>
              </form>
              {tgChallenge && (
                <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs">
                  <p className="text-[var(--fg-muted)]">{tgChallenge.instructions}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="tg-verify-code" className="sr-only">
                      Telegram verification code
                    </label>
                    <input
                      id="tg-verify-code"
                      type="text"
                      value={tgCode}
                      onChange={(e) => setTgCode(e.target.value)}
                      placeholder="Verification code"
                      className="min-h-8 w-full min-w-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 font-mono text-xs sm:flex-1"
                    />
                    <button
                      type="button"
                      disabled={connecting}
                      onClick={handleTelegramVerify}
                      className="min-h-8 w-full rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[#1B1B1B] sm:w-auto"
                    >
                      Verify &amp; Connect
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* WhatsApp Cloud API Connect Form */}
          {platform === 'whatsapp' && (
            <form
              onSubmit={handleWhatsAppConnect}
              className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3"
            >
              <SectionTitle>Connect WhatsApp Business Cloud API</SectionTitle>
              <p className="text-[11px] leading-relaxed text-[var(--fg-muted)]">
                Requires an authorized WhatsApp Business Account (WABA) and Phone Number ID with{' '}
                <code className="font-mono">whatsapp_business_messaging</code> and{' '}
                <code className="font-mono">whatsapp_business_management</code> permissions. You can
                connect via Cloud API credentials below or launch Meta OAuth / Embedded Signup when
                configured.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor="wa-phone-id" className="sr-only">
                    WhatsApp Phone Number ID
                  </label>
                  <input
                    id="wa-phone-id"
                    type="text"
                    value={waPhoneId}
                    onChange={(e) => setWaPhoneId(e.target.value)}
                    placeholder="Phone Number ID"
                    className="min-h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="wa-waba-id" className="sr-only">
                    WhatsApp Business Account ID
                  </label>
                  <input
                    id="wa-waba-id"
                    type="text"
                    value={waWabaId}
                    onChange={(e) => setWaWabaId(e.target.value)}
                    placeholder="WABA ID (optional)"
                    className="min-h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <label htmlFor="wa-access-token" className="sr-only">
                  WhatsApp Cloud Access Token
                </label>
                <input
                  id="wa-access-token"
                  type="password"
                  value={waAccessToken}
                  onChange={(e) => setWaAccessToken(e.target.value)}
                  placeholder="WhatsApp Cloud Access Token"
                  autoComplete="off"
                  className="min-h-9 w-full min-w-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs sm:flex-1"
                />
                <button
                  type="submit"
                  disabled={connecting || !waPhoneId.trim() || !waAccessToken.trim()}
                  className="min-h-9 w-full rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[#1B1B1B] disabled:opacity-50 sm:w-auto"
                >
                  {connecting ? 'Connecting...' : 'Connect Cloud API'}
                </button>
              </div>
            </form>
          )}

          {/* LinkedIn Product Scope Info */}
          {platform === 'linkedin' && (
            <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
              <SectionTitle>LinkedIn OAuth &amp; Page Access</SectionTitle>
              <p className="text-[11px] leading-relaxed text-[var(--fg-muted)]">
                Personal profiles use Sign In with LinkedIn using OpenID Connect (
                <code className="font-mono">openid</code>, <code className="font-mono">profile</code>
                , <code className="font-mono">w_member_social</code>). Organization Pages and
                Page analytics are enabled only when approved Community Management / Advertising
                scopes (<code className="font-mono">w_organization_social</code>,{' '}
                <code className="font-mono">r_organization_social</code>) are granted.
              </p>
            </div>
          )}

          {/* Pinterest Boards Management */}
          {platform === 'pinterest' && providerAccounts.length > 0 && (
            <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 text-xs">
              <SectionTitle>Pinterest Boards</SectionTitle>
              <div className="flex flex-wrap gap-1.5">
                {boards.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={async () => {
                      await pinterestConnectionService.selectDefaultBoard(providerAccounts[0].id, b.id);
                      addToast({ title: `Default board set: ${b.name}`, variant: 'success' });
                    }}
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--accent)]"
                  >
                    {b.name}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newBoardName}
                  onChange={(e) => setNewBoardName(e.target.value)}
                  placeholder="New board name"
                  className="min-h-8 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 text-xs"
                />
                <button
                  type="button"
                  onClick={handleCreatePinterestBoard}
                  className="min-h-8 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold hover:bg-[var(--surface-hover)]"
                >
                  Create Board
                </button>
              </div>
            </div>
          )}

          {modalError && (
            <div
              role="alert"
              className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] p-2.5 text-xs font-medium"
            >
              {modalError}
            </div>
          )}

          {modalInfo && (
            <div
              role="status"
              className="flex items-start justify-between gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-2.5 text-xs text-[var(--fg-ink)]"
            >
              <span>{modalInfo}</span>
              <button
                type="button"
                onClick={() => void onRefreshAccounts()}
                className="shrink-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-semibold"
              >
                Refresh Status
              </button>
            </div>
          )}

          <div className="flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[11px] font-semibold text-[var(--fg-muted)]">
              Connection status
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--fg-ink)]">
              <span
                className={`h-2 w-2 rounded-full ${providerAccounts.length > 0 ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
                  }`}
              />
              {providerAccounts.length > 0
                ? `${providerAccounts.length} connected account(s)`
                : `Not connected — ${formatAvailabilityLabel(availabilityStatus)}`}
            </span>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-[var(--border-subtle)] pt-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 rounded-xl border border-[var(--border-strong)] px-4 text-sm font-semibold transition hover:bg-[var(--surface-hover)]"
            >
              Close
            </button>
            {isUnsupported || !isConfigured ? (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="inline-flex min-h-10 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 text-sm font-semibold text-[var(--fg-ink)]"
              >
                <Lock size={14} />{' '}
                {isUnsupported
                  ? `${entry.label} — Not Supported`
                  : `Connect ${entry.label} — ${formatAvailabilityLabel(availabilityStatus)}`}
              </button>
            ) : (
              platform !== 'telegram' && (
                <button
                  type="button"
                  disabled={connecting}
                  onClick={handleOAuthStart}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[#1B1B1B] transition hover:opacity-90 disabled:opacity-60"
                >
                  {connecting ? 'Preparing...' : `Connect ${entry.label}`} <ExternalLink size={14} />
                </button>
              )
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function InstagramChooseStep({
  configured,
  connecting,
  authError,
  authInfo,
  onConnectProfessional,
  onChoosePersonal,
  onRefreshAccounts,
}: {
  configured: boolean;
  connecting: boolean;
  authError: string | null;
  authInfo: string | null;
  onConnectProfessional: () => void;
  onChoosePersonal: () => void;
  onRefreshAccounts: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
          <h3 className="text-base font-bold">Professional (Business &amp; Creator)</h3>
          <span className="mt-2 inline-flex w-fit items-center gap-1 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-ink)]">
            <RefreshCw size={11} /> Automatic &amp; Notification-based Posting
          </span>
          <ul className="mt-3 space-y-2 text-xs">
            {PROFESSIONAL_FEATURES.map((feature) => (
              <li key={feature.label} className="flex gap-2">
                <Check size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                <span className="text-[var(--fg-muted)]">
                  <strong className="font-semibold text-[var(--fg-ink)]">{feature.label}</strong>{' '}
                  — {feature.text}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-auto pt-4">
            <button
              type="button"
              disabled={!configured || connecting}
              onClick={onConnectProfessional}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[#1B1B1B] transition hover:opacity-90 disabled:opacity-60"
            >
              {connecting ? 'Connecting...' : 'Connect to Instagram'}
            </button>
            <div className="mt-3 flex gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-[11px] leading-relaxed text-[var(--fg-muted)]">
              <Info size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" />
              <span>
                Instagram will prompt you to easily convert to a professional account if needed.
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
          <h3 className="text-base font-bold">Personal</h3>
          <span className="mt-2 inline-flex w-fit items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">
            <Bell size={11} /> Notification-Based Posting Only
          </span>
          <ul className="mt-3 space-y-2 text-xs">
            <li className="flex gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" />
              <span className="text-[var(--fg-muted)]">
                <strong className="font-semibold text-[var(--fg-ink)]">Notifications</strong> — We
                notify you, then you finish in app
              </span>
            </li>
          </ul>
          <div className="mt-auto pt-4">
            <button
              type="button"
              onClick={onChoosePersonal}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] px-4 text-sm font-semibold transition hover:bg-[var(--surface-hover)]"
            >
              Setup a Personal Account
            </button>
          </div>
        </div>
      </div>

      {authError && (
        <div
          role="alert"
          className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] p-2.5 text-xs font-medium"
        >
          {authError}
        </div>
      )}

      {authInfo && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-2.5 text-xs"
        >
          <span>{authInfo}</span>
          <button
            type="button"
            onClick={onRefreshAccounts}
            className="shrink-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-semibold"
          >
            Refresh
          </button>
        </div>
      )}

      <a
        href={FACEBOOK_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-start gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs leading-relaxed text-[var(--fg-muted)] transition hover:text-[var(--fg-ink)]"
      >
        <FacebookMark size={16} />
        <span className="underline underline-offset-2">
          Connect Instagram through Facebook if your Instagram account is currently linked to
          Facebook.
        </span>
      </a>

      <details className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]">
        <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-xs font-semibold [&::-webkit-details-marker]:hidden">
          Help
          <ChevronDown size={14} />
        </summary>
        <p className="border-t border-[var(--border-subtle)] px-3 py-2 text-[11px] leading-relaxed text-[var(--fg-muted)]">
          Professional accounts can publish automatically. Personal accounts cannot publish via Meta
          API and require switching to a Business or Creator account.
        </p>
      </details>
    </div>
  );
}

function InstagramCheckStep({
  kind,
  configured,
  connecting,
  authError,
  authInfo,
  onStartOAuth,
  onRefreshAccounts,
}: {
  kind: InstagramAccountKind | null;
  configured: boolean;
  connecting: boolean;
  authError: string | null;
  authInfo: string | null;
  onStartOAuth: () => void;
  onRefreshAccounts: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
        <ol className="space-y-4 text-xs leading-relaxed">
          <li className="flex gap-3">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[11px] font-bold text-[var(--fg-ink)]">
              1
            </span>
            <div className="min-w-0">
              <p>Open Instagram and check which account you&apos;re signed in to.</p>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold transition hover:bg-[var(--surface-hover)]"
              >
                <ExternalLink size={14} /> Open Instagram Again
              </a>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[11px] font-bold text-[var(--fg-ink)]">
              2
            </span>
            <p>
              If it&apos;s not the one you want to connect, <strong>switch accounts</strong>.
            </p>
          </li>
          <li className="flex gap-3">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[11px] font-bold text-[var(--fg-ink)]">
              3
            </span>
            <p>Come back and &apos;Connect to Instagram&apos; below.</p>
          </li>
        </ol>
      </div>

      {authError && (
        <div
          role="alert"
          className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] p-2.5 text-xs font-medium"
        >
          {authError}
        </div>
      )}

      {authInfo && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-2.5 text-xs"
        >
          <span>{authInfo}</span>
          <button
            type="button"
            onClick={onRefreshAccounts}
            className="shrink-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-semibold"
          >
            Refresh
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] leading-relaxed text-[var(--fg-muted)]">
          {kind === 'personal'
            ? 'Personal accounts must be upgraded to Business or Creator for Meta API publishing.'
            : 'Professional account · Connects via Meta Instagram API with Unified Login.'}
        </p>
        <button
          type="button"
          disabled={!configured || connecting}
          onClick={onStartOAuth}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[#1B1B1B] transition hover:opacity-90 disabled:opacity-50"
        >
          {connecting ? 'Connecting...' : 'Connect to Instagram'} <ExternalLink size={14} />
        </button>
      </div>
    </div>
  );
}

function InstagramConnectModal({
  open,
  step,
  kind,
  configured,
  accounts,
  onClose,
  onBack,
  onChoose,
  onRefreshAccounts,
}: {
  open: boolean;
  step: InstagramConnectStep;
  kind: InstagramAccountKind | null;
  configured: boolean;
  accounts: SocialAccount[];
  onClose: () => void;
  onBack: () => void;
  onChoose: (kind: InstagramAccountKind) => void;
  onRefreshAccounts: () => Promise<void>;
}) {
  const isCheck = step === 'check';
  const addToast = useToastStore((s) => s.addToast);
  const [connecting, setConnecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);
  const cleanupPopupWatcherRef = useRef<(() => void) | null>(null);
  const { busyAccountId, clearBusy, handleValidate, handleReconnect, handleDisconnect } =
    useSocialAccountActions({
      platform: 'instagram',
      onRefreshAccounts,
      onError: setAuthError,
      onInfo: setAuthInfo,
      cleanupPopupWatcherRef,
    });

  useEffect(() => {
    if (!open) {
      cleanupPopupWatcherRef.current?.();
      cleanupPopupWatcherRef.current = null;
      setConnecting(false);
      setAuthError(null);
      setAuthInfo(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    return subscribeSocialConnectResult((payload) => {
      if (payload.provider !== 'instagram') return;
      cleanupPopupWatcherRef.current?.();
      cleanupPopupWatcherRef.current = null;
      setConnecting(false);
      clearBusy();
      if (payload.ok) {
        setAuthError(null);
        setAuthInfo('Instagram connected successfully.');
      } else {
        setAuthInfo(null);
        setAuthError(payload.error || 'Instagram connection was cancelled or failed.');
      }
    });
  }, [open, clearBusy]);

  const handleStartOAuth = async () => {
    if (connecting) return;
    setAuthError(null);
    setAuthInfo(null);
    setConnecting(true);
    cleanupPopupWatcherRef.current?.();

    await launchSocialOAuthPopup({
      provider: 'instagram',
      providerLabel: 'Instagram',
      windowName: 'socialsphere-instagram-connect',
      fetchAuthorizationUrl: async () => {
        const res = await PLATFORM_CONNECTION_SERVICES.instagram.beginAuthorization(
          '/connections/callback',
          true,
        );
        if (res.status === 'unavailable') {
          return { ok: false, reason: res.reason };
        }
        return { ok: true, authorizationUrl: res.authorizationUrl };
      },
      onPopupOpened: (stopWatcher) => {
        cleanupPopupWatcherRef.current = stopWatcher;
      },
      onError: (reason) => {
        setConnecting(false);
        setAuthError(reason);
        addToast({ title: 'Instagram unavailable', description: reason, variant: 'warning' });
      },
      onPopupClosedWithoutResult: () => {
        setConnecting(false);
        void onRefreshAccounts();
      },
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      onBack={isCheck ? onBack : undefined}
      title={
        isCheck
          ? 'First, Check Your Instagram Account'
          : 'How would you like to connect your Instagram Account?'
      }
      subtitle={
        isCheck
          ? "Make sure you're signed in to the Instagram account you want to connect"
          : 'Features depend on the type of Instagram account you have and the connection you choose.'
      }
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-3">
        <ConnectedAccountsList
          accounts={accounts}
          busyId={busyAccountId}
          onValidate={handleValidate}
          onReconnect={handleReconnect}
          onDisconnect={handleDisconnect}
        />
        {isCheck ? (
          <InstagramCheckStep
            kind={kind}
            configured={configured}
            connecting={connecting}
            authError={authError}
            authInfo={authInfo}
            onStartOAuth={handleStartOAuth}
            onRefreshAccounts={() => void onRefreshAccounts()}
          />
        ) : (
          <InstagramChooseStep
            configured={configured}
            connecting={connecting}
            authError={authError}
            authInfo={authInfo}
            onConnectProfessional={() => {
              void handleStartOAuth();
            }}
            onChoosePersonal={() => onChoose('personal')}
            onRefreshAccounts={() => void onRefreshAccounts()}
          />
        )}
      </div>
    </Modal>
  );
}

export function ConnectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [introPlatform, setIntroPlatform] = useState<SocialPlatform | null>(null);
  const [viewAllPlatform, setViewAllPlatform] = useState<SocialPlatform | null>(null);
  const [instagramOpen, setInstagramOpen] = useState(false);
  const [instagramStep, setInstagramStep] = useState<InstagramConnectStep>('choose');
  const [instagramKind, setInstagramKind] = useState<InstagramAccountKind | null>(null);

  // Selection token callback modal state
  const [selectionProvider, setSelectionProvider] = useState<BackendSocialPlatform | null>(null);
  const [selectionToken, setSelectionToken] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<AvailableAccountCandidate[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submittingSelection, setSubmittingSelection] = useState(false);

  const session = useAuthStore((s) => s.session);
  const requireVerifiedForAction = useAuthStore((s) => s.requireVerifiedForAction);
  const { accounts, providers, statusSummary, syncAll, loadAccounts } = useAccountStore();
  const addToast = useToastStore((s) => s.addToast);

  useEffect(() => {
    void syncAll();
  }, [syncAll, session?.isVerified]);

  const handleRefreshAccounts = useCallback(async () => {
    await syncAll();
  }, [syncAll]);

  const openCandidateSelection = useCallback(
    (providerParam: BackendSocialPlatform, tokenParam: string) => {
      const svc = PLATFORM_CONNECTION_SERVICES[providerParam];
      if (!svc) return;
      void svc
        .getAvailableAccounts(tokenParam)
        .then((list) => {
          setSelectionProvider(providerParam);
          setSelectionToken(tokenParam);
          setCandidates(list);
          setSelectedIds(list.length > 0 ? [list[0].platform_account_id] : []);
        })
        .catch((err) => {
          addToast({
            title: 'Account selection expired',
            description: getApiErrorMessage(err),
            variant: 'error',
          });
          setSearchParams({}, { replace: true });
        });
    },
    [addToast, setSearchParams],
  );

  // Handle popup callback completions via BroadcastChannel / localStorage
  useEffect(() => {
    return subscribeSocialConnectResult((payload) => {
      const providerKey = payload.provider as BackendSocialPlatform;
      const label = PLATFORM_CATALOG[providerKey]?.label ?? payload.provider;

      if (!payload.ok) {
        if (payload.error) {
          addToast({
            title: `${label} connection failed`,
            description: payload.error,
            variant: 'error',
          });
        }
        return;
      }

      if (payload.selectionRequired && payload.selectionToken) {
        setInstagramOpen(false);
        setIntroPlatform(null);
        openCandidateSelection(providerKey, payload.selectionToken);
        return;
      }

      void syncAll().then(() => {
        setInstagramOpen(false);
        setIntroPlatform(null);
        addToast({
          title: `${label} connected`,
          variant: 'success',
        });
      });
    });
  }, [openCandidateSelection, syncAll, addToast]);

  // Handle OAuth callback redirects (?provider=...&selection_required=...&selection_token=...)
  useEffect(() => {
    const providerParam = searchParams.get('provider') as BackendSocialPlatform | null;
    const tokenParam = searchParams.get('selection_token');
    const selectionRequired = searchParams.get('selection_required') === 'true';
    const errorParam = searchParams.get('error');

    if (errorParam) {
      addToast({ title: 'Connection failed', description: errorParam, variant: 'error' });
      setSearchParams({}, { replace: true });
      return;
    }

    if (providerParam && selectionRequired && tokenParam) {
      openCandidateSelection(providerParam, tokenParam);
    } else if (providerParam) {
      void syncAll();
      addToast({
        title: `${PLATFORM_CATALOG[providerParam]?.label ?? providerParam} updated`,
        variant: 'success',
      });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, openCandidateSelection, syncAll, addToast]);

  const handleConfirmSelection = async () => {
    if (!selectionProvider || !selectionToken || selectedIds.length === 0 || submittingSelection) {
      return;
    }
    setSubmittingSelection(true);
    try {
      await PLATFORM_CONNECTION_SERVICES[selectionProvider].selectAccounts(
        selectionToken,
        selectedIds,
      );
      await loadAccounts();
      addToast({
        title: 'Accounts connected',
        description: `Connected ${selectedIds.length} ${PLATFORM_CATALOG[selectionProvider].label} account(s).`,
        variant: 'success',
      });
      setSelectionProvider(null);
      setSelectionToken(null);
      setCandidates([]);
      setSearchParams({}, { replace: true });
    } catch (err) {
      addToast({
        title: 'Selection failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setSubmittingSelection(false);
    }
  };

  const closeInstagram = () => {
    setInstagramOpen(false);
    setInstagramStep('choose');
    setInstagramKind(null);
  };

  const handleConnect = (platform: SocialPlatform) => {
    if (!requireVerifiedForAction()) {
      return;
    }
    if (platform === 'instagram') {
      setInstagramKind(null);
      setInstagramStep('choose');
      setInstagramOpen(true);
      return;
    }
    setIntroPlatform(platform);
  };

  const getProviderInfo = (platform: SocialPlatform): ProviderInfoOut | null =>
    providers.find((p) => p.platform === platform) ?? null;

  const getAvailability = (platform: SocialPlatform): string => {
    if (platform === 'snapchat') return 'unsupported';
    return (
      getProviderInfo(platform)?.availability_status ||
      statusSummary[platform]?.status ||
      'setup_pending'
    );
  };

  const connectedTotal = accounts.filter((a) => a.connected).length;
  const connectedPlatforms = PLATFORM_ORDER.filter((platform) =>
    accounts.some((a) => a.platform === platform && a.connected),
  );
  const availablePlatforms = PLATFORM_ORDER.filter(
    (platform) => !accounts.some((a) => a.platform === platform && a.connected),
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight">Connects — Social Accounts</h1>
        </div>
        {connectedTotal > 0 ? (
          <Link
            to="/app/connects/accounts"
            className="group inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--fg-ink)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#1B1B1B] dark:border-white/12 dark:bg-white/[0.05] dark:hover:border-[var(--accent)] dark:hover:bg-[var(--accent)] dark:hover:text-[#1B1B1B]"
          >
            <CheckCircle2
              size={12}
              className="text-[var(--accent)] transition group-hover:text-[#1B1B1B]"
            />
            <span>
              All Connected Accounts ({connectedTotal})
            </span>
            <ArrowRight size={12} />
          </Link>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg-ink)]">
            <CheckCircle2 size={12} className="text-[var(--accent)]" />
            0 connected accounts
          </span>
        )}
      </div>

      {/* Connected platforms — standalone containers */}
      {connectedPlatforms.length > 0 && (
        <section aria-label="Connected social platforms" className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Connected Platforms ({connectedPlatforms.length})
            </h2>
          </div>
          <div
            className={
              connectedPlatforms.length <= 2
                ? 'grid items-start gap-4 sm:grid-cols-2'
                : 'grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3'
            }
          >
            {connectedPlatforms.map((platform) => (
              <PlatformCatalogCard
                key={platform}
                platform={platform}
                platformAccounts={accounts.filter(
                  (a) => a.platform === platform && a.connected,
                )}
                availability={getAvailability(platform)}
                onConnect={handleConnect}
                onViewAll={setViewAllPlatform}
              />
            ))}
          </div>
        </section>
      )}

      {/* Available platforms — uniform standalone containers */}
      <section aria-label="Supported social platforms" className="space-y-2.5">
        {connectedPlatforms.length > 0 && (
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            Available Platforms ({availablePlatforms.length})
          </h2>
        )}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {availablePlatforms.map((platform) => (
            <PlatformCatalogCard
              key={platform}
              platform={platform}
              platformAccounts={[]}
              availability={getAvailability(platform)}
              onConnect={handleConnect}
              onViewAll={setViewAllPlatform}
            />
          ))}
        </div>
      </section>

      <IntroductionModal
        platform={introPlatform}
        providerInfo={introPlatform ? getProviderInfo(introPlatform) : null}
        providerAccounts={
          introPlatform ? accounts.filter((a) => a.platform === introPlatform) : []
        }
        availabilityStatus={introPlatform ? getAvailability(introPlatform) : 'unavailable'}
        onClose={() => setIntroPlatform(null)}
        onRefreshAccounts={handleRefreshAccounts}
      />

      <AllConnectedAccountsModal
        platform={viewAllPlatform}
        accounts={
          viewAllPlatform
            ? accounts.filter((a) => a.platform === viewAllPlatform && a.connected)
            : []
        }
        onClose={() => setViewAllPlatform(null)}
        onAddAccount={(platform) => handleConnect(platform)}
        onManage={(platform) => handleConnect(platform)}
        onRefreshAccounts={handleRefreshAccounts}
      />

      <InstagramConnectModal
        open={instagramOpen}
        step={instagramStep}
        kind={instagramKind}
        configured={Boolean(getProviderInfo('instagram')?.configured)}
        accounts={accounts.filter((a) => a.platform === 'instagram')}
        onClose={closeInstagram}
        onBack={() => setInstagramStep('choose')}
        onChoose={(kind) => {
          setInstagramKind(kind);
          setInstagramStep('check');
        }}
        onRefreshAccounts={handleRefreshAccounts}
      />

      <Modal
        open={Boolean(selectionProvider && candidates.length > 0)}
        onClose={() => {
          setSelectionProvider(null);
          setSelectionToken(null);
          setCandidates([]);
          setSearchParams({}, { replace: true });
        }}
        title={`Select ${selectionProvider ? PLATFORM_CATALOG[selectionProvider].label : ''} Account`}
        subtitle="Choose which authorized channels or pages to connect to your workspace."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-3">
          <div className="max-h-72 space-y-2 overflow-y-auto">
            {candidates.map((cand) => {
              const checked = selectedIds.includes(cand.platform_account_id);
              return (
                <label
                  key={cand.platform_account_id}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-xs transition ${checked
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-muted)]'
                    }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{cand.display_name}</p>
                    <p className="truncate text-[11px] text-[var(--fg-muted)]">
                      {cand.username} • {cand.account_type}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedIds((prev) =>
                        prev.includes(cand.platform_account_id)
                          ? prev.filter((x) => x !== cand.platform_account_id)
                          : [...prev, cand.platform_account_id],
                      )
                    }
                  />
                </label>
              );
            })}
          </div>
          <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
            <button
              type="button"
              disabled={selectedIds.length === 0 || submittingSelection}
              onClick={handleConfirmSelection}
              className="min-h-10 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] disabled:opacity-50"
            >
              {submittingSelection ? 'Connecting...' : 'Connect Selected'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
