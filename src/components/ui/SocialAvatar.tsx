import { useState, type ReactNode } from 'react';

interface SocialAvatarProps {
  src?: string | null;
  alt?: string;
  className?: string;
  fallback: ReactNode;
}

/**
 * Renders an external social/user avatar with `no-referrer` (preventing Google/Meta CDN
 * referer blocks on localhost) and automatic fallback to initials/icon if loading fails.
 */
export function SocialAvatar({
  src,
  alt = '',
  className = 'h-9 w-9 shrink-0 rounded-full object-cover',
  fallback,
}: SocialAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const cleanSrc = src?.trim() || null;

  if (!cleanSrc || failedSrc === cleanSrc) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={cleanSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(cleanSrc)}
      className={className}
    />
  );
}
