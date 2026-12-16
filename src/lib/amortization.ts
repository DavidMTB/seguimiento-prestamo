import type {
  Installment,
  LoanConfig,
  LoanSummary,
  SimulatedInstallmentRow,
  SimulationResult,
} from '../types/loan';
import { formatAmount } from './format';

export const DEFAULT_LOAN_CONFIG: LoanConfig = {
  principal: 6000,
  interestRate: 0.05,
  fixedInstallment: 500,
  pinEnabled: true,
  accessPin: '1234',
  borrowerName: 'Préstamo Personal',
};

/**
 * Standard 2-decimal rounding: Math.round(value * 100) / 100.
 */
export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Generates the exact French fixed-installment amortization schedule
 * with interest calculated on the starting balance of each period.
 */
export function generateAmortizationSchedule(
  principal = DEFAULT_LOAN_CONFIG.principal,
  interestRate = DEFAULT_LOAN_CONFIG.interestRate,
  fixedInstallment = DEFAULT_LOAN_CONFIG.fixedInstallment,
): Installment[] {
  const rows: Installment[] = [];
  let debt = round2(principal);
  let period = 1;
  const maxIterations = 600;

  while (debt > 0 && period <= maxIterations) {
    const initialDebt = round2(debt);
    const interest = round2(initialDebt * interestRate);

    let capital: number;
    let totalInstallment: number;
    let newDebt: number;

    if (round2(initialDebt + interest) <= fixedInstallment) {
      capital = initialDebt;
      totalInstallment = round2(capital + interest);
      newDebt = 0;
    } else {
      capital = round2(fixedInstallment - interest);
      if (capital <= 0) {
        throw new Error(
          `La cuota fija (${fixedInstallment}) no cubre el interés (${interest}) en la cuota ${period}.`,
        );
      }
      totalInstallment = round2(fixedInstallment);
      newDebt = round2(initialDebt - capital);
    }

    rows.push({
      number: period,
      initialDebt,
      interest,
      capital,
      totalInstallment,
      status: period === 1 ? 'NEXT' : 'PENDING',
      paidDate: null,
      operationCode: null,
      receiptUrl: null,
      paidAmount: null,
    });

    debt = newDebt;
    period += 1;
  }

  return rows;
}

/**
 * Ensures statuses stay consistent: paid rows stay PAID, the first
 * unpaid installment becomes NEXT, and remaining unpaid rows are PENDING.
 */
export function recalculateInstallmentStatuses(
  installments: Installment[],
): Installment[] {
  const sorted = [...installments].sort((a, b) => a.number - b.number);
  let assignedNext = false;

  return sorted.map((item) => {
    if (item.status === 'PAID') {
      return { ...item };
    }
    if (!assignedNext) {
      assignedNext = true;
      return { ...item, status: 'NEXT' };
    }
    return { ...item, status: 'PENDING' };
  });
}

export function computeLoanSummary(
  installments: Installment[],
  config: LoanConfig,
): LoanSummary {
  const ordered = recalculateInstallmentStatuses(installments);

  const totalPrincipal = round2(
    ordered.reduce((acc, row) => acc + row.capital, 0),
  );
  const totalInterest = round2(
    ordered.reduce((acc, row) => acc + row.interest, 0),
  );
  const totalReturn = round2(
    ordered.reduce((acc, row) => acc + row.totalInstallment, 0),
  );

  const paidRows = ordered.filter((row) => row.status === 'PAID');
  const recoveredCapital = round2(
    paidRows.reduce((acc, row) => acc + row.capital, 0),
  );
  const recoveredInterest = round2(
    paidRows.reduce((acc, row) => acc + row.interest, 0),
  );
  const totalPaidAmount = round2(
    paidRows.reduce(
      (acc, row) => acc + (row.paidAmount ?? row.totalInstallment),
      0,
    ),
  );

  const nextInstallment = ordered.find((row) => row.status === 'NEXT') ?? null;
  const pendingBalance = nextInstallment ? nextInstallment.initialDebt : 0;

  const progressPercentage =
    totalPrincipal > 0
      ? round2((recoveredCapital / totalPrincipal) * 100)
      : 0;

  const fixedCount = ordered.filter(
    (row) => row.totalInstallment === config.fixedInstallment,
  ).length;
  const adjustmentInstallments = ordered.filter(
    (row) => row.totalInstallment !== config.fixedInstallment,
  );

  return {
    totalPrincipal,
    totalInterest,
    totalReturn,
    totalInstallments: ordered.length,
    fixedCount,
    adjustmentInstallments,
    paidInstallmentsCount: paidRows.length,
    recoveredCapital,
    recoveredInterest,
    totalPaidAmount,
    progressPercentage,
    pendingBalance,
    nextInstallment,
  };
}

