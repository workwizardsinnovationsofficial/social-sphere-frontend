import { AlertCircle, ArrowLeft, CheckCircle2, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthInsightsPanel } from '../../components/auth/AuthInsightsPanel';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { broadcastGoogleAuthResult } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initSession = useAuthStore((s) => s.initSession);
  const addToast = useToastStore((s) => s.addToast);

  const isPopup =
    typeof window !== 'undefined' &&
    (window.name === 'socialsphere-google-oauth' ||
      window.name === 'socialsphere-google-reauth' ||
      Boolean(window.opener && window.opener !== window));

  const status = searchParams.get('status');
  const queryError = searchParams.get('error');
  const challengeId = searchParams.get('challenge_id') || '';
  const maskedEmail = searchParams.get('masked_email') || '';
  const expiresIn = Number(searchParams.get('expires_in') || 300);
  const resendAfter = Number(searchParams.get('resend_after') || 60);
  const reauthToken = searchParams.get('reauth_token') || '';

  const initialError =
    queryError ||
    (status &&
    status !== 'success' &&
    status !== '2fa_required' &&
    status !== 'reauth_success'
      ? 'Social authentication was cancelled or failed. Please try signing in again.'
      : null);

  const [asyncError, setAsyncError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const errorMessage = initialError || asyncError;

  useEffect(() => {
    if (initialError) {
      if (isPopup) {
        broadcastGoogleAuthResult({ ok: false, error: initialError });
        const t = window.setTimeout(() => {
          try {
            window.opener?.focus?.();
          } catch {
            // Ignore cross-origin opener focus
          }
          window.close();
        }, 500);
        return () => window.clearTimeout(t);
      }
      return;
    }

    if (status === 'reauth_success' && reauthToken) {
      if (isPopup) {
        broadcastGoogleAuthResult({ ok: true, reauthToken });
        const t = window.setTimeout(() => {
          try {
            window.opener?.focus?.();
          } catch {
            // Ignore
          }
          window.close();
        }, 300);
        return () => window.clearTimeout(t);
      }
      navigate('/app/settings?section=security', { replace: true });
      return;
    }

    if (status === '2fa_required' && challengeId) {
      if (isPopup) {
        broadcastGoogleAuthResult({
          ok: false,
          requires2fa: true,
          challengeId,
          maskedEmail,
          expiresIn,
          resendAfter,
        });
        const t = window.setTimeout(() => {
          try {
            window.opener?.focus?.();
          } catch {
            // Ignore
          }
          window.close();
        }, 300);
        return () => window.clearTimeout(t);
      }
      navigate('/verify-2fa', {
        replace: true,
        state: {
          challengeId,
          maskedEmail,
          expiresAtMs: Date.now() + expiresIn * 1000,
          resendAvailableAtMs: Date.now() + resendAfter * 1000,
          redirectTo: '/app/dashboard',
        },
      });
      return;
    }

    let active = true;
    let fallbackTimer: number | undefined;

    (async () => {
      const restored = await initSession();
      if (!active) return;

      if (restored) {
        setCompleted(true);
        if (isPopup) {
          broadcastGoogleAuthResult({ ok: true });
          try {
            window.opener?.focus?.();
          } catch {
            // Ignore cross-origin opener focus
          }
          window.close();
          fallbackTimer = window.setTimeout(() => {
            if (active && !window.closed) {
              navigate('/app/dashboard', { replace: true });
            }
          }, 600);
          return;
        }

        addToast({
          title: 'Signed in',
          description: 'Welcome back to your SOCIAL SPHERE workspace.',
          variant: 'success',
        });
        navigate('/app/dashboard', { replace: true });
      } else {
        const msg =
          'OAuth session could not be restored automatically. Please sign in or try again.';
        if (isPopup) {
          broadcastGoogleAuthResult({ ok: false, error: msg });
        }
        setAsyncError(msg);
      }
    })();

    return () => {
      active = false;
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
    };
  }, [
    initialError,
    status,
    challengeId,
    maskedEmail,
    expiresIn,
    resendAfter,
    reauthToken,
    isPopup,
    initSession,
    addToast,
    navigate,
  ]);

  const cardBody = (
    <div className="w-full max-w-sm">
      <div className="mb-5 flex flex-col items-center text-center">
        <BrandLogo compact />
        <h1 className="mt-3 text-xl font-bold tracking-tight sm:text-2xl">
          {completed ? 'Google Sign-In Complete' : 'Completing Sign-In'}
        </h1>
        <p className="mt-1.5 text-xs text-[var(--fg-muted)] sm:text-sm">
          {completed
            ? 'Returning you to your SOCIAL SPHERE workspace.'
            : 'Validating your SOCIAL SPHERE authentication session.'}
        </p>
      </div>

      {errorMessage ? (
        <div role="alert" className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] p-4 text-xs sm:text-sm">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-[var(--fg-muted)]" />
            <p className="leading-relaxed text-[var(--fg-muted)]">{errorMessage}</p>
          </div>
          {isPopup ? (
            <button
              type="button"
              onClick={() => window.close()}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 sm:text-sm"
            >
              Close Window
            </button>
          ) : (
            <Link
              to="/login"
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 sm:text-sm"
            >
              <ArrowLeft size={14} /> Return to Sign In
            </Link>
          )}
        </div>
      ) : completed ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-[var(--accent)] bg-[var(--surface-card)] p-4 text-xs sm:text-sm"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" />
          <p className="leading-relaxed text-[var(--fg-muted)]">
            Signed in successfully! Closing popup window...
          </p>
        </div>
      ) : (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] p-4 text-xs sm:text-sm"
        >
          <RefreshCw size={18} className="mt-0.5 shrink-0 animate-spin text-[var(--accent)]" />
          <p className="leading-relaxed text-[var(--fg-muted)]">
            Signing you in and preparing your workspace...
          </p>
        </div>
      )}
    </div>
  );

  if (isPopup) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] px-5 py-6 text-[var(--fg-ink)]">
        {cardBody}
      </div>
    );
  }

  return (
    <PublicLayout>
      <section className="grid min-h-[calc(100dvh-5rem)] w-full lg:grid-cols-2">
        <div className="flex items-center justify-center px-6 py-6 sm:px-10">{cardBody}</div>
        <AuthInsightsPanel />
      </section>
    </PublicLayout>
  );
}
