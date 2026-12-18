import { create } from 'zustand';
import { registerApiAuthHandlers } from '../services/apiClient';
import { authService, mapSessionResultToAuthSession } from '../services/authService';
import type { AuthSession } from '../types';
import type { UserPublic } from '../types/api';

const AUTH_SYNC_CHANNEL = 'socialsphere-auth';
const AUTH_SYNC_STORAGE_KEY = 'socialsphere:email-verified-sync';

export function broadcastEmailVerified(user: UserPublic): void {
  const at = Date.now();
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(AUTH_SYNC_CHANNEL);
      ch.postMessage({ type: 'EMAIL_VERIFIED', user, at });
      ch.close();
    }
  } catch {
    // Ignore channel restrictions
  }
  try {
    window.localStorage.setItem(AUTH_SYNC_STORAGE_KEY, JSON.stringify({ email: user.email, at }));
  } catch {
    // Ignore storage restrictions
  }
}

export function broadcastLoggedOut(): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(AUTH_SYNC_CHANNEL);
      ch.postMessage({ type: 'USER_LOGGED_OUT', at: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore channel restrictions
  }
}

export function subscribeEmailVerifiedSync(
  onVerified: (user?: UserPublic) => void,
  onLoggedOut?: () => void,
): () => void {
  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(AUTH_SYNC_CHANNEL);
      channel.onmessage = (event: MessageEvent<{ type?: string; user?: UserPublic }>) => {
        if (event.data?.type === 'EMAIL_VERIFIED') {
          onVerified(event.data.user);
        } else if (event.data?.type === 'USER_LOGGED_OUT') {
          onLoggedOut?.();
        }
      };
    }
  } catch {
    channel = null;
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key === AUTH_SYNC_STORAGE_KEY && event.newValue) {
      onVerified();
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener('storage', onStorage);
    try {
      channel?.close();
    } catch {
      // Ignore close errors
    }
  };
}

interface AuthState {
  session: AuthSession | null;
  user: UserPublic | null;
  isInitializing: boolean;
  hasInitialized: boolean;
  verificationModalOpen: boolean;
  verificationDismissedThisSession: boolean;
  verificationEmailSent: boolean;
  verificationExpiryHint: string | null;
  initSession: () => Promise<AuthSession | null>;
  login: (
    email: string,
    password: string,
  ) => Promise<
    | { ok: true; requires2fa?: false; session: AuthSession }
    | {
        ok: true;
        requires2fa: true;
        challengeId: string;
        maskedEmail: string;
        expiresIn: number;
        resendAfter: number;
      }
    | { ok: false; error: string; code?: string }
  >;
  verify2faLogin: (
    challengeId: string,
    otp: string,
  ) => Promise<{ ok: true; session: AuthSession } | { ok: false; error: string; code?: string }>;
  register: (
    fullName: string,
    email: string,
    password: string,
    timezone?: string,
    language?: string,
  ) => Promise<{ ok: true; session: AuthSession } | { ok: false; error: string; code?: string }>;
  exchangeGoogleCode: (
    loginCode: string,
  ) => Promise<{ ok: true; session: AuthSession } | { ok: false; error: string; code?: string }>;
  logout: (allSessions?: boolean) => Promise<void>;
  refreshSession: () => Promise<AuthSession | null>;
  applyVerifiedUser: (user: UserPublic) => void;
  setUser: (user: UserPublic) => void;
  openVerificationModal: () => void;
  closeVerificationModal: () => void;
  setVerificationEmailSent: (sent: boolean, expiryHint?: string | null) => void;
  requireVerifiedForAction: () => boolean;
}

