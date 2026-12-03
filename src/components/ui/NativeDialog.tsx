import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface NativeDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  closeOnBackdrop?: boolean;
}

export function NativeDialog({
  open,
  onClose,
  title,
  children,
  closeOnBackdrop = true,
}: NativeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  const isPointerOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const el = dialogRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => {
        onClose();
      }}
      onPointerDown={(e) => {
        if (closeOnBackdrop) {
          pressedOutsideRef.current = isPointerOutside(e);
        }
      }}
      onPointerUp={(e) => {
        if (closeOnBackdrop && pressedOutsideRef.current && isPointerOutside(e)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
    >
      <div className="med-card rounded-[22px] p-5 shadow-2xl max-h-[86dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h1
            id={titleId}
            className="text-lg font-bold tracking-tight text-[var(--text-primary)]"
          >
            {title}
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Tutup ${title}`}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[var(--bg-card-muted)] text-[var(--text-secondary)] hover:opacity-80 transition"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
