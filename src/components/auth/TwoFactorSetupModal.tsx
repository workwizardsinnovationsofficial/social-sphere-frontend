import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Modal } from '../ui/Modal';
import { OtpInput } from './OtpInput';
import { ApiError, getApiErrorMessage } from '../../services/apiClient';
import { authService, launchGoogleReauthPopup } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import type { TwoFactorStatusOut } from '../../types/api';

interface TwoFactorSetupModalProps {
  open: boolean;
  mode: 'enable' | 'disable';
  status: TwoFactorStatusOut | null;
  onClose: () => void;
  onCompleted: (updated: TwoFactorStatusOut) => void;
}

function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TwoFactorSetupModal({
  open,
  mode,
  status,
  onClose,
  onCompleted,
}: TwoFactorSetupModalProps) {
  const openVerificationModal = useAuthStore((s) => s.openVerificationModal);
  const addToast = useToastStore((s) => s.addToast);

  const [step, setStep] = useState<'confirm' | 'otp'>('confirm');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [challengeId, setChallengeId] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [expiresRemaining, setExpiresRemaining] = useState(0);
  const [resendRemaining, setResendRemaining] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [googleReauthing, setGoogleReauthing] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const cleanupGoogleRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (open) {
      setStep('confirm');
      setPassword('');
      setShowPassword(false);
      setChallengeId('');
      setMaskedEmail(status?.masked_email || '');
      setOtp('');
      setExpiresRemaining(0);
      setResendRemaining(0);
      setErrorMsg(null);
      setSubmitting(false);
      setGoogleReauthing(false);
      setResending(false);
    } else {
      cleanupGoogleRef.current?.();
      cleanupGoogleRef.current = null;
    }
  }, [open, status?.masked_email]);

  useEffect(() => {
    if (!open || step !== 'otp') return;
    const id = window.setInterval(() => {
      setExpiresRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
      setResendRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, step]);

  if (!status) return null;

  const isEnable = mode === 'enable';
  const title = isEnable ? 'Enable Two-Step Verification' : 'Disable Two-Step Verification';
  const subtitle = isEnable
    ? 'Confirm your identity to receive a 6-digit verification code via email.'
    : 'Disabling Two-Step Verification reduces your account security.';

  const startOtpChallenge = async (payload: { password?: string; reauth_token?: string }) => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const challenge = isEnable
        ? await authService.requestEnable2fa(payload)
        : await authService.requestDisable2fa(payload);
      setChallengeId(challenge.challenge_id);
      setMaskedEmail(challenge.masked_email || status.masked_email);
      setExpiresRemaining(challenge.expires_in || 300);
      setResendRemaining(challenge.resend_after || 60);
      setOtp('');
      setStep('otp');
      addToast({
        title: 'Verification code sent',
        description: `Enter the 6-digit code sent to ${challenge.masked_email || status.masked_email}.`,
        variant: 'info',
      });
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Unable to send verification code.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordConfirm = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!password) {
      setErrorMsg('Please enter your current password to continue.');
      return;
    }
    await startOtpChallenge({ password });
  };

  const handleGoogleReauth = async () => {
    if (googleReauthing || submitting) return;
    setErrorMsg(null);
    setGoogleReauthing(true);
    cleanupGoogleRef.current?.();
    cleanupGoogleRef.current = await launchGoogleReauthPopup({
      onSuccess: async (reauthToken) => {
        setGoogleReauthing(false);
        await startOtpChallenge({ reauth_token: reauthToken });
      },
      onError: (msg) => {
        setGoogleReauthing(false);
        setErrorMsg(msg);
      },
      onCancel: () => {
        setGoogleReauthing(false);
      },
    });
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || resending) return;
    if (expiresRemaining <= 0) {
      setErrorMsg('Your verification code has expired. Please resend a new code.');
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setErrorMsg('Please enter the complete 6-digit verification code.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const updated = isEnable
        ? await authService.verifyEnable2fa(challengeId, otp)
        : await authService.verifyDisable2fa(challengeId, otp);
      addToast({
        title: isEnable ? 'Two-Step Verification enabled' : 'Two-Step Verification disabled',
        description: isEnable
          ? 'Your account now requires an email verification code at login.'
          : 'Two-Step Verification has been turned off for your account.',
        variant: 'success',
      });
      onCompleted(updated);
      onClose();
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Invalid or expired verification code.');
      setErrorMsg(msg);
      if (err instanceof ApiError && (err.code === 'OTP_EXPIRED' || err.status === 429)) {
        setOtp('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resending || submitting || resendRemaining > 0 || !challengeId) return;
    setErrorMsg(null);
    setResending(true);
    try {
      const next = await authService.resendOtp(challengeId);
      setMaskedEmail(next.masked_email || maskedEmail);
      setExpiresRemaining(next.expires_in || 300);
      setResendRemaining(next.resend_after || 60);
      setOtp('');
      addToast({
        title: 'New verification code sent',
        description: `Check ${next.masked_email || maskedEmail} for your updated code.`,
        variant: 'success',
      });
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Unable to resend verification code.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      maxWidthClass="max-w-md"
      lightDismiss={!submitting && !googleReauthing}
    >
      {isEnable && !status.email_verified ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5 text-xs">
            <MailCheck size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" />
            <div className="space-y-1">
              <p className="font-semibold text-[var(--fg-ink)]">Email verification required</p>
              <p className="leading-relaxed text-[var(--fg-muted)]">
                Verify your registered email address ({status.masked_email}) before enabling Two-Step Verification.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 rounded-xl border border-[var(--border-strong)] px-4 text-xs font-semibold hover:bg-[var(--surface-hover)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                openVerificationModal();
              }}
              className="min-h-10 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] hover:opacity-90"
            >
              Verify Email First
            </button>
          </div>
        </div>
      ) : step === 'confirm' ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 text-xs text-[var(--fg-muted)]">
            {isEnable ? (
              <ShieldCheck size={17} className="mt-0.5 shrink-0 text-[var(--accent)]" />
            ) : (
              <ShieldAlert size={17} className="mt-0.5 shrink-0 text-amber-500" />
            )}
            <p className="leading-relaxed">
              {isEnable
                ? `We will send a 6-digit verification code to ${status.masked_email}. Two-Step Verification stays disabled until you verify the code.`
                : `We will send a 6-digit confirmation code to ${status.masked_email}. Two-Step Verification stays enabled until you verify the code.`}
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-dashed border-rose-500/70 bg-rose-500/10 p-2.5 text-xs font-medium text-[var(--fg-ink)]"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {status.has_password ? (
            <form onSubmit={handlePasswordConfirm} className="space-y-3.5">
              <div>
                <label htmlFor="twofa-confirm-password" className="mb-1 block text-xs font-semibold">
                  Confirm Current Password
                </label>
                <div className="relative">
                  <Lock
                    size={14}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--fg-muted)]"
                  />
                  <input
                    id="twofa-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your account password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] pr-10 pl-9 py-2 text-xs sm:text-sm"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-hover)]"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="min-h-10 rounded-xl border border-[var(--border-strong)] px-4 text-xs font-semibold hover:bg-[var(--surface-hover)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !password}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && <Loader2 size={14} className="animate-spin" />}
                  <span>{submitting ? 'Sending Code...' : 'Continue & Send OTP'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                Your account signs in with Google. Reauthenticate with Google to confirm this security change.
              </p>
              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={googleReauthing || submitting}
                  className="min-h-10 rounded-xl border border-[var(--border-strong)] px-4 text-xs font-semibold hover:bg-[var(--surface-hover)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleGoogleReauth()}
                  disabled={googleReauthing || submitting}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 disabled:opacity-60"
                >
                  {(googleReauthing || submitting) && <Loader2 size={14} className="animate-spin" />}
                  <span>
                    {googleReauthing
                      ? 'Confirming with Google...'
                      : submitting
                        ? 'Sending Code...'
                        : 'Reauthenticate with Google'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleVerifyOtp} noValidate className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 text-xs text-[var(--fg-ink)]"
          >
            <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[var(--accent)]" />
            <p className="leading-relaxed">
              Enter the 6-digit verification code sent to{' '}
              <span className="font-semibold">{maskedEmail || status.masked_email}</span>.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-dashed border-rose-500/70 bg-rose-500/10 p-2.5 text-xs font-medium text-[var(--fg-ink)]"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3.5">
            <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px]">
              <span className="font-medium text-[var(--fg-muted)]">6-Digit Code</span>
              <span
                className={`inline-flex items-center gap-1 font-mono font-semibold ${
                  expiresRemaining <= 60 ? 'text-rose-500' : 'text-[var(--fg-muted)]'
                }`}
              >
                <Clock size={12} />
                {expiresRemaining > 0
                  ? `Expires in ${formatCountdown(expiresRemaining)}`
                  : 'Code expired'}
              </span>
            </div>

            <OtpInput
              value={otp}
              onChange={(val) => {
                setOtp(val);
                if (errorMsg) setErrorMsg(null);
              }}
              disabled={submitting || resending}
              error={Boolean(errorMsg)}
              idPrefix="modal-2fa-otp"
            />
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={resendRemaining > 0 || resending || submitting}
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)] hover:opacity-90 disabled:cursor-not-allowed disabled:text-[var(--fg-muted)]"
            >
              {resending ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
              <span>
                {resending
                  ? 'Sending...'
                  : resendRemaining > 0
                    ? `Resend OTP in ${resendRemaining}s`
                    : 'Resend OTP'}
              </span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="min-h-9 rounded-xl border border-[var(--border-strong)] px-3.5 text-xs font-semibold hover:bg-[var(--surface-hover)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || resending || otp.length !== 6 || expiresRemaining <= 0}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting && <Loader2 size={14} className="animate-spin" />}
                <span>{submitting ? 'Verifying...' : isEnable ? 'Verify & Enable' : 'Verify & Disable'}</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
