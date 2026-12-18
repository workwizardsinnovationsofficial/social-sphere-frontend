import { ArrowLeft, Clock, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthInsightsPanel } from '../../components/auth/AuthInsightsPanel';
import { OtpInput } from '../../components/auth/OtpInput';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ApiError, getApiErrorMessage } from '../../services/apiClient';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import {
  clearPendingTwoFactorChallenge,
  readPendingTwoFactorChallenge,
  savePendingTwoFactorChallenge,
  type PendingTwoFactorChallenge,
} from '../../utils/pendingTwoFactor';

function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function VerifyTwoFactorPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const session = useAuthStore((s) => s.session);
  const hasInitialized = useAuthStore((s) => s.hasInitialized);
  const verify2faLogin = useAuthStore((s) => s.verify2faLogin);
  const addToast = useToastStore((s) => s.addToast);

  const [challengeMeta] = useState(() => {
    const routeState = (location.state as Partial<PendingTwoFactorChallenge> | null) ?? null;
    const stored = readPendingTwoFactorChallenge();
    const t = Date.now();
    const challengeId =
      routeState?.challengeId || searchParams.get('challenge_id') || stored?.challengeId || '';
    const maskedEmail =
      routeState?.maskedEmail || searchParams.get('masked_email') || stored?.maskedEmail || '';
    const redirectTo = routeState?.redirectTo || stored?.redirectTo || '/app/dashboard';
    const expiresAtMs =
      routeState?.expiresAtMs ||
      (searchParams.get('expires_in')
        ? t + Number(searchParams.get('expires_in') || 300) * 1000
        : stored?.expiresAtMs || t + 300_000);
    const resendAvailableAtMs =
      routeState?.resendAvailableAtMs ||
      (searchParams.get('resend_after')
        ? t + Number(searchParams.get('resend_after') || 60) * 1000
        : stored?.resendAvailableAtMs || t + 60_000);

    return {
      challengeId,
      maskedEmail,
      redirectTo,
      expiresAtMs,
      resendAvailableAtMs,
      initialExpiresRemaining: Math.max(0, Math.ceil((expiresAtMs - t) / 1000)),
      initialResendRemaining: Math.max(0, Math.ceil((resendAvailableAtMs - t) / 1000)),
    };
  });

  const [maskedEmail, setMaskedEmail] = useState(challengeMeta.maskedEmail);
  const [otp, setOtp] = useState('');
  const [expiresRemaining, setExpiresRemaining] = useState(challengeMeta.initialExpiresRemaining);
  const [resendRemaining, setResendRemaining] = useState(challengeMeta.initialResendRemaining);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!challengeMeta.challengeId) return;
    savePendingTwoFactorChallenge({
      challengeId: challengeMeta.challengeId,
      maskedEmail: challengeMeta.maskedEmail,
      expiresAtMs: challengeMeta.expiresAtMs,
      resendAvailableAtMs: challengeMeta.resendAvailableAtMs,
      redirectTo: challengeMeta.redirectTo,
    });
  }, [challengeMeta]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setExpiresRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
      setResendRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (hasInitialized && session) {
    return <Navigate to={challengeMeta.redirectTo} replace />;
  }

  if (!challengeMeta.challengeId) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (verifying || resending) return;
    if (expiresRemaining <= 0) {
      setErrorMsg('Verification code expired. Please resend a new code or sign in again.');
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setErrorMsg('Please enter the 6-digit verification code from your email.');
      return;
    }
    setErrorMsg(null);
    setVerifying(true);
    try {
      const res = await verify2faLogin(challengeMeta.challengeId, otp);
      if (!res.ok) {
        setErrorMsg(res.error);
        if (res.code === 'OTP_EXPIRED' || res.code === 'RATE_LIMITED') {
          setOtp('');
        }
        return;
      }
      clearPendingTwoFactorChallenge();
      addToast({
        title: 'Two-Step Verification complete',
        description: 'Welcome back to your SOCIAL SPHERE workspace.',
        variant: 'success',
      });
      navigate(challengeMeta.redirectTo, { replace: true });
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (resending || verifying || resendRemaining > 0) return;
    setErrorMsg(null);
    setResending(true);
    try {
      const next = await authService.resendOtp(challengeMeta.challengeId);
      const t = Date.now();
      setMaskedEmail(next.masked_email || maskedEmail);
      setExpiresRemaining(next.expires_in || 300);
      setResendRemaining(next.resend_after || 60);
      setOtp('');
      savePendingTwoFactorChallenge({
        challengeId: challengeMeta.challengeId,
        maskedEmail: next.masked_email || maskedEmail,
        expiresAtMs: t + (next.expires_in || 300) * 1000,
        resendAvailableAtMs: t + (next.resend_after || 60) * 1000,
        redirectTo: challengeMeta.redirectTo,
      });
      addToast({
        title: 'New verification code sent',
        description: `Check ${next.masked_email || 'your registered email'}.`,
        variant: 'success',
      });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to resend verification code.');
      setErrorMsg(msg);
      if (err instanceof ApiError && err.status === 429) {
        addToast({ title: 'Please wait', description: msg, variant: 'warning' });
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <PublicLayout>
      <section className="grid min-h-[calc(100dvh-5rem)] w-full lg:grid-cols-2">
        <div className="flex items-center justify-center px-6 py-6 sm:px-10">
          <div className="w-full max-w-sm">
            <div className="mb-5 flex flex-col items-center text-center">
              <BrandLogo compact />
              <h1 className="mt-3 text-xl font-bold tracking-tight sm:text-2xl">
                Two-Step Verification
              </h1>
              <p className="mt-1.5 text-xs text-[var(--fg-muted)] sm:text-sm">
                Enter the 6-digit verification code sent to{' '}
                <span className="font-semibold text-[var(--fg-ink)]">
                  {maskedEmail || 'your registered email'}
                </span>
                .
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-dashed border-rose-500/70 bg-rose-500/10 p-2.5 text-xs font-medium text-[var(--fg-ink)]"
                >
                  {errorMsg}
                </div>
              )}

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3.5">
                <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--fg-muted)]">
                    <ShieldCheck size={14} className="text-[var(--accent)]" />
                    <span>Email Security Code</span>
                  </span>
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
                  disabled={verifying || resending}
                  error={Boolean(errorMsg)}
                  idPrefix="login-2fa-otp"
                />
              </div>

              <button
                type="submit"
                disabled={verifying || resending || otp.length !== 6 || expiresRemaining <= 0}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                {verifying && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
                <span>{verifying ? 'Verifying...' : 'Verify & Sign In'}</span>
              </button>

              <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                <Link
                  to="/login"
                  onClick={() => clearPendingTwoFactorChallenge()}
                  className="inline-flex items-center gap-1 font-medium text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
                >
                  <ArrowLeft size={13} /> Back to Login
                </Link>

                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendRemaining > 0 || resending || verifying}
                  className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)] hover:opacity-90 disabled:cursor-not-allowed disabled:text-[var(--fg-muted)]"
                >
                  {resending ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <RefreshCw size={13} />
                  )}
                  <span>
                    {resending
                      ? 'Sending...'
                      : resendRemaining > 0
                        ? `Resend OTP in ${resendRemaining}s`
                        : 'Resend OTP'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>

        <AuthInsightsPanel />
      </section>
    </PublicLayout>
  );
}
