import { AlertCircle, ArrowLeft, CheckCircle2, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { PLATFORM_CATALOG } from '../../data/platformCatalog';
import type { BackendSocialPlatform } from '../../types/api';
import { broadcastSocialConnectResult } from '../../utils/oauthPopup';

function getProviderLabel(rawProvider: string | null): string {
  if (!rawProvider) return 'Social Account';
  const entry = PLATFORM_CATALOG[rawProvider as BackendSocialPlatform];
  return entry?.label ?? rawProvider;
}

export function ConnectionCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const isPopup =
    typeof window !== 'undefined' &&
    (window.name.startsWith('socialsphere-') ||
      Boolean(window.opener && window.opener !== window));

  const provider = searchParams.get('provider') ?? '';
  const status = searchParams.get('status');
  const queryError = searchParams.get('error');
  const selectionRequired = searchParams.get('selection_required') === 'true';
  const selectionToken = searchParams.get('selection_token');

  const errorMessage =
    queryError ||
    (status && status !== 'success'
      ? `${getProviderLabel(provider)} authorization was cancelled or failed. Please try again.`
      : !provider
        ? 'Missing social provider callback details. Please retry from Connects.'
        : null);

  const [completed] = useState(() => Boolean(provider && !errorMessage));
  const providerLabel = getProviderLabel(provider);

  useEffect(() => {
    if (isPopup) {
      broadcastSocialConnectResult({
        provider: provider || 'unknown',
        ok: completed,
        selectionRequired,
        selectionToken,
        error: errorMessage ?? undefined,
      });

      const timer = window.setTimeout(
        () => {
          try {
            window.opener?.focus?.();
          } catch {
            // Ignore cross-origin opener focus
          }
          window.close();
        },
        completed ? 350 : 700,
      );

      return () => window.clearTimeout(timer);
    }

    let storedReturnTo: string | null = null;
    try {
      storedReturnTo = window.sessionStorage.getItem('socialsphere:oauth-return-to');
      window.sessionStorage.removeItem('socialsphere:oauth-return-to');
    } catch {
      storedReturnTo = null;
    }

    if (
      completed &&
      !selectionRequired &&
      storedReturnTo &&
      storedReturnTo.startsWith('/app/') &&
      !storedReturnTo.startsWith('//')
    ) {
      const sep = storedReturnTo.includes('?') ? '&' : '?';
      navigate(`${storedReturnTo}${sep}reconnected=${encodeURIComponent(provider)}`, {
        replace: true,
      });
      return undefined;
    }

    const forward = new URLSearchParams();
    if (provider) forward.set('provider', provider);
    if (selectionRequired) forward.set('selection_required', 'true');
    if (selectionToken) forward.set('selection_token', selectionToken);
    if (errorMessage) forward.set('error', errorMessage);
    const qs = forward.toString();
    navigate(qs ? `/app/connects?${qs}` : '/app/connects', { replace: true });
    return undefined;
  }, [isPopup, provider, completed, selectionRequired, selectionToken, errorMessage, navigate]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] px-5 py-6 text-[var(--fg-ink)]">
      <div className="w-full max-w-sm">
        <div className="mb-5 flex flex-col items-center text-center">
          <BrandLogo compact />
          <h1 className="mt-3 text-xl font-bold tracking-tight sm:text-2xl">
            {errorMessage
              ? `${providerLabel} Connection Failed`
              : completed
                ? `${providerLabel} Connected`
                : `Connecting ${providerLabel}`}
          </h1>
          <p className="mt-1.5 text-xs text-[var(--fg-muted)] sm:text-sm">
            {errorMessage
              ? 'Returning error details to SOCIAL SPHERE.'
              : completed
                ? 'Returning you to your Connects workspace.'
                : 'Completing social account authorization.'}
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
                to="/app/connects"
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 sm:text-sm"
              >
                <ArrowLeft size={14} /> Return to Connects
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
              {selectionRequired
                ? 'Authorized! Opening account selection in your workspace...'
                : 'Connected successfully! Closing popup window...'}
            </p>
          </div>
        ) : (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] p-4 text-xs sm:text-sm"
          >
            <RefreshCw size={18} className="mt-0.5 shrink-0 animate-spin text-[var(--accent)]" />
            <p className="leading-relaxed text-[var(--fg-muted)]">
              Finalizing your social connection...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
