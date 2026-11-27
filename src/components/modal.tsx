'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '@/lib/i18n-context';

/**
 * 모달 — sheet: 화면 아래에서 올라오는 시트(모바일), center: 가운데 창(PC).
 * 바깥 누르기 · Esc 로 닫히고, 열려 있는 동안 뒤 화면은 스크롤되지 않는다.
 */
export function Modal({
  open,
  onClose,
  label,
  variant,
  className = '',
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  variant: 'sheet' | 'center';
  className?: string;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const sheet = variant === 'sheet';
  return createPortal(
    <div
      className={`motion-modal fixed inset-0 z-50 flex justify-center bg-black/50 animate-[fade-in_.15s_ease-out] ${sheet ? 'items-end' : 'items-center p-6'}`}
      onClick={onClose}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onClick={event => event.stopPropagation()}
        className={`motion-modal relative flex flex-col overflow-hidden bg-paper outline-none ${
          sheet ? 'max-h-[82dvh] w-full rounded-t-2xl pb-[env(safe-area-inset-bottom)] animate-[sheet-up_.24s_ease-out]' : 'max-h-[88dvh] rounded-2xl animate-[modal-in_.16s_ease-out]'
        } ${className}`}
      >
        {sheet && <span aria-hidden className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-mist" />}
        {!sheet && (
          <button onClick={onClose} aria-label={t.feed.close} className="absolute right-3 top-3 z-10 grid size-8 place-items-center rounded-full bg-paper/90 text-ink-soft hover:text-ink">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
            </svg>
          </button>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}
