import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AuthInsightsPanel } from '../../components/auth/AuthInsightsPanel';
import { SocialAuthButtons, type SocialAuthProvider } from '../../components/auth/SocialAuthButtons';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { launchGoogleOAuthPopup } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Please enter your password.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = (location.state as { from?: string } | null)?.from || '/app/dashboard';
  const passwordResetSuccess = Boolean(
    (location.state as { passwordResetSuccess?: boolean } | null)?.passwordResetSuccess,
  );
  const session = useAuthStore((s) => s.session);
  const hasInitialized = useAuthStore((s) => s.hasInitialized);
  const login = useAuthStore((s) => s.login);
  const refreshSession = useAuthStore((s) => s.refreshSession);
  const addToast = useToastStore((s) => s.addToast);
  const cleanupGooglePopupRef = useRef<(() => void) | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setGoogleLoading(false);
      }
    };
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('pageshow', onPageShow);
      cleanupGooglePopupRef.current?.();
    };
  }, []);

  const onSubmit = async (values: LoginFormValues) => {
    if (isSubmitting) return;
    setAuthError(null);
    setIsSubmitting(true);
    try {
      const [result] = await Promise.all([
        login(values.email, values.password),
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, 550);
        }),
      ]);
      if (!result.ok) {
        setAuthError(result.error);
        return;
      }
      if (result.requires2fa) {
        addToast({
          title: 'Verification required',
          description: 'Verification code sent to your registered email.',
          variant: 'info',
        });
        navigate('/verify-2fa', {
          replace: true,
          state: {
            challengeId: result.challengeId,
            maskedEmail: result.maskedEmail,
            expiresAtMs: Date.now() + result.expiresIn * 1000,
            resendAvailableAtMs: Date.now() + result.resendAfter * 1000,
            redirectTo: redirectTarget,
          },
        });
        return;
      }
      addToast({
        title: 'Signed in',
        description: 'Welcome back to your SOCIAL SPHERE workspace.',
        variant: 'success',
      });
      navigate(redirectTarget, { replace: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSocialSelect = (_provider: SocialAuthProvider) => {
    if (googleLoading) return;
    setAuthError(null);
    setGoogleLoading(true);
    cleanupGooglePopupRef.current?.();
    cleanupGooglePopupRef.current = launchGoogleOAuthPopup({
      onSuccess: async () => {
        const sess = await refreshSession();
        setGoogleLoading(false);
        if (sess) {
          addToast({
            title: 'Signed in',
            description: 'Welcome back to your SOCIAL SPHERE workspace.',
            variant: 'success',
          });
          navigate(redirectTarget, { replace: true });
        } else {
          setAuthError('Google sign-in completed, but session could not be restored. Please try again.');
        }
      },
      onRequires2fa: (challenge) => {
        setGoogleLoading(false);
        addToast({
          title: 'Verification required',
          description: 'Verification code sent to your registered email.',
          variant: 'info',
        });
        navigate('/verify-2fa', {
          replace: true,
          state: {
            challengeId: challenge.challengeId,
            maskedEmail: challenge.maskedEmail,
            expiresAtMs: Date.now() + challenge.expiresIn * 1000,
            resendAvailableAtMs: Date.now() + challenge.resendAfter * 1000,
            redirectTo: redirectTarget,
          },
        });
      },
      onError: (msg) => {
        setGoogleLoading(false);
        setAuthError(msg);
      },
      onCancel: () => {
        setGoogleLoading(false);
      },
    });
  };

  if (hasInitialized && session) {
    return <Navigate to={redirectTarget} replace />;
  }

  return (
    <PublicLayout>
      <section className="grid min-h-[calc(100dvh-5rem)] w-full lg:grid-cols-2">
        <div className="flex items-center justify-center px-6 py-6 sm:px-10">
          <div className="w-full max-w-sm">
            <div className="mb-5 flex flex-col items-center text-center">
              <BrandLogo compact />
              <h1 className="mt-3 text-xl font-bold tracking-tight sm:text-2xl">
                Sign in to SOCIAL SPHERE
              </h1>
              <p className="mt-1.5 text-xs text-[var(--fg-muted)] sm:text-sm">
                New to SOCIAL SPHERE?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-[var(--accent)] underline underline-offset-4"
                >
                  Create an account
                </Link>
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
              {passwordResetSuccess && !authError && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 text-xs font-medium text-[var(--fg-ink)]"
                >
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                  <span>Your password has been reset successfully. Please log in with your new password.</span>
                </div>
              )}
              {authError && (
                <div
                  role="alert"
                  className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] p-2.5 text-xs font-medium"
                >
                  {authError}
                </div>
              )}

              <div>
                <label htmlFor="login-email" className="mb-1 block text-xs font-medium">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  placeholder="Your email address"
                  aria-invalid={Boolean(errors.email)}
                  {...register('email')}
                  className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 py-2 text-xs sm:text-sm"
                />
                {errors.email && (
                  <p className="mt-1 text-xs font-medium">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="login-password" className="mb-1 block text-xs font-medium">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Your password"
                    aria-invalid={Boolean(errors.password)}
                    {...register('password')}
                    className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] pr-10 pl-3 py-2 text-xs sm:text-sm"
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-hover)]"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    {errors.password && (
                      <p className="text-xs font-medium">{errors.password.message}</p>
                    )}
                  </div>
                  <Link
                    to="/forgot-password"
                    className="shrink-0 text-xs font-medium text-[var(--fg-muted)] underline underline-offset-4 transition-colors hover:text-[var(--fg-ink)]"
                  >
                    Forgot Password?
                  </Link>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || googleLoading}
                className="group relative inline-flex min-h-10 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition-all duration-200 hover:opacity-95 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-75 sm:text-sm"
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ${
                    isSubmitting ? 'translate-x-0 animate-pulse' : '-translate-x-full group-hover:translate-x-full'
                  }`}
                />
                <span className="relative inline-flex items-center justify-center gap-2">
                  {isSubmitting && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
                  <span>{isSubmitting ? 'Signing in...' : 'Continue'}</span>
                </span>
              </button>
            </form>

            <div className="my-4 flex items-center gap-3 text-xs text-[var(--fg-subtle)]">
              <span className="h-px flex-1 bg-[var(--border-subtle)]" />
              <span>or</span>
              <span className="h-px flex-1 bg-[var(--border-subtle)]" />
            </div>

            <SocialAuthButtons
              onSelect={handleSocialSelect}
              loading={googleLoading}
              disabled={isSubmitting}
              label="Continue with Google"
            />
          </div>
        </div>

        <AuthInsightsPanel />
      </section>
    </PublicLayout>
  );
}
