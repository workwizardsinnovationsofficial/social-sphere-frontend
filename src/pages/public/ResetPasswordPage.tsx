import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowLeft, Check, Eye, EyeOff, Loader2, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { AuthInsightsPanel } from '../../components/auth/AuthInsightsPanel';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { getApiErrorMessage } from '../../services/apiClient';
import { authService } from '../../services/authService';
import { useToastStore } from '../../store/toastStore';
import { evaluatePasswordStrength, isCommonPassword } from '../../utils/passwordPolicy';

const resetSchema = z
  .object({
    newPassword: z
      .string()
      .min(12, 'Password must be at least 12 characters long.')
      .max(256, 'Password must be 256 characters or fewer.')
      .regex(/[A-Z]/, 'Password must include at least 1 uppercase letter.')
      .regex(/[a-z]/, 'Password must include at least 1 lowercase letter.')
      .regex(/[\d\W_]/, 'Password must include at least 1 number or special character.')
      .refine((v) => !isCommonPassword(v), {
        message: 'This password is too common. Please choose a stronger password.',
      }),
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type ResetValues = z.infer<typeof resetSchema>;

interface ResetRouteState {
  resetToken?: string;
  maskedEmail?: string;
  expiresAtMs?: number;
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);

  const routeState = (location.state as ResetRouteState | null) ?? null;
  const token = (routeState?.resetToken || searchParams.get('token') || '').trim();
  const maskedEmail = routeState?.maskedEmail || '';

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    mode: 'onTouched',
  });

  const passwordValue = watch('newPassword') || '';
  const confirmValue = watch('confirmPassword') || '';
  const assessment = evaluatePasswordStrength(passwordValue);
  const passwordsMatch =
    passwordValue.length > 0 && confirmValue.length > 0 && passwordValue === confirmValue;

  const strengthColors: Record<number, string> = {
    0: 'bg-[var(--border-subtle)]',
    1: 'bg-rose-500',
    2: 'bg-amber-500',
    3: 'bg-lime-500',
    4: 'bg-[var(--accent)]',
  };

  const onSubmit = async (values: ResetValues) => {
    if (submitting || !token) return;
    setFormError(null);
    setSubmitting(true);
    try {
      await authService.resetPassword(token, values.newPassword, values.confirmPassword);
      addToast({
        title: 'Password reset successful',
        description: 'Your password has been reset successfully. Please log in with your new password.',
        variant: 'success',
      });
      navigate('/login', {
        replace: true,
        state: {
          passwordResetSuccess: true,
        },
      });
    } catch (err) {
      setFormError(
        getApiErrorMessage(err, 'Unable to reset password. Your reset authorization may have expired.'),
      );
    } finally {
      setSubmitting(false);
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
                Set a new password
              </h1>
              <p className="mt-1.5 text-xs text-[var(--fg-muted)] sm:text-sm">
                {maskedEmail
                  ? `Create a strong password for ${maskedEmail}.`
                  : 'Create a strong password to restore access to your account.'}
              </p>
            </div>

            {!token ? (
              <div role="alert" className="space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] p-4 text-xs sm:text-sm">
                  <ShieldAlert size={18} className="mt-0.5 shrink-0 text-amber-500" />
                  <div className="space-y-1">
                    <p className="font-semibold text-[var(--fg-ink)]">
                      Password reset authorization required
                    </p>
                    <p className="leading-relaxed text-[var(--fg-muted)]">
                      Verify your email address with a 6-digit OTP first before setting a new password.
                    </p>
                  </div>
                </div>
                <Link
                  to="/forgot-password"
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 sm:text-sm"
                >
                  Go to Forgot Password
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
                {formError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-dashed border-rose-500/70 bg-rose-500/10 p-2.5 text-xs font-medium text-[var(--fg-ink)]"
                  >
                    <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-500" />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="reset-password" className="mb-1 block text-xs font-medium">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="reset-password"
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Minimum 12 characters"
                      aria-invalid={Boolean(errors.newPassword)}
                      {...register('newPassword')}
                      className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] pr-10 pl-3 py-2 text-xs sm:text-sm"
                    />
                    <button
                      type="button"
                      aria-pressed={showNewPassword}
                      aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                      onClick={() => setShowNewPassword((v) => !v)}
                      className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-hover)]"
                    >
                      {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>

                  {/* Strength Indicator */}
                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[var(--fg-muted)]">Password strength</span>
                      <span className="font-semibold text-[var(--fg-ink)]">{assessment.label}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1" aria-hidden="true">
                      {[1, 2, 3, 4].map((level) => (
                        <span
                          key={level}
                          className={`h-1.5 rounded-full transition-colors ${
                            assessment.score >= level
                              ? strengthColors[assessment.score]
                              : 'bg-[var(--border-subtle)]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {errors.newPassword && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-500">
                      {errors.newPassword.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="reset-confirm-password" className="mb-1 block text-xs font-medium">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="reset-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your new password"
                      aria-invalid={Boolean(errors.confirmPassword)}
                      {...register('confirmPassword')}
                      className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] pr-10 pl-3 py-2 text-xs sm:text-sm"
                    />
                    <button
                      type="button"
                      aria-pressed={showConfirmPassword}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-hover)]"
                    >
                      {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-500">
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </div>

                {/* Requirement Checklist */}
                <ul className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 text-xs">
                  {[
                    ...assessment.checks,
                    { id: 'match', label: 'Passwords match', met: passwordsMatch },
                  ].map((rule) => (
                    <li
                      key={rule.id}
                      className={`flex items-center gap-2 transition-colors ${
                        rule.met ? 'font-medium text-[var(--fg-ink)]' : 'text-[var(--fg-muted)]'
                      }`}
                    >
                      <span
                        className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full ${
                          rule.met
                            ? 'bg-[var(--accent)] text-[#1B1B1B]'
                            : 'border border-[var(--border-strong)]'
                        }`}
                      >
                        {rule.met && <Check size={9} strokeWidth={3} />}
                      </span>
                      <span>{rule.label}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="submit"
                  disabled={submitting || !assessment.allRequiredMet || !passwordsMatch}
                  className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                  {submitting && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
                  <span>{submitting ? 'Resetting Password...' : 'Reset Password'}</span>
                </button>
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
