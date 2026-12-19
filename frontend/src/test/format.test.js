import { describe, expect, it } from 'vitest';
import { formatCurrency, formatDate } from '../utils/format';

describe('format helpers', () => {
  it('formats INR currency properly by default', () => {
    expect(formatCurrency(12345.5)).toContain('12,345.50');
    expect(formatCurrency(12345.5)).toContain('₹');
  });

  it('supports USD formatting when requested', () => {
    const out = formatCurrency(99.5, 'USD');
    expect(out).toContain('$');
    expect(out).toContain('99.50');
  });

  it('handles non-numeric inputs safely', () => {
    expect(formatCurrency('not-a-number')).toContain('0.00');
  });

  it('formats ISO date strings cleanly', () => {
    const out = formatDate('2026-12-19');
    expect(out).toMatch(/19/);
    expect(out).toMatch(/2026/);
  });
});
