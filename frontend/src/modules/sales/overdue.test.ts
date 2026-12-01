import { afterEach, describe, expect, it, vi } from 'vitest';
import { daysLate, lateLabel } from './overdue';
import type { Invoice } from './types';

describe('daysLate', () => {
  it('counts whole days past the due date', () => {
    expect(daysLate('2026-10-28', '2026-12-01')).toBe(34);
  });

  it('is zero on the due date and before it', () => {
    expect(daysLate('2026-12-01', '2026-12-01')).toBe(0);
    expect(daysLate('2026-12-28', '2026-12-01')).toBe(0);
  });

  it('is not thrown off by a clock change inside the range', () => {
    expect(daysLate('2026-03-01', '2026-04-01')).toBe(31);
  });
});

describe('lateLabel', () => {
  afterEach(() => vi.useRealTimers());

  it('uses the singular for one day', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 1, 12));
    expect(lateLabel({ dueDate: '2026-11-30' } as Invoice)).toBe('1 day late');
    expect(lateLabel({ dueDate: '2026-10-28' } as Invoice)).toBe('34 days late');
  });
});
