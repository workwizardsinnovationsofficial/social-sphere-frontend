export const INDIA_TIME_ZONE = 'Asia/Kolkata';

const LANGUAGE_TO_CODE: Record<string, string> = {
  English: 'en',
  Hindi: 'hi',
  Bengali: 'bn',
  Telugu: 'te',
  Marathi: 'mr',
  Tamil: 'ta',
  Urdu: 'ur',
  Gujarati: 'gu',
  Kannada: 'kn',
  Malayalam: 'ml',
  Odia: 'or',
  Punjabi: 'pa',
  Assamese: 'as',
  Maithili: 'mai',
  Sanskrit: 'sa',
  Konkani: 'kok',
  Nepali: 'ne',
  Manipuri: 'mni',
  Sindhi: 'sd',
  Dogri: 'doi',
  Kashmiri: 'ks',
  Bodo: 'brx',
  Santali: 'sat',
};

const CODE_TO_LANGUAGE: Record<string, string> = Object.fromEntries(
  Object.entries(LANGUAGE_TO_CODE).map(([name, code]) => [code.toLowerCase(), name]),
);

export function toBackendLanguageCode(displayLanguage?: string | null): string {
  if (!displayLanguage) return 'en';
  const trimmed = displayLanguage.trim();
  if (!trimmed) return 'en';
  if (LANGUAGE_TO_CODE[trimmed]) return LANGUAGE_TO_CODE[trimmed];
  const lower = trimmed.toLowerCase();
  if (CODE_TO_LANGUAGE[lower]) return lower;
  return trimmed.slice(0, 16);
}

export function toDisplayLanguageName(backendLanguage?: string | null): string {
  if (!backendLanguage) return 'English';
  const trimmed = backendLanguage.trim();
  if (!trimmed) return 'English';
  if (LANGUAGE_TO_CODE[trimmed]) return trimmed;
  return CODE_TO_LANGUAGE[trimmed.toLowerCase()] ?? trimmed;
}

const AI_VOICE_TO_BACKEND_TONE: Record<string, string> = {
  'Balanced & Clear': 'professional',
  'Bold & Direct': 'bold',
  'Warm & Community': 'friendly',
  'Executive & Analytical': 'analytical',
};

const BACKEND_TONE_TO_AI_VOICE = {
  professional: 'Balanced & Clear',
  balanced: 'Balanced & Clear',
  bold: 'Bold & Direct',
  direct: 'Bold & Direct',
  friendly: 'Warm & Community',
  warm: 'Warm & Community',
  casual: 'Warm & Community',
  analytical: 'Executive & Analytical',
  executive: 'Executive & Analytical',
} as const;

export type BrandVoiceLabel =
  | 'Balanced & Clear'
  | 'Bold & Direct'
  | 'Warm & Community'
  | 'Executive & Analytical';

export function toBackendAiTone(voice?: string | null): string {
  if (!voice) return 'professional';
  return AI_VOICE_TO_BACKEND_TONE[voice] ?? voice.trim().slice(0, 50);
}

export function toDisplayBrandVoice(tone?: string | null): BrandVoiceLabel {
  if (!tone) return 'Balanced & Clear';
  const key = tone.trim().toLowerCase() as keyof typeof BACKEND_TONE_TO_AI_VOICE;
  return BACKEND_TONE_TO_AI_VOICE[key] ?? 'Balanced & Clear';
}

function getIstParts(date: Date): Record<string, string> {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: INDIA_TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }
  return map;
}

/**
 * Formats an ISO timestamp strictly in IST (Asia/Kolkata):
 * - Date: DD/MM/YYYY
 * - Time: hh:mm AM/PM IST
 */
export function formatIstDate(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  const p = getIstParts(d);
  return `${p.day}/${p.month}/${p.year}`;
}

export function formatIstTime12h(isoString: string, includeSuffix = true): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: INDIA_TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(d);
  const h = parts.find((p) => p.type === 'hour')?.value ?? '12';
  const m = parts.find((p) => p.type === 'minute')?.value ?? '00';
  const period = (parts.find((p) => p.type === 'dayPeriod')?.value ?? 'AM').toUpperCase();
  return includeSuffix ? `${h}:${m} ${period} IST` : `${h}:${m} ${period}`;
}

export function formatIstDateTime(isoString: string, includeSuffix = true): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return `${formatIstDate(isoString)} • ${formatIstTime12h(isoString, includeSuffix)}`;
}

/**
 * Extract YYYY-MM-DD and HH:mm (24h for HTML input[type="date"]/input[type="time"]) in IST.
 */
export function toIstDateAndTimeInputs(isoString: string): { date: string; time: string } {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) {
    return { date: '', time: '09:00' };
  }
  const p = getIstParts(d);
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
  };
}

/**
 * Converts HTML YYYY-MM-DD and HH:mm interpreted explicitly in IST (+05:30) to UTC ISO string.
 * Independent of browser or server local timezone.
 */
export function istInputsToUtcIso(dateYmd: string, timeHm: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateYmd) || !/^\d{2}:\d{2}(:\d{2})?$/.test(timeHm)) {
    return null;
  }
  const normalizedTime = timeHm.length === 5 ? `${timeHm}:00` : timeHm;
  const dt = new Date(`${dateYmd}T${normalizedTime}+05:30`);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString();
}

/**
 * Returns IST calendar date key (YYYY-MM-DD) for grouping scheduled posts accurately on calendar cells.
 */
export function getIstYmdKey(isoOrDate: string | Date): string {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  const p = getIstParts(d);
  return `${p.year}-${p.month}-${p.day}`;
}

export function getTomorrowIstDateInput(): string {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return toIstDateAndTimeInputs(tomorrow.toISOString()).date;
}

export function getTodayIstDateInput(): string {
  return toIstDateAndTimeInputs(new Date().toISOString()).date;
}
