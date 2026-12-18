interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  ariaLabel?: string;
  description?: string;
  disabled?: boolean;
  id?: string;
  activeClassName?: string;
  /** Inline brand colour applied to the track when checked. */
  activeColor?: string;
  /** Extra classes for the knob (e.g. a light knob on a dark brand colour). */
  knobClassName?: string;
}

export function Switch({
  checked,
  onChange,
  label,
  ariaLabel,
  description,
  disabled = false,
  id,
  activeClassName,
  activeColor,
  knobClassName,
}: SwitchProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      {label || description ? (
        <div className="min-w-0">
          {label && (
            <label htmlFor={id} className="block text-sm font-medium text-[var(--fg-ink)]">
              {label}
            </label>
          )}
          {description && <p className="text-xs text-[var(--fg-muted)]">{description}</p>}
        </div>
      ) : null}
      <button
        id={id}
        type="button"
        role="switch"
        aria-label={ariaLabel || label || undefined}
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        style={
          checked && activeColor
            ? { backgroundColor: activeColor, borderColor: activeColor }
            : undefined
        }
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
          disabled ? 'cursor-not-allowed opacity-45' : ''
        } ${
          checked
            ? activeClassName ?? (activeColor ? '' : 'border-[var(--accent)] bg-[var(--accent)]')
            : 'border-[var(--border-strong)] bg-[var(--surface-muted)]'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full transition-transform ${
            checked
              ? `translate-x-6 ${knobClassName ?? 'bg-[#1B1B1B]'}`
              : 'translate-x-1 bg-[var(--fg-ink)]'
          }`}
        />
      </button>
    </div>
  );
}
