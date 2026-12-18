import { Globe } from 'lucide-react';
import type { SocialPlatform } from '../../types';

interface PlatformIconProps {
  platform: SocialPlatform;
  className?: string;
  size?: number;
  variant?: 'default' | 'tile' | 'glyph';
}

export const PLATFORM_BRAND_COLORS: Record<
  SocialPlatform,
  { bg: string; border: string; fg: string }
> = {
  instagram: { bg: '#E1306C', border: '#E1306C', fg: '#FFFFFF' },
  facebook: { bg: '#1877F2', border: '#1877F2', fg: '#FFFFFF' },
  whatsapp: { bg: '#25D366', border: '#25D366', fg: '#FFFFFF' },
  linkedin: { bg: '#0A66C2', border: '#0A66C2', fg: '#FFFFFF' },
  x: { bg: '#000000', border: '#52525B', fg: '#FFFFFF' },
  youtube: { bg: '#FF0000', border: '#FF0000', fg: '#FFFFFF' },
  telegram: { bg: '#229ED9', border: '#229ED9', fg: '#FFFFFF' },
  snapchat: { bg: '#FFFC00', border: '#D4D000', fg: '#111111' },
  pinterest: { bg: '#E60023', border: '#E60023', fg: '#FFFFFF' },
};

export const PLATFORM_LABELS: Record<SocialPlatform, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  whatsapp: 'WhatsApp',
  linkedin: 'LinkedIn',
  x: 'X',
  youtube: 'YouTube',
  telegram: 'Telegram',
  snapchat: 'Snapchat',
  pinterest: 'Pinterest',
};

