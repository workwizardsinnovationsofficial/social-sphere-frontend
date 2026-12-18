import { ArrowLeft, X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
  lightDismiss?: boolean;
  floatingCompact?: boolean;
  fullScreenMobile?: boolean;
  /** Optional handler that renders a back arrow in the header. */
  onBack?: () => void;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
  lightDismiss = true,
  floatingCompact = false,
  fullScreenMobile = false,
  onBack,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    const handleCancel = (e: Event) => {
      if (!lightDismiss) {
        e.preventDefault();
        return;
      }
      onClose();
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('cancel', handleCancel);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('cancel', handleCancel);
    };
  }, [onClose, lightDismiss]);

  // Fallback for browsers without native closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !lightDismiss || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const onDown = (e: PointerEvent) => {
      pressedOutsideRef.current = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutsideRef.current && isOutside(e)) {
        dialog.close();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [lightDismiss]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: lightDismiss ? 'any' : 'none' } as Record<string, string>)}
      className={`${
        floatingCompact
          ? 'w-[calc(100%-1.5rem)] max-h-[75dvh] overflow-hidden border border-[var(--border-strong)] md:translate-x-10 lg:translate-x-32'
          : fullScreenMobile
            ? 'm-0 h-dvh max-h-dvh w-screen max-w-none rounded-none sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:w-[calc(100%-2rem)] sm:rounded-2xl'
            : 'ss-sheet-mobile w-full sm:w-[calc(100%-2rem)] rounded-2xl'
      } ${!fullScreenMobile ? maxWidthClass : `sm:${maxWidthClass}`} bg-[var(--bg-canvas)] text-[var(--fg-ink)] shadow-2xl`}
    >
      {open && (
        <div
          className={`flex flex-col ${
            floatingCompact
              ? 'max-h-[75dvh]'
              : fullScreenMobile
                ? 'h-dvh sm:h-auto sm:max-h-[88dvh]'
                : 'max-h-[88dvh]'
          }`}
        >
          <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-2.5 sm:gap-4 sm:px-5 sm:py-3">
            <div className="flex min-w-0 items-start gap-2">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  aria-label="Go back"
                  className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)] sm:min-h-11 sm:min-w-11"
                >
                  <ArrowLeft size={16} className="sm:h-[18px] sm:w-[18px]" />
                </button>
              )}
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="text-base font-semibold tracking-tight text-[var(--fg-ink)] sm:text-lg"
                >
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-[var(--fg-muted)] sm:text-sm">{subtitle}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)] sm:min-h-11 sm:min-w-11"
            >
              <X size={16} className="sm:h-[18px] sm:w-[18px]" />
            </button>
          </div>
          <div className="overflow-y-auto px-4 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-5 sm:py-3.5">
            {children}
          </div>
        </div>
      )}
    </dialog>
  );
}
