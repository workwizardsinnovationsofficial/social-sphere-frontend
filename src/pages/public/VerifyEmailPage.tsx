import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MailCheck,
  RefreshCw,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ApiError, getApiErrorMessage } from '../../services/apiClient';
import { authService, getWebmailTarget } from '../../services/authService';
import { broadcastEmailVerified, useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import type { VerifyEmailResult } from '../../types/api';

// Deduplicate token verification calls across React StrictMode double-mounts so
// single-use tokens are never submitted twice for the same link load.
const verifyTokenRequestCache = new Map<string, Promise<VerifyEmailResult>>();

function verifyEmailTokenOnce(token: string): Promise<VerifyEmailResult> {
  const existing = verifyTokenRequestCache.get(token);
  if (existing) {
    return existing;
  }
  const req = authService.verifyEmailToken(token);
  verifyTokenRequestCache.set(token, req);
  return req;
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get('token')?.trim() || '';
  const queryStatus = searchParams.get('status') || '';
  const queryCode = searchParams.get('code') || '';

  const session = useAuthStore((s) => s.session);
  const initSession = useAuthStore((s) => s.initSession);
  const refreshSession = useAuthStore((s) => s.refreshSession);
  const applyVerifiedUser = useAuthStore((s) => s.applyVerifiedUser);
  const setVerificationEmailSent = useAuthStore((s) => s.setVerificationEmailSent);
  const addToast = useToastStore((s) => s.addToast);

  const [state, setState] = useState<'verifying' | 'success' | 'error'>(
    token ? 'verifying' : 'error',
  );
  const [message, setMessage] = useState<string>(
    token
      ? 'Confirming your email verification...'
      : queryStatus === 'error'
        ? queryCode === 'TOKEN_EXPIRED'
          ? 'Your verification link has expired. Please request a new verification email.'
          : 'This verification link is invalid or has already been used.'
        : 'Verification token is missing from the link.',
  );
  const [resending, setResending] = useState(false);
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  useEffect(() => {
    if (!session || session.isVerified) return;
    const pollId = window.setInterval(async () => {
      const updated = await refreshSession();
      if (updated?.isVerified) {
        const latestUser = useAuthStore.getState().user;
        if (latestUser) {
          broadcastEmailVerified({ ...latestUser, is_verified: true });
        }
        navigate('/app/dashboard?verified=true', { replace: true });
      }
    }, 2500);
    return () => window.clearInterval(pollId);
  }, [session, refreshSession, navigate]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    let redirectTimer: number | undefined;

    const completeAndLeave = (
      destination: '/app/dashboard?verified=true' | '/login?verified=true',
    ) => {
      try {
        window.opener?.focus?.();
      } catch {
        // Ignore cross-origin opener focus
      }
      try {
        window.close();
      } catch {
        // Browser may disallow closing externally opened tabs
      }
      redirectTimer = window.setTimeout(() => {
        if (active && !window.closed) {
          navigate(destination, { replace: true });
        }
      }, 280);
    };

    (async () => {
      try {
        const res = await verifyEmailTokenOnce(token);
        if (!active) return;

        applyVerifiedUser(res.user);
        broadcastEmailVerified(res.user);
        const restored = await initSession();
        if (!active) return;

        setState('success');
        setMessage('Email verified successfully!');
        completeAndLeave(restored ? '/app/dashboard?verified=true' : '/login?verified=true');
      } catch (err) {
        if (!active) return;
        const currentUser = useAuthStore.getState().user;
        const restored = await initSession();
        if (!active) return;
        if (restored?.isVerified) {
          if (currentUser) {
            broadcastEmailVerified({ ...currentUser, is_verified: true });
          }
          setState('success');
          setMessage('Email verified successfully!');
          completeAndLeave('/app/dashboard?verified=true');
          return;
        }

        setState('error');
        if (err instanceof ApiError && err.code === 'TOKEN_EXPIRED') {
          setMessage('This verification link has expired. Please request a new verification email.');
        } else {
          setMessage(
            getApiErrorMessage(err, 'This verification link is invalid or has already been used.'),
          );
        }
      }
    })();

    return () => {
      active = false;
      if (redirectTimer) window.clearTimeout(redirectTimer);
    };
  }, [token, applyVerifiedUser, initSession, navigate]);

  const mailbox = getWebmailTarget(session?.email);

  const handleResend = async () => {
    if (resending || cooldownSec > 0) return;
    setResending(true);
    try {
      const res = await authService.sendVerificationEmail();
      if (res.already_verified) {
        await initSession();
        navigate('/app/dashboard?verified=true', { replace: true });
        return;
      }
      const expiryHint = res.expires_time_ist
        ? ` Link valid until ${res.expires_time_ist} (${res.expires_date_ist ?? ''}).`
        : '';
      setVerificationEmailSent(true, expiryHint.trim() || null);
      setSentNotice(`New verification email sent to ${session?.email || 'your inbox'}.${expiryHint}`);
      setCooldownSec(60);
      addToast({
        title: 'Verification email sent',
        description: 'Open your inbox and click the newest verification email.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Unable to send email',
        description: getApiErrorMessage(err, 'Failed to resend verification email.'),
        variant: 'error',
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] px-4 py-8 text-[var(--fg-ink)]">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-card)] p-6 shadow-xl">
        <div className="mb-5 flex flex-col items-center text-center">
          <BrandLogo compact />
          <h1 className="mt-3 text-lg font-bold tracking-tight">Email Verification</h1>
          {session?.email && (
            <p className="mt-0.5 text-xs text-[var(--fg-muted)]">{session.email}</p>
          )}
        </div>

        {state === 'verifying' && (
          <div
            role="status"
            className="flex items-center justify-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 text-xs sm:text-sm"
          >
            <RefreshCw size={18} className="shrink-0 animate-spin text-[var(--accent)]" />
            <p className="text-[var(--fg-muted)]">{message}</p>
          </div>
        )}

        {state === 'success' && (
          <div role="status" className="space-y-4 text-center">
            <div className="flex flex-col items-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 text-xs sm:text-sm">
              <CheckCircle2 size={22} className="text-[var(--accent)]" />
              <p className="font-semibold text-[var(--fg-ink)]">Email verified successfully!</p>
              <p className="text-[var(--fg-muted)]">Connecting directly to your SocialSphere dashboard...</p>
            </div>
            <Link
              to={session ? '/app/dashboard' : '/login'}
              className="inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 sm:text-sm"
            >
              {session ? 'Open Dashboard' : 'Continue to Sign In'}
            </Link>
          </div>
        )}

        {state === 'error' && (
          <div role="alert" className="space-y-3.5">
            {sentNotice ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5 text-xs text-[var(--fg-ink)]"
              >
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                <div className="space-y-1">
                  <p className="font-medium leading-relaxed">{sentNotice}</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    Click &ldquo;Verify Email Address&rdquo; inside the newest email — this page will connect straight to your dashboard.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] p-3.5 text-xs sm:text-sm">
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-[var(--fg-muted)]" />
                <p className="leading-relaxed text-[var(--fg-muted)]">{message}</p>
              </div>
            )}

            {session ? (
              <div className="space-y-2">
                {sentNotice && (
                  <a
                    href={mailbox.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 sm:text-sm"
                  >
                    <span>{mailbox.label}</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                )}

                <button
                  type="button"
                  disabled={resending || cooldownSec > 0}
                  onClick={handleResend}
                  className={`inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition disabled:opacity-60 sm:text-sm ${
                    sentNotice
                      ? 'border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-ink)] hover:bg-[var(--surface-hover)]'
                      : 'bg-[var(--accent)] text-[#1B1B1B] hover:opacity-90'
                  }`}
                >
                  {resending ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <MailCheck size={15} />
                  )}
                  {resending
                    ? 'Sending...'
                    : cooldownSec > 0
                      ? `Resend in ${cooldownSec}s`
                      : sentNotice
                        ? 'Resend Email'
                        : 'Send New Verification Email'}
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 sm:text-sm"
              >
                Sign In to Request New Link
              </Link>
            )}

            <div className="text-center pt-1">
              <Link
                to={session ? '/app/dashboard' : '/login'}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
              >
                <ArrowLeft size={13} /> {session ? 'Back to dashboard' : 'Back to sign in'}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
