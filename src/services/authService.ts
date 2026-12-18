import type { AuthSession } from '../types';
import type {
  AuthSessionResult,
  GoogleAuthStartResult,
  OtpChallengeOut,
  SendVerificationResult,
  SessionInfo,
  TwoFactorStatusOut,
  UserPublic,
  VerifyEmailResult,
  VerifyPasswordResetOtpResult,
} from '../types/api';
import {
  apiClient,
  ApiError,
  clearApiTokens,
  getApiErrorMessage,
  getBackendOrigin,
  readCsrfCookie,
  setApiTokens,
} from './apiClient';
import { STORAGE_KEYS, storageService } from './storageService';
import { openTopOAuthPopup } from '../utils/oauthPopup';

export function mapSessionResultToAuthSession(result: AuthSessionResult): AuthSession | null {
  if (!result.is_authenticated || !result.user) {
    return null;
  }
  const u = result.user;
  return {
    userId: u.id,
    email: u.email,
    fullName: u.name,
    loggedInAt: u.last_login_at || u.created_at || new Date().toISOString(),
    role: u.role,
    isVerified: Boolean(result.is_verified && u.is_verified),
    verificationRequired: Boolean(result.verification_required),
    showVerificationPopup: Boolean(result.show_verification_popup),
    requiresEmailCompletion: Boolean(result.requires_email_completion),
    avatarUrl: u.avatar_url ?? null,
    timezone: u.timezone || 'Asia/Kolkata',
    language: u.language || 'en',
    twoFactorEnabled: Boolean(u.two_factor_enabled),
  };
}

export function getWebmailTarget(email?: string | null): {
  label: string;
  url: string;
} {
  const domain = (email || '').trim().toLowerCase().split('@')[1] || '';
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    return {
      label: 'Open Gmail',
      url: 'https://mail.google.com/mail/u/0/#inbox',
    };
  }
  if (
    domain === 'outlook.com' ||
    domain === 'hotmail.com' ||
    domain === 'live.com' ||
    domain === 'msn.com'
  ) {
    return {
      label: 'Open Outlook',
      url: 'https://outlook.live.com/mail/0/inbox',
    };
  }
  if (domain === 'yahoo.com' || domain === 'ymail.com') {
    return {
      label: 'Open Yahoo Mail',
      url: 'https://mail.yahoo.com/',
    };
  }
  if (domain === 'icloud.com' || domain === 'me.com' || domain === 'mac.com') {
    return {
      label: 'Open iCloud Mail',
      url: 'https://www.icloud.com/mail',
    };
  }
  if (domain === 'proton.me' || domain === 'protonmail.com') {
    return {
      label: 'Open Proton Mail',
      url: 'https://mail.proton.me/',
    };
  }
  return {
    label: 'Open Mail',
    url: 'https://mail.google.com/',
  };
}

export interface EmailCheckResult {
  email: string;
  available: boolean;
  registered: boolean;
  message: string | null;
}

const GOOGLE_AUTH_SYNC_CHANNEL = 'socialsphere-auth';
const GOOGLE_AUTH_STORAGE_KEY = 'socialsphere:google-oauth-sync';

export type GooglePopupBroadcastPayload =
  | { ok: true }
  | {
      ok: false;
      requires2fa: true;
      challengeId: string;
      maskedEmail: string;
      expiresIn: number;
      resendAfter?: number;
    }
  | { ok: true; reauthToken: string }
  | { ok: false; error: string };

export function broadcastGoogleAuthResult(payload: GooglePopupBroadcastPayload): void {
  const record = { ...payload, at: Date.now() };
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(GOOGLE_AUTH_SYNC_CHANNEL);
      ch.postMessage({ type: 'GOOGLE_AUTH_RESULT', ...record });
      ch.close();
    }
  } catch {
    // Ignore channel errors
  }
  try {
    window.localStorage.setItem(GOOGLE_AUTH_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage restrictions
  }
}

