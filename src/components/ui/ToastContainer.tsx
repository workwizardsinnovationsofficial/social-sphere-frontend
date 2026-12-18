import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToastStore } from '../../store/toastStore';

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed top-2.5 right-2.5 z-[100] flex w-auto max-w-[220px] flex-col gap-1.5 sm:top-4 sm:right-4 sm:max-w-[245px]"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'warning'
              ? AlertTriangle
              : toast.variant === 'error'
                ? XCircle
                : Info;

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2 rounded-3xl border px-3 py-1.5 shadow-md sm:px-3 sm:py-2 ${
              toast.closing ? 'ss-toast-exit' : 'ss-toast-enter'
            } ${
              toast.variant === 'success'
                ? 'border-[var(--accent)] bg-[var(--bg-canvas)] text-[var(--fg-ink)]'
                : toast.variant === 'error'
                  ? 'border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-ink)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-ink)]'
            }`}
          >
            <Icon
              size={14}
              className={`mt-0.5 shrink-0 ${
                toast.variant === 'success' ? 'text-[var(--accent)]' : 'text-[var(--fg-ink)]'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold leading-tight text-[var(--fg-ink)]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-[10px] leading-snug text-[var(--fg-muted)]">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg-ink)]"
            >
              <X size={12} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
