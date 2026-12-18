import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Clock, Loader2, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AuthInsightsPanel } from '../../components/auth/AuthInsightsPanel';
import { OtpInput } from '../../components/auth/OtpInput';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ApiError, getApiErrorMessage } from '../../services/apiClient';
import { authService } from '../../services/authService';
import { useToastStore } from '../../store/toastStore';

const forgotSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

type ForgotValues = z.infer<typeof forgotSchema>;

function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);

  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [expiresRemaining, setExpiresRemaining] = useState(0);
  const [resendRemaining, setResendRemaining] = useState(0);

  const [submittingEmail, setSubmittingEmail] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
  });

  useEffect(() => {
    if (step !== 'otp') return;
    const id = window.setInterval(() => {
      setExpiresRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
      setResendRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [step]);

  const onSubmitEmail = async (values: ForgotValues) => {
    if (submittingEmail) return;
    const cleanEmail = values.email.trim().toLowerCase();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmittingEmail(true);
    try {
      const res = await authService.requestPasswordReset(cleanEmail);
      if (!res.ok) {
        setErrorMsg(res.error);
        addToast({
          title: 'Could not send OTP',
          description: res.error,
          variant: 'error',
        });
        return;
      }
      setSubmittedEmail(cleanEmail);
      setChallengeId(res.challenge.challenge_id);
      setMaskedEmail(res.challenge.masked_email || cleanEmail);
      setExpiresRemaining(res.challenge.expires_in || 300);
      setResendRemaining(res.challenge.resend_after || 60);
      setOtp('');
      setStep('otp');
      setInfoMsg(res.message);
      addToast({
        title: 'Verification code sent',
        description: `Check ${res.challenge.masked_email || 'your email'} for your 6-digit code.`,
        variant: 'success',
      });
    } finally {
      setSubmittingEmail(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (verifyingOtp || resendingOtp) return;
    if (expiresRemaining <= 0) {
      setErrorMsg('Your verification code has expired. Please request a new code.');
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setErrorMsg('Please enter the complete 6-digit verification code.');
      return;
    }
    setErrorMsg(null);
    setVerifyingOtp(true);
    try {
      const res = await authService.verifyPasswordResetOtp(challengeId, otp);
      addToast({
        title: 'Code verified',
        description: 'Choose a strong new password for your account.',
        variant: 'success',
      });
      navigate('/reset-password', {
        replace: true,
        state: {
          resetToken: res.reset_token,
          maskedEmail,
          expiresAtMs: Date.now() + (res.expires_in || 600) * 1000,
        },
      });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Invalid or expired verification code.');
      setErrorMsg(msg);
      if (err instanceof ApiError && (err.code === 'OTP_EXPIRED' || err.status === 429)) {
        setOtp('');
      }
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendingOtp || verifyingOtp || resendRemaining > 0 || !submittedEmail) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setResendingOtp(true);
    try {
      const res = await authService.requestPasswordReset(submittedEmail);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setChallengeId(res.challenge.challenge_id);
      setMaskedEmail(res.challenge.masked_email || maskedEmail);
      setExpiresRemaining(res.challenge.expires_in || 300);
      setResendRemaining(res.challenge.resend_after || 60);
      setOtp('');
      setInfoMsg('A fresh 6-digit verification code has been sent. Previous codes are now invalid.');
      addToast({
        title: 'New OTP sent',
        description: 'Please enter the newest 6-digit code from your inbox.',
        variant: 'success',
      });
    } finally {
      setResendingOtp(false);
    }
  };

  const handleChangeEmail = () => {
    setStep('email');
    setOtp('');
    setChallengeId('');
    setErrorMsg(null);
    setInfoMsg(null);
  };

  return (
    <PublicLayout>
      <section className="grid min-h-[calc(100dvh-5rem)] w-full lg:grid-cols-2">
        <div className="flex items-center justify-center px-6 py-6 sm:px-10">
          <div className="w-full max-w-sm">
            <div className="mb-5 flex flex-col items-center text-center">
              <BrandLogo compact />
              <h1 className="mt-3 text-xl font-bold tracking-tight sm:text-2xl">
                {step === 'email' ? 'Forgot your password?' : 'Verify verification code'}
              </h1>
              <p className="mt-1.5 text-xs text-[var(--fg-muted)] sm:text-sm">
                {step === 'email'
                  ? 'Enter your registered email address and we will send a 6-digit verification code.'
                  : `Enter the 6-digit code sent to ${maskedEmail}.`}
              </p>
            </div>

            {step === 'email' ? (
              <form onSubmit={handleSubmit(onSubmitEmail)} noValidate className="space-y-3.5">
                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border border-dashed border-rose-500/70 bg-rose-500/10 p-2.5 text-xs font-medium text-[var(--fg-ink)]"
                  >
                    {errorMsg}
                  </div>
                )}

                <div>
                  <label htmlFor="forgot-email" className="mb-1 block text-xs font-medium">
                    Registered Email
                  </label>
                  <div className="relative">
                    <Mail
                      size={15}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--fg-muted)]"
                    />
                    <input
                      id="forgot-email"
                      type="email"
                      autoComplete="email"
                      spellCheck={false}
                      placeholder="you@example.com"
                      aria-invalid={Boolean(errors.email)}
                      {...register('email')}
                      className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] pr-3 pl-9 py-2 text-xs sm:text-sm"
                    />
                  </div>
                  {errors.email && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-500">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submittingEmail}
                  className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                  {submittingEmail && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
                  <span>{submittingEmail ? 'Sending OTP...' : 'Send OTP'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} noValidate className="space-y-4">
                {infoMsg && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 text-xs text-[var(--fg-ink)]"
                  >
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                    <div className="space-y-1">
                      <p className="font-medium leading-relaxed">{infoMsg}</p>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        Accounts created exclusively with Google Sign-In do not have a local password.
                      </p>
                    </div>
                  </div>
                )}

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
                      <span>6-Digit Code</span>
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
                    disabled={verifyingOtp || resendingOtp}
                    error={Boolean(errorMsg)}
                    idPrefix="fp-otp"
                  />
                </div>

                <button
                  type="submit"
                  disabled={verifyingOtp || resendingOtp || otp.length !== 6 || expiresRemaining <= 0}
                  className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                  {verifyingOtp && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
                  <span>{verifyingOtp ? 'Verifying OTP...' : 'Verify OTP'}</span>
                </button>

                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={handleChangeEmail}
                    disabled={verifyingOtp || resendingOtp}
                    className="font-medium text-[var(--fg-muted)] underline underline-offset-4 hover:text-[var(--fg-ink)]"
                  >
                    Change Email
                  </button>

                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resendRemaining > 0 || resendingOtp || verifyingOtp}
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)] hover:opacity-90 disabled:cursor-not-allowed disabled:text-[var(--fg-muted)]"
                  >
                    {resendingOtp ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <RefreshCw size={13} />
                    )}
                    <span>
                      {resendingOtp
                        ? 'Sending...'
                        : resendRemaining > 0
                          ? `Resend OTP in ${resendRemaining}s`
                          : 'Resend OTP'}
                    </span>
                  </button>
                </div>
              </form>
            )}

            <div className="mt-5 text-center">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg-ink)] sm:text-sm"
              >
                <ArrowLeft size={14} /> Back to Login
              </Link>
            </div>
          </div>
        </div>

        <AuthInsightsPanel />
      </section>
    </PublicLayout>
  );
}