export function launchGoogleOAuthPopup(handlers: {
  onSuccess: () => void | Promise<void>;
  onRequires2fa?: (challenge: {
    challengeId: string;
    maskedEmail: string;
    expiresIn: number;
    resendAfter: number;
  }) => void;
  onError: (message: string) => void;
  onCancel: () => void;
}): () => void {
  const url = authService.getGoogleLoginRedirectUrl();
  const popup = openTopOAuthPopup(url, 'socialsphere-google-oauth');

  if (!popup) {
    window.location.assign(url);
    return () => {};
  }

  let settled = false;
  let channel: BroadcastChannel | null = null;
  let pollTimer: number | undefined;
  let closeDelayTimer: number | undefined;

  const cleanup = () => {
    window.removeEventListener('storage', onStorage);
    if (pollTimer) window.clearInterval(pollTimer);
    if (closeDelayTimer) window.clearTimeout(closeDelayTimer);
    try {
      channel?.close();
    } catch {
      // Ignore close errors
    }
  };

  const settleResult = (payload: {
    ok?: boolean;
    requires2fa?: boolean;
    challengeId?: string;
    maskedEmail?: string;
    expiresIn?: number;
    resendAfter?: number;
    error?: string;
  }) => {
    if (settled) return;
    settled = true;
    cleanup();
    try {
      if (!popup.closed) popup.close();
    } catch {
      // Ignore
    }
    if (payload.requires2fa && payload.challengeId) {
      handlers.onRequires2fa?.({
        challengeId: payload.challengeId,
        maskedEmail: payload.maskedEmail || '',
        expiresIn: payload.expiresIn || 300,
        resendAfter: payload.resendAfter || 60,
      });
      return;
    }
    if (payload.ok) {
      void handlers.onSuccess();
    } else {
      handlers.onError(payload.error || 'Google authentication was cancelled or failed.');
    }
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(GOOGLE_AUTH_SYNC_CHANNEL);
      channel.onmessage = (
        event: MessageEvent<{
          type?: string;
          ok?: boolean;
          requires2fa?: boolean;
          challengeId?: string;
          maskedEmail?: string;
          expiresIn?: number;
          resendAfter?: number;
          error?: string;
        }>,
      ) => {
        if (event.data?.type === 'GOOGLE_AUTH_RESULT') {
          settleResult(event.data);
        }
      };
    }
  } catch {
    channel = null;
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== GOOGLE_AUTH_STORAGE_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue) as {
        ok?: boolean;
        requires2fa?: boolean;
        challengeId?: string;
        maskedEmail?: string;
        expiresIn?: number;
        resendAfter?: number;
        error?: string;
      };
      settleResult(parsed);
    } catch {
      // Ignore malformed JSON
    }
  };
  window.addEventListener('storage', onStorage);

  pollTimer = window.setInterval(() => {
    if (settled) return;
    let isClosed = false;
    try {
      isClosed = popup.closed;
    } catch {
      isClosed = false;
    }
    if (isClosed && !closeDelayTimer) {
      closeDelayTimer = window.setTimeout(async () => {
        if (settled) return;
        const { session } = await authService.probeSession();
        if (settled) return;
        settled = true;
        cleanup();
        if (session) {
          void handlers.onSuccess();
        } else {
          handlers.onCancel();
        }
      }, 250);
    }
  }, 400);

  return cleanup;
}

