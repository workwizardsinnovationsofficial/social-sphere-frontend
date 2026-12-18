import { Info } from 'lucide-react';

export function DemoBanner({
  title = 'Demo Frontend Mode',
  message,
}: {
  title?: string;
  message: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs text-[var(--fg-ink)]">
      <Info size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
      <p className="leading-relaxed">
        <span className="font-semibold">{title}: </span>
        <span className="text-[var(--fg-muted)]">{message}</span>
      </p>
    </div>
  );
}
