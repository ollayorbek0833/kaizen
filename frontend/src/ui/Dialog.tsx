import { X } from 'lucide-react';
import { useEffect, useId, type FormEvent, type ReactNode } from 'react';
import { __ } from '../lib/i18n';
import { useFocusTrap } from './useFocusTrap';

interface DialogProps {
  title: string;
  onClose: () => void;
  /** When given, the body is a form and the primary button submits it. */
  onSubmit?: () => void | Promise<void>;
  submitLabel?: string;
  submitDisabled?: boolean;
  size?: 'md' | 'lg';
  children: ReactNode;
}

const SIZE = { md: 'max-w-lg', lg: 'max-w-3xl' };

export function Dialog({ title, onClose, onSubmit, submitLabel = __('Confirm'), submitDisabled = false, size = 'md', children }: DialogProps) {
  const titleId = useId();
  const ref = useFocusTrap<HTMLFormElement>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void onSubmit?.();
  };

  return (
    <div className="no-print fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-gray-950/45 p-4 pt-16" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} onSubmit={submit} className={`on-light w-full ${SIZE[size]} rounded-xl bg-white text-gray-900 shadow-xl outline-none`}>
        <header className="flex items-center justify-between border-b border-gray-200 py-3.5 pr-4 pl-6">
          <h2 id={titleId} className="text-lg font-bold tracking-[-0.01em]">{title}</h2>
          <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-900" aria-label={__('Close')}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>
        <div className="space-y-3.5 px-6 py-5">{children}</div>
        <footer className="flex gap-2 border-t border-gray-200 px-6 py-4">
          {onSubmit && <button className="btn" disabled={submitDisabled}>{submitLabel}</button>}
          <button type="button" className="btn-secondary" onClick={onClose}>{onSubmit ? __('Discard') : __('Close')}</button>
        </footer>
      </form>
    </div>
  );
}