export async function launchGoogleReauthPopup(handlers: {
  onSuccess: (reauthToken: string) => void | Promise<void>;
  onError: (message: string) => void;
  onCancel: () => void;
}): Promise<() => void> {
  let authorizationUrl: string;
  try {
    const res = await apiClient.get<{ authorization_url: string }>('/auth/google/reauth', {
      params: { redirect: false },
    });
    authorizationUrl = res.authorization_url;
  } catch (err) {
    handlers.onError(getApiErrorMessage(err, 'Unable to start Google reauthentication.'));
    return () => {};
  }

  const popup = openTopOAuthPopup(authorizationUrl, 'socialsphere-google-reauth');
  if (!popup) {
    handlers.onError('Popup blocked by browser. Please allow popups for SocialSphere and try again.');
    return () => {};
  }

  let settled = false;
  let channel: BroadcastChannel | null = null;
  let pollTimer: number | undefined;
  let closeDelayTimer: number | undefined;

  const cleanup = () => {
    window.removeEventListener('storage', onStorage);
    if (pollTimer) window.clearInterval(pollTimer);
    if (closeDelayTimer) window.clearTimeout(closeDelayTimer);
    try {
      channel?.close();
    } catch {
      // Ignore
    }
  };

  const settle = (payload: { ok?: boolean; reauthToken?: string; error?: string }) => {
    if (settled) return;
    settled = true;
    cleanup();
    try {
      if (!popup.closed) popup.close();
    } catch {
      // Ignore
    }
    if (payload.ok && payload.reauthToken) {
      void handlers.onSuccess(payload.reauthToken);
    } else {
      handlers.onError(payload.error || 'Google reauthentication failed or was cancelled.');
    }
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(GOOGLE_AUTH_SYNC_CHANNEL);
      channel.onmessage = (
        event: MessageEvent<{ type?: string; ok?: boolean; reauthToken?: string; error?: string }>,
      ) => {
        if (event.data?.type === 'GOOGLE_AUTH_RESULT') {
          settle(event.data);
        }
      };
    }
  } catch {
    channel = null;
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== GOOGLE_AUTH_STORAGE_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue) as {
        ok?: boolean;
        reauthToken?: string;
        error?: string;
      };
      settle(parsed);
    } catch {
      // Ignore
    }
  };
  window.addEventListener('storage', onStorage);

  pollTimer = window.setInterval(() => {
    if (settled) return;
    let isClosed = false;
    try {
      isClosed = popup.closed;
    } catch {
      isClosed = false;
    }
    if (isClosed && !closeDelayTimer) {
      closeDelayTimer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        handlers.onCancel();
      }, 300);
    }
  }, 400);

  return cleanup;
}

export type AuthActionResult =
  | { ok: true; requires2fa?: false; session: AuthSession; raw: AuthSessionResult }
  | {
      ok: true;
      requires2fa: true;
      challengeId: string;
      maskedEmail: string;
      expiresIn: number;
      resendAfter: number;
    }
  | { ok: false; error: string; code?: string };

