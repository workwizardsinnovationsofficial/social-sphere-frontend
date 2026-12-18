import { formatIstDate, formatIstDateTime, INDIA_TIME_ZONE } from './istTime';

export function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString();
}

export function formatDateByPreference(
  isoString: string,
  dateFormat: 'MMM dd, yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd' = 'dd/MM/yyyy',
  withTime = false,
): string {
  try {
    const parsed = new Date(isoString);
    if (Number.isNaN(parsed.getTime())) return isoString;

    if (dateFormat === 'yyyy-MM-dd') {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: INDIA_TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(parsed);
      const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
      const base = `${get('year')}-${get('month')}-${get('day')}`;
      return withTime ? formatIstDateTime(isoString).replace(/^\d{2}\/\d{2}\/\d{4}/, base) : base;
    }

    if (dateFormat === 'MMM dd, yyyy') {
      const base = new Intl.DateTimeFormat('en-US', {
        timeZone: INDIA_TIME_ZONE,
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }).format(parsed);
      return withTime ? formatIstDateTime(isoString).replace(/^\d{2}\/\d{2}\/\d{4}/, base) : base;
    }

    return withTime ? formatIstDateTime(isoString) : formatIstDate(isoString);
  } catch {
    return isoString;
  }
}

export function formatRelativeTime(isoString: string): string {
  try {
    const target = new Date(isoString).getTime();
    if (Number.isNaN(target)) return 'just now';
    const diffSec = Math.round((Date.now() - target) / 1000);
    if (Math.abs(diffSec) < 45) return 'just now';
    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    const diffMin = Math.round(diffSec / 60);
    if (Math.abs(diffMin) < 60) return rtf.format(-diffMin, 'minute');
    const diffHours = Math.round(diffMin / 60);
    if (Math.abs(diffHours) < 24) return rtf.format(-diffHours, 'hour');
    const diffDays = Math.round(diffHours / 24);
    return rtf.format(-diffDays, 'day');
  } catch {
    return 'just now';
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