/**
 * Simulates an extra direct-to-capital payment during a chosen installment
 * without mutating the real loan schedule.
 */
export function simulateExtraPayment(
  baseInstallments: Installment[],
  config: LoanConfig,
  extraAtInstallment: number,
  extraAmount: number,
): SimulationResult {
  const sanitizedExtra = round2(Math.max(0, Number.isFinite(extraAmount) ? extraAmount : 0));
  const rows: SimulatedInstallmentRow[] = [];

  let debt = round2(config.principal);
  let period = 1;
  const maxIterations = 600;

  while (debt > 0 && period <= maxIterations) {
    const initialDebt = round2(debt);
    const interest = round2(initialDebt * config.interestRate);

    let regularCapital: number;
    let extraApplied = 0;
    let capital: number;
    let totalInstallment: number;
    let newDebt: number;

    if (round2(initialDebt + interest) <= config.fixedInstallment) {
      regularCapital = initialDebt;
      capital = initialDebt;
      totalInstallment = round2(capital + interest);
      newDebt = 0;
    } else {
      regularCapital = round2(config.fixedInstallment - interest);
      const remainingAfterRegular = round2(initialDebt - regularCapital);
      if (period === extraAtInstallment && sanitizedExtra > 0) {
        extraApplied = round2(Math.min(sanitizedExtra, remainingAfterRegular));
      }
      capital = round2(regularCapital + extraApplied);
      totalInstallment = round2(config.fixedInstallment + extraApplied);
      newDebt = round2(initialDebt - capital);
    }

    rows.push({
      number: period,
      initialDebt,
      interest,
      regularCapital,
      extraApplied,
      capital,
      totalInstallment,
      newDebt,
    });

    debt = newDebt;
    period += 1;
  }

  const originalTotalInterest = round2(
    baseInstallments.reduce((acc, row) => acc + row.interest, 0),
  );
  const simulatedTotalInterest = round2(
    rows.reduce((acc, row) => acc + row.interest, 0),
  );
  const originalTotalReturn = round2(
    baseInstallments.reduce((acc, row) => acc + row.totalInstallment, 0),
  );
  const simulatedTotalReturn = round2(
    rows.reduce((acc, row) => acc + row.totalInstallment, 0),
  );
  const totalExtraApplied = round2(
    rows.reduce((acc, row) => acc + row.extraApplied, 0),
  );

  return {
    rows,
    originalCount: baseInstallments.length,
    simulatedCount: rows.length,
    installmentsSaved: Math.max(0, baseInstallments.length - rows.length),
    originalTotalInterest,
    simulatedTotalInterest,
    interestSaved: round2(originalTotalInterest - simulatedTotalInterest),
    originalTotalReturn,
    simulatedTotalReturn,
    totalExtraApplied,
  };
}

export interface MathFormulaBreakdown {
  isFinalAdjustment: boolean;
  ratePercentLabel: string;
  interestFormula: string;
  capitalFormula: string;
  totalFormula: string;
  newDebt: number;
  newDebtFormula: string;
}

export function getInstallmentMathBreakdown(
  installment: Installment,
  config: LoanConfig,
): MathFormulaBreakdown {
  const ratePercent = round2(config.interestRate * 100);
  const ratePercentLabel = `${Number.isInteger(ratePercent) ? ratePercent.toFixed(0) : ratePercent}%`;
  const isFinalAdjustment =
    round2(installment.initialDebt + installment.interest) <= config.fixedInstallment;
  const newDebt = round2(installment.initialDebt - installment.capital);

  const interestFormula = `${formatAmount(installment.initialDebt)} × ${ratePercentLabel} = ${formatAmount(installment.interest)}`;

  const capitalFormula = isFinalAdjustment
    ? `Saldo restante íntegro = ${formatAmount(installment.capital)}`
    : `${formatAmount(config.fixedInstallment)} - ${formatAmount(installment.interest)} = ${formatAmount(installment.capital)}`;

  const totalFormula = isFinalAdjustment
    ? `${formatAmount(installment.capital)} + ${formatAmount(installment.interest)} = ${formatAmount(installment.totalInstallment)} (Ajuste final)`
    : `${formatAmount(installment.capital)} + ${formatAmount(installment.interest)} = ${formatAmount(installment.totalInstallment)}`;

  const newDebtFormula = `${formatAmount(installment.initialDebt)} - ${formatAmount(installment.capital)} = ${formatAmount(newDebt)}`;

  return {
    isFinalAdjustment,
    ratePercentLabel,
    interestFormula,
    capitalFormula,
    totalFormula,
    newDebt,
    newDebtFormula,
  };
}
