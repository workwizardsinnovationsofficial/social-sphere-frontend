import { Loader2 } from 'lucide-react';

const PROVIDERS = ['Google'] as const;

export type SocialAuthProvider = (typeof PROVIDERS)[number];

function GoogleIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0 transition-transform duration-200 group-hover:scale-110"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function SocialAuthButtons({
  onSelect,
  loading = false,
  disabled = false,
  label = 'Continue with Google',
}: {
  onSelect: (provider: SocialAuthProvider) => void;
  loading?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => onSelect('Google')}
        disabled={disabled || loading}
        aria-busy={loading}
        className="group relative inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2.5 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] px-4 text-xs font-semibold text-[var(--fg-ink)] transition-all duration-200 hover:border-[var(--accent)]/60 hover:bg-[var(--surface-hover)] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-75"
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[var(--accent)]/12 to-transparent transition-transform duration-700 ${
            loading ? 'translate-x-0 animate-pulse' : '-translate-x-full group-hover:translate-x-full'
          }`}
        />
        <span className="relative inline-flex items-center justify-center gap-2.5">
          {loading ? (
            <Loader2 size={16} className="shrink-0 animate-spin text-[var(--accent)]" aria-hidden="true" />
          ) : (
            <GoogleIcon />
          )}
          <span>{loading ? 'Connecting to Google...' : label}</span>
        </span>
      </button>
    </div>
  );
}
