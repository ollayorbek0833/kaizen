import { describe, expect, it } from 'vitest';
import { compact, longDate } from './format';

describe('longDate', () => {
  it('spells out the weekday and month', () => {
    expect(longDate('2026-12-01')).toBe('Tuesday, 1 December 2026');
  });
});

describe('compact', () => {
  it('leaves small numbers alone', () => {
    expect(compact(0)).toBe('0');
    expect(compact(950)).toBe('950');
  });

  it('shortens thousands and millions', () => {
    expect(compact(40_000)).toBe('40K');
    expect(compact(2_500)).toBe('2.5K');
    expect(compact(1_500_000)).toBe('1.5M');
    expect(compact(160_000_000)).toBe('160M');
  });

  it('keeps the sign', () => {
    expect(compact(-2_000_000)).toBe('-2M');
  });
});
