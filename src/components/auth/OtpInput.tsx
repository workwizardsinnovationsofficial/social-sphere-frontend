import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: boolean;
  autoFocus?: boolean;
  idPrefix?: string;
}

export function OtpInput({
  value,
  onChange,
  disabled = false,
  error = false,
  autoFocus = true,
  idPrefix = 'otp-digit',
}: OtpInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '');

  const focusIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(5, idx));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const setDigitAt = (idx: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[idx] = '';
      onChange(next.join(''));
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      for (let offset = 0; offset < cleaned.length && idx + offset < 6; offset += 1) {
        next[idx + offset] = cleaned[offset];
      }
      onChange(next.join(''));
      focusIndex(Math.min(5, idx + cleaned.length));
      return;
    }

    const next = [...digits];
    next[idx] = cleaned;
    onChange(next.join(''));
    if (idx < 5) {
      focusIndex(idx + 1);
    }
  };

  const handleKeyDown = (idx: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (digits[idx]) {
        const next = [...digits];
        next[idx] = '';
        onChange(next.join(''));
      } else if (idx > 0) {
        const next = [...digits];
        next[idx - 1] = '';
        onChange(next.join(''));
        focusIndex(idx - 1);
      }
      return;
    }
    if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      focusIndex(idx - 1);
      return;
    }
    if (e.key === 'ArrowRight' && idx < 5) {
      e.preventDefault();
      focusIndex(idx + 1);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    focusIndex(Math.min(5, pasted.length - 1));
  };

  return (
    <div role="group" aria-label="6-digit verification code" className="grid grid-cols-6 gap-2 sm:gap-2.5">
      {digits.map((digit, idx) => (
        <input
          key={idx}
          id={`${idPrefix}-${idx}`}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          autoFocus={autoFocus && idx === 0}
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${idx + 1} of 6`}
          disabled={disabled}
          value={digit}
          onChange={(e) => setDigitAt(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={`h-12 w-full rounded-xl border bg-[var(--surface-card)] text-center font-mono text-lg font-bold tracking-wider text-[var(--fg-ink)] transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:h-13 sm:text-xl ${
            error ? 'border-rose-500/80' : 'border-[var(--border-strong)]'
          }`}
        />
      ))}
    </div>
  );
}
