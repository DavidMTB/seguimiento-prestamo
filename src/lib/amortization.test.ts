import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LOAN_CONFIG,
  computeLoanSummary,
  generateAmortizationSchedule,
  getInstallmentMathBreakdown,
  recalculateInstallmentStatuses,
  round2,
  simulateExtraPayment,
} from './amortization';

const VERIFIED_DATASET = [
  { number: 1, initialDebt: 6000.0, interest: 300.0, capital: 200.0, totalInstallment: 500.0 },
  { number: 2, initialDebt: 5800.0, interest: 290.0, capital: 210.0, totalInstallment: 500.0 },
  { number: 3, initialDebt: 5590.0, interest: 279.5, capital: 220.5, totalInstallment: 500.0 },
  { number: 4, initialDebt: 5369.5, interest: 268.48, capital: 231.52, totalInstallment: 500.0 },
  { number: 5, initialDebt: 5137.98, interest: 256.9, capital: 243.1, totalInstallment: 500.0 },
  { number: 6, initialDebt: 4894.88, interest: 244.74, capital: 255.26, totalInstallment: 500.0 },
  { number: 7, initialDebt: 4639.62, interest: 231.98, capital: 268.02, totalInstallment: 500.0 },
  { number: 8, initialDebt: 4371.6, interest: 218.58, capital: 281.42, totalInstallment: 500.0 },
  { number: 9, initialDebt: 4090.18, interest: 204.51, capital: 295.49, totalInstallment: 500.0 },
  { number: 10, initialDebt: 3794.69, interest: 189.73, capital: 310.27, totalInstallment: 500.0 },
  { number: 11, initialDebt: 3484.42, interest: 174.22, capital: 325.78, totalInstallment: 500.0 },
  { number: 12, initialDebt: 3158.64, interest: 157.93, capital: 342.07, totalInstallment: 500.0 },
  { number: 13, initialDebt: 2816.57, interest: 140.83, capital: 359.17, totalInstallment: 500.0 },
  { number: 14, initialDebt: 2457.4, interest: 122.87, capital: 377.13, totalInstallment: 500.0 },
  { number: 15, initialDebt: 2080.27, interest: 104.01, capital: 395.99, totalInstallment: 500.0 },
  { number: 16, initialDebt: 1684.28, interest: 84.21, capital: 415.79, totalInstallment: 500.0 },
  { number: 17, initialDebt: 1268.49, interest: 63.42, capital: 436.58, totalInstallment: 500.0 },
  { number: 18, initialDebt: 831.91, interest: 41.6, capital: 458.4, totalInstallment: 500.0 },
  { number: 19, initialDebt: 373.51, interest: 18.68, capital: 373.51, totalInstallment: 392.19 },
];

describe('Amortization Engine (French Fixed-Installment Method)', () => {
  it('generates the exact 19 verified installments matching the specification', () => {
    const schedule = generateAmortizationSchedule(6000, 0.05, 500);
    expect(schedule).toHaveLength(19);

    schedule.forEach((row, index) => {
      const expected = VERIFIED_DATASET[index];
      expect(row.number).toBe(expected.number);
      expect(row.initialDebt).toBe(expected.initialDebt);
      expect(row.interest).toBe(expected.interest);
      expect(row.capital).toBe(expected.capital);
      expect(row.totalInstallment).toBe(expected.totalInstallment);
      expect(row.status).toBe(index === 0 ? 'NEXT' : 'PENDING');
    });
  });

  it('produces exact totals: capital 6,000.00, interest 3,392.19, total return 9,392.19', () => {
    const schedule = generateAmortizationSchedule();
    const sumCapital = round2(schedule.reduce((sum, r) => sum + r.capital, 0));
    const sumInterest = round2(schedule.reduce((sum, r) => sum + r.interest, 0));
    const sumTotal = round2(schedule.reduce((sum, r) => sum + r.totalInstallment, 0));

    expect(sumCapital).toBe(6000.0);
    expect(sumInterest).toBe(3392.19);
    expect(sumTotal).toBe(9392.19);
  });

  it('recalculates statuses and KPIs dynamically as payments are recorded', () => {
    const schedule = generateAmortizationSchedule();
    schedule[0].status = 'PAID';
    schedule[0].paidDate = '2026-12-01';
    schedule[1].status = 'PAID';
    schedule[1].paidDate = '2026-12-15';

    const normalized = recalculateInstallmentStatuses(schedule);
    expect(normalized[0].status).toBe('PAID');
    expect(normalized[1].status).toBe('PAID');
    expect(normalized[2].status).toBe('NEXT');
    expect(normalized[3].status).toBe('PENDING');

    const summary = computeLoanSummary(normalized, DEFAULT_LOAN_CONFIG);
    expect(summary.paidInstallmentsCount).toBe(2);
    expect(summary.recoveredCapital).toBe(410.0);
    expect(summary.pendingBalance).toBe(5590.0);
    expect(summary.nextInstallment?.number).toBe(3);
    expect(summary.progressPercentage).toBe(round2((410 / 6000) * 100));
  });

  it('handles full payoff cleanly with zero pending balance', () => {
    const schedule = generateAmortizationSchedule().map((row) => ({
      ...row,
      status: 'PAID' as const,
      paidDate: '2026-12-16',
    }));

    const summary = computeLoanSummary(schedule, DEFAULT_LOAN_CONFIG);
    expect(summary.paidInstallmentsCount).toBe(19);
    expect(summary.recoveredCapital).toBe(6000.0);
    expect(summary.pendingBalance).toBe(0);
    expect(summary.nextInstallment).toBeNull();
    expect(summary.progressPercentage).toBe(100);
  });

  it('simulates an extra capital payment at installment 6 of 1,000.00 reducing 19 to 16 installments', () => {
    const base = generateAmortizationSchedule();
    const result = simulateExtraPayment(base, DEFAULT_LOAN_CONFIG, 6, 1000);

    expect(result.originalCount).toBe(19);
    expect(result.simulatedCount).toBe(16);
    expect(result.installmentsSaved).toBe(3);
    expect(result.interestSaved).toBeGreaterThan(0);

    const sumSimCapital = round2(result.rows.reduce((sum, r) => sum + r.capital, 0));
    expect(sumSimCapital).toBe(6000.0);
    expect(result.rows[result.rows.length - 1].newDebt).toBe(0);
  });

  it('builds exact mathematical breakdown strings for regular and final adjustment rows', () => {
    const schedule = generateAmortizationSchedule();
    const row2 = getInstallmentMathBreakdown(schedule[1], DEFAULT_LOAN_CONFIG);
    expect(row2.isFinalAdjustment).toBe(false);
    expect(row2.interestFormula).toBe('5,800.00 × 5% = 290.00');
    expect(row2.capitalFormula).toBe('500.00 - 290.00 = 210.00');
    expect(row2.newDebtFormula).toBe('5,800.00 - 210.00 = 5,590.00');

    const row19 = getInstallmentMathBreakdown(schedule[18], DEFAULT_LOAN_CONFIG);
    expect(row19.isFinalAdjustment).toBe(true);
    expect(row19.interestFormula).toBe('373.51 × 5% = 18.68');
    expect(row19.newDebtFormula).toBe('373.51 - 373.51 = 0.00');
  });
});
