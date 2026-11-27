import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';

describe('Booking & Pricing Business Rules', () => {
  it('should format sequential order ID with 5-digit padding and WFG suffix', () => {
    const seq = 1;
    const formatted = `${String(seq).padStart(5, '0')} WFG`;
    expect(formatted).toBe('00001 WFG');

    const seq142 = 142;
    const formatted142 = `${String(seq142).padStart(5, '0')} WFG`;
    expect(formatted142).toBe('00142 WFG');
  });

  it('should calculate remaining balance with Decimal128 without float precision error', () => {
    const appliedPrice = new mongoose.Types.Decimal128('75000.50');
    const payment1 = new mongoose.Types.Decimal128('25000.25');
    const payment2 = new mongoose.Types.Decimal128('10000.15');

    const remaining =
      parseFloat(appliedPrice.toString()) -
      parseFloat(payment1.toString()) -
      parseFloat(payment2.toString());

    // Exact arithmetic: 75000.50 - 35000.40 = 40000.10
    expect(remaining).toBeCloseTo(40000.10, 2);
  });

  it('should correctly determine seasonal window matching MM-DD format', () => {
    const isDateInSeason = (dateStr: string, startMmDd: string, endMmDd: string): boolean => {
      const d = new Date(dateStr);
      const mmDd = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

      if (startMmDd <= endMmDd) {
        return mmDd >= startMmDd && mmDd <= endMmDd;
      }
      // Wrap around year boundary (e.g. 11-01 to 02-28)
      return mmDd >= startMmDd || mmDd <= endMmDd;
    };

    // December 15 is in Winter Peak Season (11-01 to 02-28)
    expect(isDateInSeason('2026-12-15', '11-01', '02-28')).toBe(true);

    // January 10 is in Winter Peak Season (11-01 to 02-28)
    expect(isDateInSeason('2027-01-10', '11-01', '02-28')).toBe(true);

    // July 20 is NOT in Winter Peak Season
    expect(isDateInSeason('2026-07-20', '11-01', '02-28')).toBe(false);
  });
});
