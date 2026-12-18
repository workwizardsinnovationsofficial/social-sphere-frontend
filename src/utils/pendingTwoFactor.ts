const PENDING_2FA_STORAGE_KEY = 'socialsphere:pending-2fa';

export interface PendingTwoFactorChallenge {
  challengeId: string;
  maskedEmail: string;
  expiresAtMs: number;
  resendAvailableAtMs: number;
  redirectTo?: string;
}

export function readPendingTwoFactorChallenge(): PendingTwoFactorChallenge | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_2FA_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingTwoFactorChallenge;
    if (!parsed?.challengeId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function savePendingTwoFactorChallenge(challenge: PendingTwoFactorChallenge): void {
  try {
    window.sessionStorage.setItem(PENDING_2FA_STORAGE_KEY, JSON.stringify(challenge));
  } catch {
    // Ignore storage restriction
  }
}

export function clearPendingTwoFactorChallenge(): void {
  try {
    window.sessionStorage.removeItem(PENDING_2FA_STORAGE_KEY);
  } catch {
    // Ignore storage restriction
  }
}
