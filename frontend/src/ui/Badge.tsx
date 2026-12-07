import type { ReactNode } from 'react';

export type Tone = 'gray' | 'blue' | 'green' | 'yellow' | 'red' | 'purple';

const TONE: Record<Tone, string> = {
  gray: 'bg-white text-gray-700 ring-1 ring-gray-300 ring-inset',
  blue: 'bg-info-bg text-info',
  green: 'bg-ok-bg text-ok',
  yellow: 'bg-warn-bg text-warn',
  red: 'bg-bad-bg text-bad',
  purple: 'bg-brand-light text-brand',
};

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold whitespace-nowrap ${TONE[tone]}`}>{children}</span>;
}

/** The state of a record (paid, cancelled) as a tag at the top right of its sheet, below the related-records strip. */
export function Ribbon({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <div className={`pointer-events-none absolute top-[4.25rem] right-6 rounded-md px-3 py-1 text-[13px] font-bold sm:right-10 ${TONE[tone]}`}>{children}</div>;
}
