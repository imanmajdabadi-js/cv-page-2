'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { experienceStore } from '@/experience/store';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Visible heading; also the dialog's accessible name (aria-labelledby). */
  title: string;
  children: ReactNode;
  className?: string;
}

/**
 * Native <dialog> + showModal(): focus trap, Esc, inert background and return-focus are
 * handled by the browser. Sets experienceStore.inspecting while open.
 */
export function Dialog({ open, onClose, title, children, className }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const t = useTranslations('a11y');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    experienceStore.getState().set({ inspecting: true });
    return () => experienceStore.getState().set({ inspecting: false });
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      data-lenis-prevent
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // backdrop click
      }}
      className={
        className ??
        'bg-surface text-text border-line m-auto max-h-[85svh] w-[min(92vw,28rem)] overflow-auto rounded-2xl border p-6 backdrop:bg-black/60'
      }
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <p id={titleId} className="font-display text-lg">
          {title}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('closeDialog')}
          className="border-line rounded-full border px-3 py-1"
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>
      {children}
    </dialog>
  );
}
