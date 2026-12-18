import { Link } from 'react-router-dom';

interface BrandLogoProps {
  to?: string;
  inverted?: boolean;
  compact?: boolean;
}

export function BrandLogo({ to = '/', inverted = false, compact = false }: BrandLogoProps) {
  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
          inverted
            ? 'border-[rgba(244, 241, 233,0.22)] bg-[#1B1B1B] text-[#F4F1E9]'
            : 'border-[var(--border-strong)] bg-[#1B1B1B] text-[#F4F1E9]'
        }`}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="#F4F1E9" strokeWidth="1.8" />
          <ellipse cx="12" cy="12" rx="4.5" ry="9" stroke="#7FB23A" strokeWidth="1.8" />
          <line x1="3" y1="12" x2="21" y2="12" stroke="#F4F1E9" strokeWidth="1.5" />
          <circle cx="17.5" cy="6.5" r="2.2" fill="#7FB23A" />
        </svg>
      </span>
      {!compact && (
        <span
          className={`text-sm font-bold tracking-[0.12em] uppercase ${
            inverted ? 'text-[#F4F1E9]' : 'text-[var(--fg-ink)]'
          }`}
        >
          SOCIAL <span className="text-[var(--accent)]">SPHERE</span>
        </span>
      )}
    </span>
  );

  if (!to) return content;

  return (
    <Link to={to} className="inline-flex items-center rounded-lg focus-visible:outline-2">
      {content}
    </Link>
  );
}
