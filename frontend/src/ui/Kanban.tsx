import type { ReactNode } from 'react';
import { __ } from '../lib/i18n';
import { initials } from '../lib/format';

export function KanbanGrid<T>({ rows, rowKey, renderCard, onOpen }: { rows: readonly T[]; rowKey: (row: T) => string | number; renderCard: (row: T) => ReactNode; onOpen?: (row: T) => void }) {
  if (rows.length === 0) return <p className="p-8 text-center text-gray-500">{__('No records found')}</p>;
  return (
    <div className="grid gap-3 px-4 pb-10 sm:grid-cols-2 lg:grid-cols-3 lg:px-9 xl:grid-cols-4">
      {rows.map((row) => (
        <div
          key={rowKey(row)}
          role={onOpen ? 'button' : undefined}
          tabIndex={onOpen ? 0 : undefined}
          onClick={onOpen ? () => onOpen(row) : undefined}
          onKeyDown={onOpen ? (e) => e.key === 'Enter' && onOpen(row) : undefined}
          className={`rounded-card border border-gray-300 bg-white p-4 ${onOpen ? 'cursor-pointer transition-colors hover:border-brand' : ''}`}
        >
          {renderCard(row)}
        </div>
      ))}
    </div>
  );
}

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const dims = { sm: 'h-6 w-6 rounded-md text-[10px]', md: 'h-10 w-10 rounded-lg text-sm', lg: 'h-16 w-16 rounded-card text-xl' }[size];
  return <span className={`inline-flex shrink-0 items-center justify-center bg-brand-light font-bold text-brand ${dims}`} aria-hidden="true">{initials(name) || '?'}</span>;
}
