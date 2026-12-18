import { CheckCircle2, ExternalLink, Loader2, MailCheck, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { getApiErrorMessage } from '../../services/apiClient';
import { authService, getWebmailTarget } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';

export function EmailVerificationModal() {
  const session = useAuthStore((s) => s.session);
  const open = useAuthStore((s) => s.verificationModalOpen);
  const verificationEmailSent = useAuthStore((s) => s.verificationEmailSent);
  const verificationExpiryHint = useAuthStore((s) => s.verificationExpiryHint);
  const closeVerificationModal = useAuthStore((s) => s.closeVerificationModal);
  const setVerificationEmailSent = useAuthStore((s) => s.setVerificationEmailSent);
  const refreshSession = useAuthStore((s) => s.refreshSession);
  const setUser = useAuthStore((s) => s.setUser);
  const addToast = useToastStore((s) => s.addToast);

  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);

  const [emailInput, setEmailInput] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeVerificationModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, closeVerificationModal]);

  // Live background sync while waiting for user to click the link in their mailbox tab.
  useEffect(() => {
    if (!session || session.isVerified || !verificationEmailSent) return;
    const pollId = window.setInterval(async () => {
      const updated = await refreshSession();
      if (updated?.isVerified) {
        if (window.location.pathname.startsWith('/app')) {
          try {
            window.sessionStorage.setItem('socialsphere:just-verified-toast', '1');
          } catch {
            // Ignore storage errors
          }
          window.location.reload();
        } else {
          addToast({
            title: 'Email verified successfully!',
            description: 'All account features are now unlocked.',
            variant: 'success',
          });
        }
      }
    }, 2500);
    return () => window.clearInterval(pollId);
  }, [session, verificationEmailSent, refreshSession, addToast]);

  if (!open || !session || session.isVerified) {
    return null;
  }

  const mailbox = getWebmailTarget(session.email);

  const handleSendVerification = async () => {
    if (sending || cooldownSec > 0) return;
    setErrorMsg(null);
    setSending(true);
    try {
      const res = await authService.sendVerificationEmail();
      if (res.already_verified) {
        await refreshSession();
        addToast({
          title: 'Email verified successfully!',
          description: 'Your email address is already verified.',
          variant: 'success',
        });
        return;
      }

      const expiryHint = res.expires_time_ist
        ? `Link valid until ${res.expires_time_ist} (${res.expires_date_ist ?? ''}).`
        : null;
      setVerificationEmailSent(true, expiryHint);
      setCooldownSec(60);
      addToast({
        title: 'Verification email sent',
        description: 'Verification email sent successfully. Please check your inbox.',
        variant: 'success',
      });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to send verification email.');
      setErrorMsg(msg);
      addToast({
        title: 'Email delivery failed',
        description: msg,
        variant: 'error',
      });
    } finally {
      setSending(false);
    }
  };

  const handleCompleteEmail = async (e: FormEvent) => {
    e.preventDefault();
    if (savingEmail || !emailInput.trim()) return;
    setErrorMsg(null);
    setSavingEmail(true);
    try {
      const res = await authService.completeEmail(emailInput);
      setUser(res.user);
      await refreshSession();
      addToast({
        title: 'Email saved',
        description: 'You can now send a verification email to this address.',
        variant: 'success',
      });
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Unable to update email address.'));
    } finally {
      setSavingEmail(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="verify-email-popup-title"
      onClick={closeVerificationModal}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/20 px-3 pt-3 backdrop-blur-[1px] sm:px-5 sm:pt-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ss-slide-down w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-ink)] shadow-2xl"
      >
        <div className="h-1 w-full bg-[var(--accent)]" />

        <div className="flex items-start justify-between gap-2.5 border-b border-[var(--border-subtle)] px-4 py-2.5">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <MailCheck size={14} />
            </span>
            <div className="min-w-0">
              <h2
                id="verify-email-popup-title"
                className="text-sm font-semibold tracking-tight"
              >
                Verify your email address
              </h2>
              <p className="truncate text-[11px] text-[var(--fg-muted)]">
                {session.requiresEmailCompletion
                  ? 'Add and verify your email address before connecting accounts or publishing.'
                  : session.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeVerificationModal}
            aria-label="Close verification popup"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--fg-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--fg-ink)]"
          >
            <X size={14} />
          </button>
        </div>

        <div className="space-y-3 px-4 py-3">
          <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
            Please verify your email address to connect social media accounts, create posts and publish content.
          </p>

          {session.requiresEmailCompletion ? (
            <form onSubmit={handleCompleteEmail} className="space-y-3">
              <div>
                <label htmlFor="complete-email-input" className="mb-1 block text-xs font-semibold">
                  Email Address
                </label>
                <input
                  id="complete-email-input"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-xs sm:text-sm"
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] p-2.5 text-xs font-medium"
                >
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeVerificationModal}
                  className="min-h-10 rounded-xl border border-[var(--border-strong)] px-4 text-xs font-semibold hover:bg-[var(--surface-hover)] sm:text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEmail}
                  className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 disabled:opacity-60 sm:text-sm"
                >
                  {savingEmail ? 'Saving...' : 'Save Email'}
                </button>
              </div>
            </form>
          ) : (
            <>
              {verificationEmailSent && (
                <div
                  role="status"
                  className="space-y-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 text-xs text-[var(--fg-ink)]"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                    <div className="space-y-1">
                      <p className="font-medium">
                        Verification email sent successfully. Please check your inbox.{' '}
                        {verificationExpiryHint}
                      </p>
                      <p className="flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
                        Click &ldquo;Verify Email Address&rdquo; in your inbox — this tab will update automatically.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] p-2.5 text-xs font-medium"
                >
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  onClick={closeVerificationModal}
                  className="min-h-10 rounded-xl border border-[var(--border-strong)] px-4 text-xs font-semibold transition hover:bg-[var(--surface-hover)] sm:text-sm"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={sending || cooldownSec > 0}
                  onClick={handleSendVerification}
                  className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${
                    verificationEmailSent
                      ? 'border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--fg-ink)] hover:bg-[var(--surface-hover)]'
                      : 'bg-[var(--accent)] text-[#1B1B1B] hover:opacity-90'
                  }`}
                >
                  {sending ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <MailCheck size={15} />
                  )}
                  {sending
                    ? 'Sending...'
                    : cooldownSec > 0
                      ? `Resend in ${cooldownSec}s`
                      : verificationEmailSent
                        ? 'Resend Email'
                        : 'Send Verification Email'}
                </button>

                {verificationEmailSent && (
                  <a
                    href={mailbox.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 active:scale-[0.985] sm:text-sm"
                  >
                    <span>{mailbox.label}</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