let initInFlight: Promise<AuthSession | null> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  isInitializing: true,
  hasInitialized: false,
  verificationModalOpen: false,
  verificationDismissedThisSession: false,
  verificationEmailSent: false,
  verificationExpiryHint: null,

  initSession: async () => {
    if (initInFlight) return initInFlight;
    initInFlight = (async () => {
      set({ isInitializing: true });
      try {
        const { session, raw } = await authService.probeSession();
        const shouldOpenPopup =
          Boolean(session && !session.isVerified && !get().verificationDismissedThisSession);
        set({
          session,
          user: raw?.user ?? null,
          isInitializing: false,
          hasInitialized: true,
          verificationModalOpen: shouldOpenPopup,
        });
        return session;
      } finally {
        initInFlight = null;
      }
    })();
    return initInFlight;
  },

  login: async (email, password) => {
    const res = await authService.loginWithEmail(email, password);
    if (!res.ok) return res;
    if (res.requires2fa) {
      return {
        ok: true,
        requires2fa: true,
        challengeId: res.challengeId,
        maskedEmail: res.maskedEmail,
        expiresIn: res.expiresIn,
        resendAfter: res.resendAfter,
      };
    }
    set({
      session: res.session,
      user: res.raw.user,
      isInitializing: false,
      hasInitialized: true,
      verificationDismissedThisSession: false,
      verificationModalOpen: !res.session.isVerified,
      verificationEmailSent: false,
      verificationExpiryHint: null,
    });
    return { ok: true, requires2fa: false, session: res.session };
  },

  verify2faLogin: async (challengeId, otp) => {
    const res = await authService.verify2faLogin(challengeId, otp);
    if (!res.ok) return res;
    if (res.requires2fa) {
      return { ok: false, error: 'Additional verification required.' };
    }
    set({
      session: res.session,
      user: res.raw.user,
      isInitializing: false,
      hasInitialized: true,
      verificationDismissedThisSession: false,
      verificationModalOpen: !res.session.isVerified,
      verificationEmailSent: false,
      verificationExpiryHint: null,
    });
    return { ok: true, session: res.session };
  },

  register: async (fullName, email, password, timezone = 'Asia/Kolkata', language = 'en') => {
    const res = await authService.registerWithEmail(
      fullName,
      email,
      password,
      timezone,
      language,
    );
    if (!res.ok) return res;
    if (res.requires2fa) {
      return { ok: false, error: 'Additional verification required.' };
    }
    set({
      session: res.session,
      user: res.raw.user,
      isInitializing: false,
      hasInitialized: true,
      verificationDismissedThisSession: false,
      verificationModalOpen: !res.session.isVerified,
      verificationEmailSent: false,
      verificationExpiryHint: null,
    });
    return { ok: true, session: res.session };
  },

  exchangeGoogleCode: async (loginCode) => {
    const res = await authService.exchangeGoogleLoginCode(loginCode);
    if (!res.ok) return res;
    if (res.requires2fa) {
      return { ok: false, error: 'Two-Step Verification required.' };
    }
    set({
      session: res.session,
      user: res.raw.user,
      isInitializing: false,
      hasInitialized: true,
      verificationDismissedThisSession: false,
      verificationModalOpen: !res.session.isVerified,
    });
    return { ok: true, session: res.session };
  },

  logout: async (allSessions = false) => {
    await authService.logout(allSessions);
    broadcastLoggedOut();
    set({
      session: null,
      user: null,
      isInitializing: false,
      hasInitialized: true,
      verificationModalOpen: false,
      verificationDismissedThisSession: false,
      verificationEmailSent: false,
      verificationExpiryHint: null,
    });
  },

  refreshSession: async () => {
    const { session, raw } = await authService.probeSession();
    set({
      session,
      user: raw?.user ?? null,
      isInitializing: false,
      hasInitialized: true,
      verificationModalOpen:
        session && !session.isVerified && !get().verificationDismissedThisSession
          ? true
          : session?.isVerified
            ? false
            : get().verificationModalOpen,
      verificationEmailSent: session?.isVerified ? false : get().verificationEmailSent,
      verificationExpiryHint: session?.isVerified ? null : get().verificationExpiryHint,
    });
    return session;
  },

  applyVerifiedUser: (user) => {
    const current = get().session;
    set({
      user,
      session: current
        ? {
            ...current,
            fullName: user.name,
            email: user.email,
            avatarUrl: user.avatar_url ?? null,
            timezone: user.timezone || current.timezone,
            language: user.language || current.language,
            isVerified: Boolean(user.is_verified),
            verificationRequired: !user.is_verified,
            showVerificationPopup: !user.is_verified,
            requiresEmailCompletion: false,
          }
        : null,
      verificationModalOpen: !user.is_verified,
      verificationDismissedThisSession: user.is_verified ? false : get().verificationDismissedThisSession,
      verificationEmailSent: user.is_verified ? false : get().verificationEmailSent,
      verificationExpiryHint: user.is_verified ? null : get().verificationExpiryHint,
    });
  },

  setUser: (user) => {
    const current = get().session;
    set({
      user,
      session: current
        ? {
            ...current,
            fullName: user.name,
            email: user.email,
            avatarUrl: user.avatar_url ?? null,
            timezone: user.timezone || current.timezone,
            language: user.language || current.language,
            isVerified: Boolean(user.is_verified),
            verificationRequired: !user.is_verified,
            showVerificationPopup: !user.is_verified,
            requiresEmailCompletion: false,
          }
        : null,
    });
  },

  openVerificationModal: () => set({ verificationModalOpen: true }),

  closeVerificationModal: () =>
    set({
      verificationModalOpen: false,
      verificationDismissedThisSession: true,
    }),

  setVerificationEmailSent: (sent, expiryHint = null) =>
    set({
      verificationEmailSent: sent,
      verificationExpiryHint: expiryHint,
    }),

  requireVerifiedForAction: () => {
    const sess = get().session;
    if (!sess) return false;
    if (!sess.isVerified) {
      set({ verificationModalOpen: true });
      return false;
    }
    return true;
  },
}));

registerApiAuthHandlers({
  onVerificationRequired: () => {
    const state = useAuthStore.getState();
    if (state.session) {
      useAuthStore.setState({
        session: {
          ...state.session,
          isVerified: false,
          verificationRequired: true,
          showVerificationPopup: true,
        },
        verificationModalOpen: true,
      });
    }
  },
  onUnauthorized: () => {
    useAuthStore.setState({
      session: null,
      user: null,
      verificationModalOpen: false,
    });
  },
  onSessionUpdated: (raw) => {
    const mapped = mapSessionResultToAuthSession(raw);
    if (mapped) {
      useAuthStore.setState((prev) => ({
        session: mapped,
        user: raw.user,
        verificationModalOpen: mapped.isVerified
          ? false
          : !prev.verificationDismissedThisSession,
      }));
    }
  },
});