export function PlatformIcon({
  platform,
  className = '',
  size = 18,
  variant = 'default',
}: PlatformIconProps) {
  const isTile = variant === 'tile';
  if (variant === 'glyph') {
    switch (platform) {
      case 'instagram':
        return (
          <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
            <rect x="4" y="4" width="16" height="16" rx="4.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle cx="12" cy="12" r="3.6" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle cx="17.1" cy="6.9" r="1.2" fill="currentColor" />
          </svg>
        );
      case 'facebook':
        return (
          <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              d="M13.5 20v-7.2h2.4l.36-2.8H13.5V8.2c0-.81.23-1.36 1.39-1.36h1.48V4.33c-.26-.03-1.14-.11-2.16-.11-2.14 0-3.6 1.3-3.6 3.7v2.08H8.2v2.8h2.41V20h2.89Z"
              fill="currentColor"
            />
          </svg>
        );
      case 'whatsapp':
        return (
          <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              d="M12 4.5a7.5 7.5 0 0 0-6.44 11.34l-.82 3.01 3.09-.81A7.5 7.5 0 1 0 12 4.5Zm4.16 10.63c-.18.51-1.04.97-1.45 1.03-.38.06-.85.08-1.37-.09-.32-.1-.73-.24-1.25-.46-2.19-.94-3.62-3.16-3.73-3.3-.11-.15-.89-1.19-.89-2.27 0-1.08.57-1.61.76-1.83.2-.22.45-.27.6-.27h.42c.13 0 .31-.05.5.38.18.43.62 1.51.68 1.62.06.11.1.24.02.39-.07.15-.11.24-.22.36-.11.12-.23.28-.33.37-.11.11-.22.23-.1.45.12.22.56.92 1.2 1.49.82.74 1.52.97 1.74 1.08.22.11.35.1.47-.06.13-.15.55-.64.69-.86.15-.22.29-.18.5-.11.2.07 1.29.61 1.51.72.22.11.36.17.42.27.06.1.06.57-.12 1.08Z"
              fill="currentColor"
            />
          </svg>
        );
      case 'linkedin':
        return (
          <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
            <circle cx="6.5" cy="6.8" r="1.6" fill="currentColor" />
            <rect x="5.1" y="9.8" width="2.8" height="9.2" rx="0.5" fill="currentColor" />
            <path
              d="M10.2 9.8h2.68v1.26h.04c.37-.71 1.28-1.46 2.65-1.46 2.83 0 3.36 1.86 3.36 4.29V19h-2.8v-4.55c0-1.08-.02-2.48-1.52-2.48-1.52 0-1.75 1.19-1.75 2.4V19H10.2V9.8Z"
              fill="currentColor"
            />
          </svg>
        );
      case 'x':
        return (
          <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              d="M16.6 5.2h2.4l-5.25 6 6.18 8.16h-4.83l-3.79-4.95-4.33 4.95H4.57l5.62-6.42L4.26 5.2h4.95l3.42 4.53L16.6 5.2Zm-.84 12.72h1.33L8.5 6.56H7.08l8.68 11.36Z"
              fill="currentColor"
            />
          </svg>
        );
      case 'youtube':
        return (
          <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
            <rect x="3" y="6" width="18" height="12" rx="3.8" fill="none" stroke="currentColor" strokeWidth="1.9" />
            <path d="M10.3 9.4 15.2 12l-4.9 2.6V9.4Z" fill="currentColor" />
          </svg>
        );
      case 'telegram':
        return (
          <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              d="M19.4 5.9 4.6 11.6c-1 .4-1 .97-.18 1.22l3.8 1.19 8.78-5.53c.42-.25.8-.11.49.17l-7.11 6.41-.27 3.93c.39 0 .56-.18.78-.39l1.88-1.82 3.9 2.88c.71.39 1.23.2 1.41-.66l2.55-12.01c.27-1.05-.39-1.53-1.23-1.09Z"
              fill="currentColor"
            />
          </svg>
        );
      case 'snapchat':
        return (
          <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              d="M12 5.2c2.1 0 3.55 1.44 3.55 3.65 0 .46-.06.97-.14 1.39.32.13.79.02 1.14.21.27.14.38.42.25.67-.15.3-.6.46-1.09.58-.14.03-.18.14-.13.27.53 1.12 1.6 1.94 2.8 2.25.29.07.44.32.36.58-.08.25-.4.45-.86.54-.53.12-1.02.28-1.21.67-.12.26-.29.41-.54.41-.37 0-.75-.21-1.33-.21-.56 0-.95.39-1.57.78-.38.23-.79.36-1.23.36s-.85-.13-1.23-.36c-.62-.39-1.01-.78-1.57-.78-.58 0-.96.21-1.33.21-.25 0-.42-.15-.54-.41-.19-.39-.68-.55-1.21-.67-.46-.09-.78-.29-.86-.54-.08-.26.07-.51.36-.58 1.2-.31 2.27-1.13 2.8-2.25.05-.13.01-.24-.13-.27-.49-.12-.94-.28-1.09-.58-.13-.25-.02-.53.25-.67.35-.19.82-.08 1.14-.21-.08-.42-.14-.93-.14-1.39C8.45 6.64 9.9 5.2 12 5.2Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        );
      case 'pinterest':
        return (
          <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              d="M12.26 4.8c-3.83 0-5.95 2.56-5.95 5.33 0 1.3.7 2.9 1.82 3.42.17.07.26.04.3-.12.04-.12.19-.78.26-1.08.02-.1.01-.18-.06-.26-.37-.44-.67-1.27-.67-2.04 0-1.97 1.49-3.86 4.03-3.86 2.2 0 3.73 1.49 3.73 3.62 0 2.41-1.22 4.09-2.81 4.09-.88 0-1.54-.72-1.33-1.61.25-1.07.74-2.22.74-2.99 0-.68-.37-1.26-1.14-1.26-.9 0-1.63.94-1.63 2.18 0 .79.26 1.33.26 1.33l-1.09 4.61c-.26 1.12-.04 2.48-.01 2.62.01.07.1.1.14.04.07-.1.92-1.14 1.21-2.2.1-.35.5-1.96.5-1.96.26.5 1.03.94 1.85.94 2.42 0 4.18-2.23 4.18-5 0-2.65-2.16-4.57-5.5-4.57Z"
              fill="currentColor"
            />
          </svg>
        );
      default:
        return <Globe size={size} className={className} aria-hidden="true" />;
    }
  }
  switch (platform) {
    case 'instagram':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ss-ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FD5949" />
              <stop offset="45%" stopColor="#D6249F" />
              <stop offset="100%" stopColor="#285AEB" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill={isTile ? '#E1306C' : 'url(#ss-ig-grad)'} />
          <rect x="6" y="6" width="12" height="12" rx="3.5" fill="none" stroke="#FFFFFF" strokeWidth="1.7" />
          <circle cx="12" cy="12" r="2.9" fill="none" stroke="#FFFFFF" strokeWidth="1.7" />
          <circle cx="15.9" cy="8.1" r="1" fill="#FFFFFF" />
        </svg>
      );

    case 'facebook':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          {isTile ? (
            <>
              <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#1877F2" />
              <circle cx="12" cy="12" r="6.5" fill="#FFFFFF" />
              <path
                d="M13 18.4v-4.5h1.5l.23-1.75H13v-1.12c0-.51.14-.85.87-.85h.93V8.62c-.16-.02-.71-.07-1.35-.07-1.34 0-2.25.82-2.25 2.32v1.28H9.7v1.75h1.5v4.5H13Z"
                fill="#1877F2"
              />
            </>
          ) : (
            <>
              <circle cx="12" cy="12" r="10" fill="#1877F2" />
              <path
                d="M13.5 19.8v-6.9h2.3l.35-2.7H13.5V8.48c0-.78.22-1.31 1.34-1.31h1.43V4.75c-.25-.03-1.1-.11-2.08-.11-2.06 0-3.47 1.26-3.47 3.57v1.99H8.4v2.7h2.32v6.9h2.78Z"
                fill="#FFFFFF"
              />
            </>
          )}
        </svg>
      );

    case 'whatsapp':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          {isTile ? (
            <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#25D366" />
          ) : (
            <circle cx="12" cy="12" r="10" fill="#25D366" />
          )}
          <path
            d="M12 5.75a6.2 6.2 0 0 0-5.32 9.38l-.68 2.49 2.55-.67A6.2 6.2 0 1 0 12 5.75Zm3.44 8.79c-.15.42-.86.8-1.2.85-.31.05-.7.07-1.13-.07-.26-.08-.6-.2-1.03-.38-1.81-.78-2.99-2.61-3.08-2.73-.09-.12-.74-.98-.74-1.87 0-.89.47-1.33.63-1.51.17-.18.37-.22.49-.22h.35c.11 0 .26-.04.41.31.15.36.51 1.25.56 1.34.05.09.08.2.02.32-.06.12-.09.2-.18.3-.09.1-.19.23-.27.31-.09.09-.18.19-.08.37.1.18.46.76.99 1.23.68.61 1.26.8 1.44.89.18.09.29.08.39-.05.11-.12.45-.53.57-.71.12-.18.24-.15.41-.09.17.06 1.07.5 1.25.59.18.09.3.14.35.22.05.08.05.47-.1.89Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'linkedin':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#0A66C2" />
          <circle cx="7.3" cy="7.6" r="1.35" fill="#FFFFFF" />
          <rect x="6.1" y="10.1" width="2.4" height="7.9" rx="0.4" fill="#FFFFFF" />
          <path
            d="M10.4 10.1h2.3v1.08h.03c.32-.61 1.1-1.25 2.27-1.25 2.43 0 2.88 1.6 2.88 3.68V18h-2.4v-3.9c0-.93-.02-2.13-1.3-2.13-1.3 0-1.5 1.02-1.5 2.06V18h-2.28v-7.9Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'x':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#000000" />
          <path
            d="M15.86 6.2h2.06l-4.5 5.14 5.29 6.99h-4.14l-3.24-4.24-3.71 4.24H5.56l4.81-5.5L5.3 6.2h4.24l2.93 3.88L15.86 6.2Zm-.72 10.9h1.14L8.92 7.36H7.7l7.44 9.74Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'youtube':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          {isTile ? (
            <>
              <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#FF0000" />
              <rect x="5.2" y="7.2" width="13.6" height="9.6" rx="2.8" fill="#FFFFFF" />
              <path d="M10.7 9.9 14.3 12l-3.6 2.1V9.9Z" fill="#FF0000" />
            </>
          ) : (
            <>
              <rect x="2" y="4.5" width="20" height="15" rx="4.5" fill="#FF0000" />
              <path d="M10.1 9.15 15.6 12l-5.5 2.85V9.15Z" fill="#FFFFFF" />
            </>
          )}
        </svg>
      );

    case 'telegram':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          {isTile ? (
            <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#26A5E4" />
          ) : (
            <circle cx="12" cy="12" r="10" fill="#26A5E4" />
          )}
          <path
            d="M16.95 7.45 6.4 11.52c-.72.29-.71.69-.13.87l2.71.85 6.27-3.95c.3-.18.57-.08.35.12l-5.08 4.58-.19 2.81c.28 0 .4-.13.56-.28l1.34-1.3 2.79 2.06c.51.28.88.14 1.01-.47l1.82-8.58c.19-.75-.28-1.09-.9-.78Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'snapchat':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#FFFC00" />
          <path
            d="M12 6.2c1.82 0 3.06 1.24 3.06 3.15 0 .4-.05.84-.12 1.2.28.11.68.02.98.18.23.12.33.36.22.58-.13.26-.52.4-.94.5-.12.03-.16.12-.11.23.46.97 1.38 1.67 2.41 1.94.25.06.38.28.31.5-.07.22-.34.39-.74.47-.46.1-.88.24-1.04.58-.1.22-.25.35-.47.35-.32 0-.65-.18-1.15-.18-.48 0-.82.34-1.35.67-.33.2-.68.31-1.06.31-.38 0-.73-.11-1.06-.31-.53-.33-.87-.67-1.35-.67-.5 0-.83.18-1.15.18-.22 0-.37-.13-.47-.35-.16-.34-.58-.48-1.04-.58-.4-.08-.67-.25-.74-.47-.07-.22.06-.44.31-.5 1.03-.27 1.95-.97 2.41-1.94.05-.11.01-.2-.11-.23-.42-.1-.81-.24-.94-.5-.11-.22-.01-.46.22-.58.3-.16.7-.07.98-.18-.07-.36-.12-.8-.12-1.2C8.94 7.44 10.18 6.2 12 6.2Z"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'pinterest':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          {isTile ? (
            <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#E60023" />
          ) : (
            <circle cx="12" cy="12" r="10" fill="#E60023" />
          )}
          <path
            d="M12.22 6.2c-3.19 0-4.96 2.13-4.96 4.44 0 1.08.58 2.42 1.52 2.85.14.06.22.03.25-.1.03-.1.16-.65.22-.9.02-.08.01-.15-.05-.22-.31-.37-.56-1.06-.56-1.7 0-1.64 1.24-3.22 3.36-3.22 1.83 0 3.11 1.24 3.11 3.02 0 2.01-1.02 3.41-2.34 3.41-.73 0-1.28-.6-1.11-1.34.21-.89.62-1.85.62-2.49 0-.57-.31-1.05-.95-1.05-.75 0-1.36.78-1.36 1.82 0 .66.22 1.11.22 1.11l-.91 3.84c-.22.93-.03 2.07-.01 2.18.01.06.08.08.12.03.06-.08.77-.95 1.01-1.83.08-.29.42-1.63.42-1.63.22.42.86.78 1.54.78 2.02 0 3.48-1.86 3.48-4.17 0-2.21-1.8-3.81-4.58-3.81Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    default:
      return <Globe size={size} className={className} aria-hidden="true" />;
  }
}

export function PlatformBadge({
  platform,
  compact = false,
}: {
  platform: SocialPlatform;
  compact?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--fg-ink)]">
      <PlatformIcon platform={platform} size={14} />
      {!compact && <span>{PLATFORM_LABELS[platform]}</span>}
    </span>
  );
}
