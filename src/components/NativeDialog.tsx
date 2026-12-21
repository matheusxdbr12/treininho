'use client';

import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface NativeDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

/**
 * Modal nativo <dialog> seguindo Modern Web Guidance (dialog + light-dismiss-a-dialog):
 * - Sem role="dialog" ou aria-modal redundantes
 * - closedby="any" com fallback de coordenadas no backdrop para Safari
 * - overscroll-behavior: contain no CSS (sem bloquear body)
 */
export function NativeDialog({ open, onClose, title, subtitle, children }: NativeDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    // Fallback obrigatório para navegadores sem suporte a HTMLDialogElement.closedBy
    let cleanupFallback: (() => void) | undefined;
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      closedby="any"
      className="w-full rounded-xl border border-[#27272F] bg-[#111114] text-zinc-100 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#222228] px-6 py-4">
        <div>
          <h1 id={titleId} className="font-display text-xl font-bold uppercase tracking-wide text-white">
            {title}
          </h1>
          {subtitle ? <p className="mt-0.5 text-xs text-zinc-400">{subtitle}</p> : null}
        </div>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Fechar janela"
          className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-[#1C1C22] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="max-h-[72vh] overflow-y-auto px-6 py-5">{children}</div>
    </dialog>
  );
}
