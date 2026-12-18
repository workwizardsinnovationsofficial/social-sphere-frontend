import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AuthInsightsPanel } from '../../components/auth/AuthInsightsPanel';
import { SocialAuthButtons, type SocialAuthProvider } from '../../components/auth/SocialAuthButtons';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { authService, launchGoogleOAuthPopup } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';

const EMAIL_CHECK_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100),
  email: z.string().email('Please enter a valid email address.'),
  password: z
    .string()
    .min(1, 'Please enter a password.')
    .max(128, 'Password must be 128 characters or fewer.'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

type EmailAvailabilityState = {
  email: string;
  status: 'idle' | 'checking' | 'available' | 'taken';
  message?: string;
};

export function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [emailAvailability, setEmailAvailability] = useState<EmailAvailabilityState>({
    email: '',
    status: 'idle',
  });

  const navigate = useNavigate();
  const session = useAuthStore((s) => s.session);
  const hasInitialized = useAuthStore((s) => s.hasInitialized);
  const registerUser = useAuthStore((s) => s.register);
  const refreshSession = useAuthStore((s) => s.refreshSession);
  const addToast = useToastStore((s) => s.addToast);
  const cleanupGooglePopupRef = useRef<(() => void) | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
  });

  const emailValue = watch('email') || '';
  const normalizedEmail = emailValue.trim().toLowerCase();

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

  useEffect(() => {
    if (!normalizedEmail || !EMAIL_CHECK_RE.test(normalizedEmail)) {
      setEmailAvailability({ email: normalizedEmail, status: 'idle' });
      return;
    }

    const controller = new AbortController();
    setEmailAvailability({ email: normalizedEmail, status: 'checking' });

    const timer = window.setTimeout(async () => {
      try {
        const res = await authService.checkEmailAvailability(normalizedEmail, controller.signal);
        if (controller.signal.aborted) return;
        if (res.registered) {
          setEmailAvailability({
            email: normalizedEmail,
            status: 'taken',
            message: res.message || 'This email is already registered. Please log in instead.',
          });
        } else {
          clearErrors('email');
          setEmailAvailability({ email: normalizedEmail, status: 'available' });
        }
      } catch {
        if (!controller.signal.aborted) {
          setEmailAvailability({ email: normalizedEmail, status: 'idle' });
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [normalizedEmail, clearErrors]);

  const isEmailTaken =
    emailAvailability.email === normalizedEmail && emailAvailability.status === 'taken';

  const onSubmit = async (values: RegisterFormValues) => {
    if (isSubmitting) return;
    const cleanEmail = values.email.trim().toLowerCase();
    if (emailAvailability.email === cleanEmail && emailAvailability.status === 'taken') {
      const takenMsg =
        emailAvailability.message || 'This email is already registered. Please log in instead.';
      setError('email', { type: 'server', message: takenMsg });
      return;
    }

    setAuthError(null);
    setIsSubmitting(true);
    try {
      const [res] = await Promise.all([
        registerUser(
          values.fullName.trim(),
          cleanEmail,
          values.password,
          'Asia/Kolkata',
          'en',
        ),
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, 550);
        }),
      ]);
      if (!res.ok) {
        if (res.code === 'CONFLICT') {
          setError('email', { type: 'server', message: res.error });
          setEmailAvailability({ email: cleanEmail, status: 'taken', message: res.error });
        } else {
          setAuthError(res.error);
        }
        return;
      }
      addToast({
        title: 'Account created',
        description: 'Welcome to your SOCIAL SPHERE workspace.',
        variant: 'success',
      });
      navigate('/app/dashboard', { replace: true });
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
            description: 'Welcome to your SOCIAL SPHERE workspace.',
            variant: 'success',
          });
          navigate('/app/dashboard', { replace: true });
        } else {
          setAuthError('Google sign-up completed, but session could not be restored. Please try again.');
        }
      },
      onRequires2fa: (challenge) => {
        setGoogleLoading(false);
        navigate('/verify-2fa', {
          replace: true,
          state: {
            challengeId: challenge.challengeId,
            maskedEmail: challenge.maskedEmail,
            expiresAtMs: Date.now() + challenge.expiresIn * 1000,
            resendAvailableAtMs: Date.now() + challenge.resendAfter * 1000,
            redirectTo: '/app/dashboard',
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
    return <Navigate to="/app/dashboard" replace />;
  }

  return (
    <PublicLayout>
      <section className="grid min-h-[calc(100dvh-5rem)] w-full lg:grid-cols-2">
        <div className="flex items-center justify-center px-6 py-6 sm:px-10">
          <div className="w-full max-w-sm">
            <div className="mb-5 flex flex-col items-center text-center">
              <BrandLogo compact />
              <h1 className="mt-3 text-xl font-bold tracking-tight sm:text-2xl">
                Create a SOCIAL SPHERE Account
              </h1>
              <p className="mt-1.5 text-xs text-[var(--fg-muted)] sm:text-sm">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="font-semibold text-[var(--accent)] underline underline-offset-4"
                >
                  Log in instead
                </Link>
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
              {authError && (
                <div
                  role="alert"
                  className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] p-2.5 text-xs font-medium"
                >
                  {authError}
                </div>
              )}

              <div>
                <label htmlFor="reg-name" className="mb-1 block text-xs font-medium">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your full name"
                  aria-invalid={Boolean(errors.fullName)}
                  {...register('fullName')}
                  className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 py-2 text-xs sm:text-sm"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs font-medium">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-email" className="mb-1 block text-xs font-medium">
                  Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  placeholder="Your email address"
                  aria-invalid={Boolean(errors.email) || isEmailTaken}
                  {...register('email')}
                  className={`min-h-10 w-full rounded-xl border bg-[var(--surface-card)] px-3 py-2 text-xs sm:text-sm ${
                    errors.email || isEmailTaken
                      ? 'border-rose-500/80'
                      : 'border-[var(--border-strong)]'
                  }`}
                />
                {errors.email ? (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-500">
                    {errors.email.message}
                    {isEmailTaken && (
                      <>
                        {' '}
                        <Link
                          to="/login"
                          className="font-semibold text-[var(--accent)] underline underline-offset-2"
                        >
                          Log in
                        </Link>
                      </>
                    )}
                  </p>
                ) : isEmailTaken ? (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-500">
                    {emailAvailability.message || 'This email is already registered. Please log in instead.'}{' '}
                    <Link
                      to="/login"
                      className="font-semibold text-[var(--accent)] underline underline-offset-2"
                    >
                      Log in
                    </Link>
                  </p>
                ) : emailAvailability.email === normalizedEmail &&
                  emailAvailability.status === 'checking' ? (
                  <p role="status" className="mt-1 text-xs text-[var(--fg-muted)]">
                    Checking email availability...
                  </p>
                ) : emailAvailability.email === normalizedEmail &&
                  emailAvailability.status === 'available' ? (
                  <p role="status" className="mt-1 text-xs text-emerald-500">
                    Email is available.
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="reg-password" className="mb-1 block text-xs font-medium">
                  Create Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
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
                {errors.password && (
                  <p className="mt-1 text-xs font-medium">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isEmailTaken || googleLoading}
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
                  <span>{isSubmitting ? 'Creating account...' : 'Sign Up'}</span>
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
