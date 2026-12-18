import { AlertCircle } from 'lucide-react';
import type { PublishablePlatform } from '../../types';
import { PLATFORM_BRAND_COLORS, PLATFORM_LABELS, PlatformIcon } from '../ui/PlatformIcon';

interface PlatformEditorTabsProps {
  selectedPlatforms: PublishablePlatform[];
  activePlatform: PublishablePlatform;
  errorCountByPlatform: Partial<Record<PublishablePlatform, number>>;
  onSelectPlatformTab: (platform: PublishablePlatform) => void;
}

export function PlatformEditorTabs({
  selectedPlatforms,
  activePlatform,
  errorCountByPlatform,
  onSelectPlatformTab,
}: PlatformEditorTabsProps) {
  if (selectedPlatforms.length === 0) return null;

  return (
    <div
      className="flex flex-wrap items-center gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-1.5"
      role="tablist"
      aria-label="Platform composer tabs"
    >
      <span className="mr-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
        Editing:
      </span>
      {selectedPlatforms.map((plat) => {
        const active = plat === activePlatform;
        const errCount = errorCountByPlatform[plat] ?? 0;
        const brand = PLATFORM_BRAND_COLORS[plat];
        return (
          <button
            key={plat}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectPlatformTab(plat)}
            style={
              active
                ? {
                    borderColor: brand.border,
                    backgroundColor: brand.bg,
                    color: brand.fg,
                  }
                : undefined
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              active
                ? 'shadow-xs'
                : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg-ink)]'
            }`}
          >
            <PlatformIcon platform={plat} variant="glyph" size={12} />
            <span>{plat === 'x' ? 'X' : PLATFORM_LABELS[plat]}</span>
            {errCount > 0 && (
              <span
                title={`${errCount} validation issue(s)`}
                className={`inline-flex items-center gap-0.5 rounded-full px-1 text-[9px] font-bold ${
                  active ? 'bg-black/25 text-white' : 'bg-red-500/15 text-red-600 dark:text-red-400'
                }`}
              >
                <AlertCircle size={9} />
                {errCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
