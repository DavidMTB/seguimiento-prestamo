export type InstallmentStatus = 'PAID' | 'NEXT' | 'PENDING';

export interface LoanConfig {
  principal: number;
  interestRate: number;
  fixedInstallment: number;
  pinEnabled: boolean;
  accessPin: string;
  borrowerName: string;
}

export interface Installment {
  number: number;
  initialDebt: number;
  interest: number;
  capital: number;
  totalInstallment: number;
  status: InstallmentStatus;
  paidDate: string | null;
  operationCode: string | null;
  receiptUrl: string | null;
  paidAmount?: number | null;
}

export interface LoanSummary {
  totalPrincipal: number;
  totalInterest: number;
  totalReturn: number;
  totalInstallments: number;
  fixedCount: number;
  adjustmentInstallments: Installment[];
  paidInstallmentsCount: number;
  recoveredCapital: number;
  recoveredInterest: number;
  totalPaidAmount: number;
  progressPercentage: number;
  pendingBalance: number;
  nextInstallment: Installment | null;
}

export interface SimulatedInstallmentRow {
  number: number;
  initialDebt: number;
  interest: number;
  regularCapital: number;
  extraApplied: number;
  capital: number;
  totalInstallment: number;
  newDebt: number;
}

export interface SimulationResult {
  rows: SimulatedInstallmentRow[];
  originalCount: number;
  simulatedCount: number;
  installmentsSaved: number;
  originalTotalInterest: number;
  simulatedTotalInterest: number;
  interestSaved: number;
  originalTotalReturn: number;
  simulatedTotalReturn: number;
  totalExtraApplied: number;
}

export interface PaymentPayload {
  installmentNumber: number;
  paidDate: string;
  paidAmount: number;
  operationCode: string | null;
  receiptUrl: string | null;
  receiptFile?: File | null;
}

export type AppTab = 'resumen' | 'tabla' | 'simulador' | 'comprobantes';

export type DataBackendMode = 'demo' | 'supabase';