export const authService = {
  async probeSession(): Promise<{ session: AuthSession | null; raw: AuthSessionResult | null }> {
    try {
      let raw = await apiClient.get<AuthSessionResult>('/auth/session', {
        skipAuthRefresh: true,
      });

      if (!raw.is_authenticated && readCsrfCookie()) {
        // Attempt silent cookie-based refresh only when CSRF/refresh session cookies exist
        const refreshed = await apiClient.refreshSession();
        if (refreshed && refreshed.is_authenticated) {
          raw = refreshed;
        }
      }

      if (raw.access_token || raw.csrf_token) {
        setApiTokens({
          accessToken: raw.access_token,
          expiresInSeconds: raw.expires_in,
          csrfToken: raw.csrf_token,
        });
      }

      return {
        session: mapSessionResultToAuthSession(raw),
        raw,
      };
    } catch {
      return { session: null, raw: null };
    }
  },

  async loginWithEmail(email: string, password: string): Promise<AuthActionResult> {
    try {
      const raw = await apiClient.post<AuthSessionResult>(
        '/auth/login',
        {
          email: email.trim().toLowerCase(),
          password,
        },
        { skipAuthRefresh: true },
      );

      if (raw.requires_2fa && raw.challenge_id) {
        clearApiTokens();
        return {
          ok: true,
          requires2fa: true,
          challengeId: raw.challenge_id,
          maskedEmail: raw.masked_email || '',
          expiresIn: raw.expires_in || 300,
          resendAfter: raw.resend_after || 60,
        };
      }

      setApiTokens({
        accessToken: raw.access_token,
        expiresInSeconds: raw.expires_in,
        csrfToken: raw.csrf_token,
      });

      const session = mapSessionResultToAuthSession(raw);
      if (!session) {
        return { ok: false, error: 'Authentication succeeded but returned no user session.' };
      }
      return { ok: true, requires2fa: false, session, raw };
    } catch (err) {
      return {
        ok: false,
        error: getApiErrorMessage(err, 'Unable to sign in. Please check your credentials.'),
        code: err instanceof ApiError ? err.code : undefined,
      };
    }
  },

  async verify2faLogin(challengeId: string, otp: string): Promise<AuthActionResult> {
    try {
      const raw = await apiClient.post<AuthSessionResult>(
        '/auth/2fa/verify-login',
        {
          challenge_id: challengeId,
          otp: otp.trim(),
        },
        { skipAuthRefresh: true },
      );

      setApiTokens({
        accessToken: raw.access_token,
        expiresInSeconds: raw.expires_in,
        csrfToken: raw.csrf_token,
      });

      const session = mapSessionResultToAuthSession(raw);
      if (!session) {
        return { ok: false, error: 'Verification succeeded but returned no active session.' };
      }
      return { ok: true, requires2fa: false, session, raw };
    } catch (err) {
      return {
        ok: false,
        error: getApiErrorMessage(err, 'Invalid or expired verification code.'),
        code: err instanceof ApiError ? err.code : undefined,
      };
    }
  },

  async resendOtp(challengeId: string): Promise<OtpChallengeOut> {
    return apiClient.post<OtpChallengeOut>(
      '/auth/2fa/resend-otp',
      { challenge_id: challengeId },
      { skipAuthRefresh: true },
    );
  },

  async getTwoFactorStatus(): Promise<TwoFactorStatusOut> {
    return apiClient.get<TwoFactorStatusOut>('/auth/2fa/status');
  },

  async requestEnable2fa(payload: {
    password?: string;
    reauth_token?: string;
  }): Promise<OtpChallengeOut> {
    return apiClient.post<OtpChallengeOut>('/auth/2fa/enable/request', payload);
  },

  async verifyEnable2fa(challengeId: string, otp: string): Promise<TwoFactorStatusOut> {
    return apiClient.post<TwoFactorStatusOut>('/auth/2fa/enable/verify', {
      challenge_id: challengeId,
      otp: otp.trim(),
    });
  },

  async requestDisable2fa(payload: {
    password?: string;
    reauth_token?: string;
  }): Promise<OtpChallengeOut> {
    return apiClient.post<OtpChallengeOut>('/auth/2fa/disable/request', payload);
  },

  async verifyDisable2fa(challengeId: string, otp: string): Promise<TwoFactorStatusOut> {
    return apiClient.post<TwoFactorStatusOut>('/auth/2fa/disable/verify', {
      challenge_id: challengeId,
      otp: otp.trim(),
    });
  },

  async registerWithEmail(
    fullName: string,
    email: string,
    password: string,
    timezone = 'Asia/Kolkata',
    language = 'en',
  ): Promise<AuthActionResult> {
    try {
      const raw = await apiClient.post<AuthSessionResult>(
        '/auth/register',
        {
          name: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          timezone,
          language,
        },
        { skipAuthRefresh: true },
      );

      setApiTokens({
        accessToken: raw.access_token,
        expiresInSeconds: raw.expires_in,
        csrfToken: raw.csrf_token,
      });

      const session = mapSessionResultToAuthSession(raw);
      if (!session) {
        return { ok: false, error: 'Registration succeeded but returned no user session.' };
      }
      return { ok: true, session, raw };
    } catch (err) {
      if (err instanceof ApiError && (err.status === 409 || err.code === 'CONFLICT')) {
        return {
          ok: false,
          error: 'This email is already registered. Please log in instead.',
          code: err.code,
        };
      }
      return {
        ok: false,
        error: getApiErrorMessage(err, 'Unable to create account.'),
        code: err instanceof ApiError ? err.code : undefined,
      };
    }
  },

  async checkEmailAvailability(email: string, signal?: AbortSignal): Promise<EmailCheckResult> {
    return apiClient.get<EmailCheckResult>('/auth/check-email', {
      params: { email: email.trim().toLowerCase() },
      signal,
      skipAuthRefresh: true,
    });
  },

  getGoogleLoginRedirectUrl(): string {
    return `${getBackendOrigin()}/api/v1/auth/google/login?redirect=true&redirect_to_frontend=true`;
  },

  async startSocialOAuth(
    provider: 'google' | 'facebook' | 'linkedin' | 'x',
  ): Promise<
    | { ok: true; authorizationUrl: string }
    | { ok: false; error: string; code?: string }
  > {
    try {
      const path =
        provider === 'google' ? '/auth/google/login' : `/auth/oauth/${provider}`;
      const res = await apiClient.get<GoogleAuthStartResult>(path, {
        params: { redirect: false },
        skipAuthRefresh: true,
      });
      return { ok: true, authorizationUrl: res.authorization_url };
    } catch (err) {
      return {
        ok: false,
        error: getApiErrorMessage(err, `${provider} login is unavailable.`),
        code: err instanceof ApiError ? err.code : undefined,
      };
    }
  },

  async exchangeGoogleLoginCode(loginCode: string): Promise<AuthActionResult> {
    try {
      const raw = await apiClient.post<AuthSessionResult>(
        '/auth/google/exchange-code',
        { login_code: loginCode.trim() },
        { skipAuthRefresh: true },
      );
      setApiTokens({
        accessToken: raw.access_token,
        expiresInSeconds: raw.expires_in,
        csrfToken: raw.csrf_token,
      });
      const session = mapSessionResultToAuthSession(raw);
      if (!session) {
        return { ok: false, error: 'Google login returned no active user session.' };
      }
      return { ok: true, session, raw };
    } catch (err) {
      return {
        ok: false,
        error: getApiErrorMessage(err, 'Google login code is invalid or expired.'),
        code: err instanceof ApiError ? err.code : undefined,
      };
    }
  },

  async sendVerificationEmail(): Promise<SendVerificationResult> {
    return apiClient.post<SendVerificationResult>('/auth/send-verification', undefined, {
      skipVerificationIntercept: true,
    });
  },

  async verifyEmailToken(token: string): Promise<VerifyEmailResult> {
    return apiClient.post<VerifyEmailResult>(
      '/auth/verify-email',
      { token },
      { skipAuthRefresh: true },
    );
  },

  async completeEmail(email: string): Promise<{
    user: UserPublic;
    verification_required: boolean;
    show_verification_popup: boolean;
  }> {
    return apiClient.post('/auth/complete-email', {
      email: email.trim().toLowerCase(),
    });
  },

  async requestPasswordReset(
    email: string,
  ): Promise<
    | { ok: true; challenge: OtpChallengeOut; message: string }
    | { ok: false; error: string; code?: string }
  > {
    try {
      const env = await apiClient.requestEnvelope<OtpChallengeOut>(
        'POST',
        '/auth/forgot-password',
        { email: email.trim().toLowerCase() },
        { skipAuthRefresh: true },
      );
      return {
        ok: true,
        challenge: env.data,
        message:
          env.message ||
          'If an eligible account with that email exists, a 6-digit verification code has been sent.',
      };
    } catch (err) {
      return {
        ok: false,
        error: getApiErrorMessage(err, 'Unable to process password reset request.'),
        code: err instanceof ApiError ? err.code : undefined,
      };
    }
  },

  async verifyPasswordResetOtp(
    challengeId: string,
    otp: string,
  ): Promise<VerifyPasswordResetOtpResult> {
    return apiClient.post<VerifyPasswordResetOtpResult>(
      '/auth/forgot-password/verify-otp',
      { challenge_id: challengeId, otp: otp.trim() },
      { skipAuthRefresh: true },
    );
  },

  async resetPassword(
    token: string,
    newPassword: string,
    confirmPassword?: string,
  ): Promise<void> {
    await apiClient.post<{ reset: boolean }>(
      '/auth/reset-password',
      {
        token,
        new_password: newPassword,
        ...(confirmPassword !== undefined ? { confirm_password: confirmPassword } : {}),
      },
      { skipAuthRefresh: true },
    );
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiClient.post<null>('/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },

  async listSessions(): Promise<SessionInfo[]> {
    return apiClient.get<SessionInfo[]>('/auth/sessions');
  },

  async revokeSession(sessionId: string): Promise<void> {
    await apiClient.delete<null>(`/auth/sessions/${encodeURIComponent(sessionId)}`);
  },

  async logout(allSessions = false): Promise<void> {
    try {
      await apiClient.post(allSessions ? '/auth/logout-all' : '/auth/logout', undefined, {
        skipAuthRefresh: true,
      });
    } catch {
      // Clear local state regardless of network outcome
    } finally {
      clearApiTokens();
      storageService.remove(STORAGE_KEYS.SESSION);
    }
  },
};
