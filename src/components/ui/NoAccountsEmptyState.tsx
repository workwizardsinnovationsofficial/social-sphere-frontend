import { Link2, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

interface NoAccountsEmptyStateProps {
  /** Page-specific explanation of what connecting accounts unlocks. */
  description?: string;
  /** Optional smaller title used inside sidebars or partial sections. */
  compact?: boolean;
}

const DEFAULT_DESCRIPTION =
  'Connect your social platforms to manage your content from one workspace.';

/**
 * Honest empty state used everywhere the app would otherwise show account data.
 * No demo accounts, metrics, or sync timestamps are fabricated.
 */
export function NoAccountsEmptyState({
  description = DEFAULT_DESCRIPTION,
  compact = false,
}: NoAccountsEmptyStateProps) {
  return (
    <div
      className={`rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] text-center ${
        compact ? 'px-4 py-6' : 'px-5 py-10 sm:py-14'
      }`}
    >
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--accent)]">
        <Link2 size={22} />
      </span>
      <h2 className={`mx-auto mt-3 font-bold tracking-tight ${compact ? 'text-sm' : 'text-lg'}`}>
        No social accounts connected yet.
      </h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-[var(--fg-muted)]">{description}</p>

      <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row">
        <Link
          to="/app/connects"
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[#1B1B1B] transition hover:opacity-90"
        >
          Go to Connects
        </Link>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--fg-subtle)]">
          <ShieldCheck size={13} className="text-[var(--accent)]" />
          Backend integration pending — no accounts are simulated.
        </span>
      </div>
    </div>
  );
}
