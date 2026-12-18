import { useMemo, useState } from 'react';
import { Globe, Lock } from 'lucide-react';
import type { SocialPlatform } from '../../types';
import { PLATFORM_LABELS, PlatformIcon } from '../ui/PlatformIcon';
import { SocialAvatar } from '../ui/SocialAvatar';

interface TextPostPreviewCardProps {
  platform: SocialPlatform;
  accountDisplayName?: string | null;
  accountUsername?: string | null;
  accountProfileImageUrl?: string | null;
  caption: string;
  publishedDateIst?: string | null;
  publishedTimeIst?: string | null;
  visibility?: string | null;
  contentTypeLabel?: string;
  compact?: boolean;
  collapseLength?: number;
}

const URL_REGEX = /(https?:\/\/[^\s]+)/g;
const TOKEN_REGEX = /(#[A-Za-z0-9_]+|@[A-Za-z0-9_.-]+)/g;

function renderRichLineSegments(line: string, lineIdx: number) {
  const urlParts = line.split(URL_REGEX);
  return urlParts.map((part, uIdx) => {
    if (/^https?:\/\/[^\s]+$/.test(part)) {
      return (
        <a
          key={`${lineIdx}-u-${uIdx}`}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[var(--accent)] underline-offset-2 hover:underline"
        >
          {part}
        </a>
      );
    }
    const tokenParts = part.split(TOKEN_REGEX);
    return tokenParts.map((tok, tIdx) => {
      if (tok.startsWith('#') || tok.startsWith('@')) {
        return (
          <span key={`${lineIdx}-t-${uIdx}-${tIdx}`} className="font-medium text-[var(--accent)]">
            {tok}
          </span>
        );
      }
      return <span key={`${lineIdx}-p-${uIdx}-${tIdx}`}>{tok}</span>;
    });
  });
}

function formatVisibilityLabel(raw?: string | null): string | null {
  if (!raw) return null;
  const normalized = raw.trim().toUpperCase();
  if (!normalized) return null;
  if (normalized === 'CONNECTIONS') return 'Connections';
  if (normalized === 'PUBLIC') return 'Public';
  if (normalized === 'PRIVATE' || normalized === 'ONLY_ME') return 'Private';
  if (normalized === 'UNLISTED') return 'Unlisted';
  return normalized.charAt(0) + normalized.slice(1).toLowerCase().replace(/_/g, ' ');
}

export function TextPostPreviewCard({
  platform,
  accountDisplayName,
  accountUsername,
  accountProfileImageUrl,
  caption,
  publishedDateIst,
  publishedTimeIst,
  visibility,
  contentTypeLabel = 'Text Post',
  compact = false,
  collapseLength,
}: TextPostPreviewCardProps) {
  const [expanded, setExpanded] = useState(false);
  const threshold = collapseLength ?? (compact ? 220 : 420);
  const trimmedCaption = caption.trim();
  const lineCount = useMemo(() => (trimmedCaption ? trimmedCaption.split('\n').length : 0), [trimmedCaption]);
  const isLong = trimmedCaption.length > threshold || lineCount > (compact ? 4 : 7);

  const displayedText = useMemo(() => {
    if (!trimmedCaption) return '';
    if (!isLong || expanded) return trimmedCaption;
    const lines = trimmedCaption.split('\n');
    const maxLines = compact ? 4 : 7;
    let candidate = lines.slice(0, maxLines).join('\n');
    if (candidate.length > threshold) {
      candidate = `${candidate.slice(0, threshold).trimEnd()}...`;
    } else if (lines.length > maxLines) {
      candidate = `${candidate.trimEnd()}...`;
    }
    return candidate;
  }, [trimmedCaption, isLong, expanded, compact, threshold]);

  const cleanHandle = accountUsername ? `@${accountUsername.replace(/^@/, '')}` : null;
  const titleName = accountDisplayName || cleanHandle || PLATFORM_LABELS[platform] || platform;
  const visibilityLabel = formatVisibilityLabel(visibility);
  const isPrivateVisibility = visibilityLabel === 'Private';
  const lines = displayedText.split('\n');

  const isMessagingBubble = platform === 'whatsapp' || platform === 'telegram';

  return (
    <div
      className={`rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      {/* Platform Account Header */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <SocialAvatar
            src={accountProfileImageUrl}
            alt={titleName}
            className={`${
              compact ? 'h-8 w-8' : 'h-10 w-10'
            } shrink-0 rounded-full border border-[var(--border-subtle)] object-cover`}
            fallback={
              <span
                className={`inline-flex ${
                  compact ? 'h-8 w-8' : 'h-10 w-10'
                } shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-muted)]`}
              >
                <PlatformIcon platform={platform} size={compact ? 14 : 17} />
              </span>
            }
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-xs font-bold text-[var(--fg-ink)] sm:text-[13px]">
                {titleName}
              </span>
              {cleanHandle && titleName.toLowerCase() !== cleanHandle.toLowerCase() && (
                <span className="truncate text-[11px] text-[var(--fg-muted)]">{cleanHandle}</span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--fg-muted)]">
              {publishedDateIst && publishedTimeIst && (
                <span>
                  {publishedDateIst} · {publishedTimeIst}
                </span>
              )}
              {visibilityLabel && (
                <span className="inline-flex items-center gap-0.5 rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--fg-muted)]">
                  {isPrivateVisibility ? <Lock size={9} /> : <Globe size={9} />}
                  {visibilityLabel}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--fg-muted)]">
            <PlatformIcon platform={platform} size={11} />
            <span>{contentTypeLabel}</span>
          </span>
        </div>
      </div>

      {/* Text Body */}
      <div
        className={`mt-3 ${
          isMessagingBubble
            ? 'rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] px-3 py-2.5'
            : ''
        }`}
      >
        {trimmedCaption ? (
          <div
            className={`whitespace-pre-wrap break-words leading-relaxed text-[var(--fg-ink)] ${
              compact ? 'text-xs' : 'text-[13px] sm:text-sm'
            }`}
          >
            {lines.map((line, idx) => (
              <span key={idx}>
                {renderRichLineSegments(line, idx)}
                {idx < lines.length - 1 ? '\n' : null}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs italic text-[var(--fg-muted)]">No text content recorded.</p>
        )}

        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="mt-2 text-[11px] font-semibold text-[var(--accent)] hover:underline"
          >
            {expanded ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>
    </div>
  );
}
