import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Coins,
  Layers,
  Percent,
  Wallet,
} from 'lucide-react';
import type { Installment, LoanConfig, LoanSummary } from '../types/loan';
import { formatAmount } from '../lib/format';
import { AmortizationChart } from './AmortizationChart';

interface SummarySectionProps {
  installments: Installment[];
  config: LoanConfig;
  summary: LoanSummary;
  isAdminMode: boolean;
  onGoToTable: () => void;
  onOpenPayModal: (installment: Installment) => void;
}

export function SummarySection({
  installments,
  config,
  summary,
  isAdminMode,
  onGoToTable,
  onOpenPayModal,
}: SummarySectionProps) {
  const adjustmentText =
    summary.adjustmentInstallments.length > 0
      ? `${summary.fixedCount} × ${formatAmount(config.fixedInstallment)} + ${summary.adjustmentInstallments.length} de ${formatAmount(summary.adjustmentInstallments[0].totalInstallment)}`
      : `${summary.totalInstallments} × ${formatAmount(config.fixedInstallment)}`;

  const progressFormatted = Number.isInteger(summary.progressPercentage)
    ? `${summary.progressPercentage}%`
    : `${summary.progressPercentage.toFixed(1)}%`;

  return (
    <div className="space-y-5">
      {/* Module A: 4 Executive KPI Cards (2x2 on mobile, 4x1 on desktop) */}
      <section aria-label="Indicadores principales" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* 1. Capital Total */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-[#64748B]">
              Capital Total
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold bg-emerald-50 text-[#10B981] border border-emerald-200/70">
              100% Capital
            </span>
          </div>
          <div className="mt-3">
            <p className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums tracking-tight">
              {formatAmount(summary.totalPrincipal)}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-1 flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5 text-[#10B981]" />
              Monto inicial prestado
            </p>
          </div>
        </div>

        {/* 2. Interés Total (5%) */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-[#64748B]">
              Interés Total ({(config.interestRate * 100).toFixed(0)}%)
            </span>
            <span className="w-7 h-7 rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center shrink-0">
              <Percent className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-3">
            <p className="text-xl sm:text-2xl font-bold text-[#1E3A8A] tabular-nums tracking-tight">
              {formatAmount(summary.totalInterest)}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
              Tasa mensual sobre saldo
            </p>
          </div>
        </div>

        {/* 3. Total a Recibir */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-[#64748B]">
              Total a Recibir
            </span>
            <span className="w-7 h-7 rounded-lg bg-slate-100 text-[#1E3A8A] flex items-center justify-center shrink-0">
              <Coins className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-3">
            <p className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums tracking-tight">
              {formatAmount(summary.totalReturn)}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
              Capital + Interés proyectado
            </p>
          </div>
        </div>

        {/* 4. Cuotas */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-[#64748B]">
              Cuotas
            </span>
            <span className="w-7 h-7 rounded-lg bg-amber-50 text-[#F59E0B] flex items-center justify-center shrink-0">
              <Layers className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-3">
            <p className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums tracking-tight">
              {summary.totalInstallments}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-1 tabular-nums">
              {adjustmentText}
            </p>
          </div>
        </div>
      </section>

      {/* Recovery Progress Card */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#1E3A8A]">
              Progreso de Recuperación
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5 tabular-nums">
              <span className="font-semibold text-slate-900">
                {summary.paidInstallmentsCount} de {summary.totalInstallments} cuotas pagadas
              </span>
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#10B981] text-xs sm:text-sm font-bold tabular-nums">
            <CheckCircle2 className="w-4 h-4" />
            <span>{progressFormatted} completado</span>
          </div>
        </div>

        {/* Emerald Progress Bar */}
        <div
          className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60"
          role="progressbar"
          aria-valuenow={summary.progressPercentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Porcentaje de capital recuperado"
        >
          <div
            className="h-full bg-[#10B981] rounded-full transition-all duration-500 ease-out"
            style={{ width: `${Math.min(100, Math.max(0, summary.progressPercentage))}%` }}
          />
        </div>

        {/* 3 Quick Indicators */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-100">
          <div className="rounded-xl bg-emerald-50/50 border border-emerald-100 px-3.5 py-3">
            <p className="text-xs font-medium text-slate-500">Capital Recuperado</p>
            <p className="text-lg font-bold text-[#10B981] tabular-nums mt-0.5">
              {formatAmount(summary.recoveredCapital)}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-3">
            <p className="text-xs font-medium text-slate-500">Saldo Pendiente</p>
            <p className="text-lg font-bold text-[#1E3A8A] tabular-nums mt-0.5">
              {formatAmount(summary.pendingBalance)}
            </p>
          </div>

          <div className="rounded-xl bg-amber-50/60 border border-amber-200/70 px-3.5 py-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-600">
                {summary.nextInstallment
                  ? `Próxima Cuota (#${summary.nextInstallment.number})`
                  : 'Próxima Cuota'}
              </p>
              <p className="text-lg font-bold text-[#D97706] tabular-nums mt-0.5">
                {summary.nextInstallment
                  ? formatAmount(summary.nextInstallment.totalInstallment)
                  : 'Completado'}
              </p>
            </div>

            {summary.nextInstallment && isAdminMode ? (
              <button
                type="button"
                onClick={() => onOpenPayModal(summary.nextInstallment!)}
                className="px-3 py-1.5 rounded-lg bg-[#F59E0B] hover:bg-amber-600 text-white text-xs font-semibold transition-colors shrink-0 cursor-pointer"
              >
                Registrar
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoToTable}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-amber-200 text-xs font-medium text-slate-700 transition-colors shrink-0 cursor-pointer"
              >
                <span>Ver tabla</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {!summary.nextInstallment && (
          <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2.5 text-sm text-emerald-800">
            <CalendarCheck className="w-5 h-5 text-[#10B981] shrink-0" />
            <span className="font-medium">
              ¡Préstamo liquidado en su totalidad! Las {summary.totalInstallments} cuotas han sido pagadas.
            </span>
          </div>
        )}
      </section>

      {/* Module B: Vertical Stacked Bar Chart */}
      <AmortizationChart installments={installments} />
    </div>
  );
}
