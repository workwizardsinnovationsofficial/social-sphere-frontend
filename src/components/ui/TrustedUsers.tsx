import { Star } from 'lucide-react';
import { useEffect, useState } from 'react';

interface TrustedUsersProps {
  rating?: number;
  totalUsers?: number;
  caption?: string;
  onProUsersClick?: () => void;
}

const AVATARS = [
  { initials: 'AR', bg: '#7FB23A', fg: '#1B1B1B', ring: 'ring-[#7FB23A]' },
  { initials: 'MK', bg: '#2563EB', fg: '#FFFFFF', ring: 'ring-[#2563EB]' },
  { initials: 'SL', bg: '#E1306C', fg: '#FFFFFF', ring: 'ring-[#E1306C]' },
  { initials: 'JD', bg: '#1B1B1B', fg: '#F4F1E9', ring: 'ring-[#1B1B1B]' },
];

function CountUp({ value, durationMs = 4200 }: { value: number; durationMs?: number }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 2);
      setCount(Math.round(eased * value));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  return <span className="tabular-nums font-bold text-[var(--fg-ink)]">{count.toLocaleString()}+</span>;
}

export function TrustedUsers({
  rating = 5,
  totalUsers = 1000,
  caption = 'Trusted by',
  onProUsersClick,
}: TrustedUsersProps) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex shrink-0 -space-x-2">
        {AVATARS.map((av) => (
          <div
            key={av.initials}
            style={{ backgroundColor: av.bg, color: av.fg }}
            className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold ring-1 ring-offset-1 ring-offset-[var(--bg-canvas)] ${av.ring}`}
          >
            {av.initials}
          </div>
        ))}
      </div>

      <div className="flex flex-col items-start gap-0.5">
        <div className="flex gap-0.5 text-amber-500">
          {Array.from({ length: rating }).map((_, i) => (
            <Star key={i} fill="currentColor" className="h-3 w-3" aria-hidden="true" />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1 text-xs font-medium text-[var(--fg-muted)]">
          <span>{caption}</span>
          <CountUp value={totalUsers} />
          <button
            type="button"
            onClick={onProUsersClick}
            className="font-semibold text-[var(--accent)] underline underline-offset-4 hover:opacity-80"
          >
            Pro users
          </button>
        </div>
      </div>
    </div>
  );
}
