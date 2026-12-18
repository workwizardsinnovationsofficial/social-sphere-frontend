import { useState } from 'react';
import type { SocialPlatform } from '../../types';
import { OrbGlobe } from './OrbGlobe';
import { PLATFORM_LABELS, PlatformIcon } from './PlatformIcon';

const PLATFORM_ROLES: Record<SocialPlatform, string> = {
  instagram: 'Reels & Visuals',
  linkedin: 'B2B Authority',
  x: 'Real-Time Pulse',
  youtube: 'Long & Shorts',
  facebook: 'Community Pages',
  pinterest: 'Visual Discovery',
  whatsapp: 'Direct Support',
  telegram: 'Channel Broadcast',
  snapchat: 'Stories & Snap',
};

export function SphereVisual() {
  const [activePlatform, setActivePlatform] = useState<SocialPlatform>('instagram');

  return (
    <div className="relative mx-auto flex w-full min-w-0 max-w-[540px] flex-col items-center">
      <div className="relative -mt-3 h-[185px] w-full sm:mt-0 sm:h-[420px] lg:h-[450px]">
        <OrbGlobe onSelectPlatform={setActivePlatform} />
      </div>

      {/* Live channel inspection bar (hidden on mobile) */}
      <div className="mt-2 hidden w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-5 py-3.5 sm:flex">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
            <PlatformIcon platform={activePlatform} size={22} />
          </span>
          <div>
            <p className="text-sm font-semibold text-[var(--fg-ink)]">
              {PLATFORM_LABELS[activePlatform]}
            </p>
            <p className="text-xs text-[var(--fg-muted)]">{PLATFORM_ROLES[activePlatform]}</p>
          </div>
        </div>
        <span className="rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)]">
          9 Channels Connected
        </span>
      </div>
    </div>
  );
}
