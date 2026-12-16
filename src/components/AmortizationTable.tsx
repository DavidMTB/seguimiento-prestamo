import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  Info,
  PlusCircle,
  Receipt,
  X,
} from 'lucide-react';
import type { Installment, InstallmentStatus, LoanConfig } from '../types/loan';
import { getInstallmentMathBreakdown } from '../lib/amortization';
import { formatAmount, formatDateDisplay } from '../lib/format';
import { StatusBadge } from './StatusBadge';

interface AmortizationTableProps {
  installments: Installment[];
  config: LoanConfig;
  isAdminMode: boolean;
  onViewReceipt: (installment: Installment) => void;
  onRegisterPayment: (installment: Installment) => void;
  onEditPayment: (installment: Installment) => void;
}

type FilterOption = 'ALL' | InstallmentStatus;

export function AmortizationTable({
  installments,
  config,
  isAdminMode,
  onViewReceipt,
  onRegisterPayment,
  onEditPayment,
}: AmortizationTableProps) {
  const [filter, setFilter] = useState<FilterOption>('ALL');
  const [inspectedInstallment, setInspectedInstallment] = useState<{
    installment: Installment;
    focusField: 'interest' | 'capital';
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setInspectedInstallment(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const paidCount = installments.filter((r) => r.status === 'PAID').length;
  const pendingCount = installments.length - paidCount;

  const filtered = installments.filter((row) => {
    if (filter === 'ALL') return true;
    if (filter === 'PENDING') return row.status === 'PENDING' || row.status === 'NEXT';
    return row.status === filter;
  });

  const renderActions = (row: Installment, compact = false) => {
    if (row.status === 'PAID') {
      return (
        <div className="flex items-center gap-1.5 justify-end">
          <button
            type="button"
            onClick={() => onViewReceipt(row)}
            className={`inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[#10B981] font-semibold transition-colors cursor-pointer ${
              compact ? 'px-2.5 py-1.5 text-xs' : 'px-2.5 py-1.5 text-xs'
            }`}
          >
            {row.receiptUrl ? (
              <Receipt className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
            <span>{row.receiptUrl ? 'Ver Comprobante' : 'Ver Detalle'}</span>
          </button>

          {isAdminMode && (
            <button
              type="button"
              onClick={() => onEditPayment(row)}
              title="Editar o revertir pago"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Editar</span>
            </button>
          )}
        </div>
      );
    }

    if (isAdminMode) {
      return (
        <button
          type="button"
          onClick={() => onRegisterPayment(row)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            row.status === 'NEXT'
              ? 'bg-[#F59E0B] hover:bg-amber-600 text-white shadow-xs'
              : 'border border-[#E2E8F0] bg-white hover:bg-slate-50 text-slate-700'
          }`}
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Registrar Pago</span>
        </button>
      );
    }

    return (
      <span className="text-xs text-slate-400">
        {row.status === 'NEXT' ? 'Por vencer' : 'Programada'}
      </span>
    );
  };

  const breakdown = inspectedInstallment
    ? getInstallmentMathBreakdown(inspectedInstallment.installment, config)
    : null;

  return (
    <div className="space-y-4">
      {/* Header & Filters */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#1E3A8A]">
            Tabla de Amortización Auditable
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
            <span>
              Toca cualquier celda de <strong className="text-[#1E3A8A]">Interés (5%)</strong> o{' '}
              <strong className="text-[#10B981]">Capital (K)</strong> para ver su fórmula exacta.
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-[#F8FAFC] p-1 rounded-xl border border-[#E2E8F0] self-start sm:self-auto">
          {(
            [
              { id: 'ALL', label: `Todas (${installments.length})` },
              { id: 'PAID', label: `Pagadas (${paidCount})` },
              { id: 'PENDING', label: `Pendientes (${pendingCount})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === item.id
                  ? 'bg-white text-[#1E3A8A] shadow-xs border border-[#E2E8F0]'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop View (Table) */}
      <div className="hidden md:block bg-white border border-[#E2E8F0] rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4 text-center">Cuota</th>
                <th className="py-3.5 px-4 text-right">Deuda Inicial</th>
                <th className="py-3.5 px-4 text-right">Interés (5%)</th>
                <th className="py-3.5 px-4 text-right">Capital (K)</th>
                <th className="py-3.5 px-4 text-right">Total Cuota</th>
                <th className="py-3.5 px-4 text-center">Estado</th>
                <th className="py-3.5 px-4 text-right">Acciones / Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((row) => {
                const isNext = row.status === 'NEXT';
                return (
                  <tr
                    key={row.number}
                    className={`transition-colors ${
                      isNext
                        ? 'bg-amber-50/45 hover:bg-amber-50/75'
                        : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs tabular-nums">
                        {row.number}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right font-medium text-slate-700 tabular-nums">
                      {formatAmount(row.initialDebt)}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setInspectedInstallment({
                            installment: row,
                            focusField: 'interest',
                          })
                        }
                        title="Ver fórmula de interés"
                        className="inline-flex items-center gap-1 font-semibold text-[#1E3A8A] tabular-nums border-b border-dashed border-[#1E3A8A]/40 hover:border-[#1E3A8A] hover:bg-blue-50/70 px-1.5 py-0.5 rounded transition-colors cursor-pointer"
                      >
                        {formatAmount(row.interest)}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setInspectedInstallment({
                            installment: row,
                            focusField: 'capital',
                          })
                        }
                        title="Ver fórmula de capital"
                        className="inline-flex items-center gap-1 font-bold text-[#10B981] tabular-nums border-b border-dashed border-[#10B981]/50 hover:border-[#10B981] hover:bg-emerald-50/70 px-1.5 py-0.5 rounded transition-colors cursor-pointer"
                      >
                        {formatAmount(row.capital)}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 tabular-nums">
                      {formatAmount(row.totalInstallment)}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        <StatusBadge status={row.status} />
                        {row.status === 'PAID' && row.paidDate && (
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {formatDateDisplay(row.paidDate)}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">{renderActions(row)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="py-12 text-center text-sm text-slate-500">
            No hay cuotas que coincidan con el filtro seleccionado.
          </div>
        )}
      </div>

      {/* Mobile View (Compact Cards) */}
      <div className="md:hidden space-y-3">
        {filtered.map((row) => {
          const isNext = row.status === 'NEXT';
          return (
            <article
              key={row.number}
              className={`bg-white border rounded-2xl shadow-sm p-4 transition-colors ${
                isNext ? 'border-amber-300 ring-1 ring-amber-200/70' : 'border-[#E2E8F0]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-[#1E3A8A]/10 text-[#1E3A8A] font-bold text-sm flex items-center justify-center tabular-nums">
                    #{row.number}
                  </span>
                  <div>
                    <p className="text-xs text-slate-400 font-medium">Cuota {row.number} de {installments.length}</p>
                    <p className="text-sm font-bold text-slate-900 tabular-nums">
                      Total: {formatAmount(row.totalInstallment)}
                    </p>
                  </div>
                </div>
                <StatusBadge status={row.status} />
              </div>

              <div className="grid grid-cols-3 gap-2 py-3 text-xs">
                <div className="rounded-xl bg-[#F8FAFC] border border-slate-100 px-2.5 py-2">
                  <span className="block text-[11px] text-slate-400">Deuda Inicial</span>
                  <span className="block font-semibold text-slate-800 tabular-nums mt-0.5">
                    {formatAmount(row.initialDebt)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setInspectedInstallment({
                      installment: row,
                      focusField: 'interest',
                    })
                  }
                  className="text-left rounded-xl bg-blue-50/60 hover:bg-blue-50 border border-blue-100 px-2.5 py-2 transition-colors cursor-pointer"
                >
                  <span className="flex items-center justify-between text-[11px] text-[#1E3A8A]/80">
                    <span>Interés 5%</span>
                    <Info className="w-3 h-3" />
                  </span>
                  <span className="block font-bold text-[#1E3A8A] tabular-nums mt-0.5">
                    {formatAmount(row.interest)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setInspectedInstallment({
                      installment: row,
                      focusField: 'capital',
                    })
                  }
                  className="text-left rounded-xl bg-emerald-50/60 hover:bg-emerald-50 border border-emerald-100 px-2.5 py-2 transition-colors cursor-pointer"
                >
                  <span className="flex items-center justify-between text-[11px] text-[#10B981]">
                    <span>Capital (K)</span>
                    <Info className="w-3 h-3" />
                  </span>
                  <span className="block font-bold text-[#10B981] tabular-nums mt-0.5">
                    {formatAmount(row.capital)}
                  </span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="text-xs text-slate-500">
                  {row.status === 'PAID' ? (
                    <span className="inline-flex items-center gap-1 text-slate-600">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                      {formatDateDisplay(row.paidDate)}
                      {row.operationCode ? ` · ${row.operationCode}` : ''}
                    </span>
                  ) : (
                    <span>{row.status === 'NEXT' ? 'Cuota actual por pagar' : 'Cuota futura'}</span>
                  )}
                </div>
                {renderActions(row, true)}
              </div>
            </article>
          );
        })}

        {filtered.length === 0 && (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-sm text-slate-500">
            No hay cuotas que coincidan con el filtro seleccionado.
          </div>
        )}
      </div>

      {/* Auditable Mathematical Formula Modal / Popover */}
      {inspectedInstallment && breakdown && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setInspectedInstallment(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="math-audit-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-2xl shadow-xl p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#1E3A8A]">
                  Auditoría Matemática
                </span>
                <h3 id="math-audit-title" className="text-lg font-bold text-slate-900 mt-0.5">
                  Fórmula aplicada — Cuota #{inspectedInstallment.installment.number}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectedInstallment(null)}
                aria-label="Cerrar explicación matemática"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 mt-4 text-sm">
              <div
                className={`rounded-xl border p-3.5 ${
                  inspectedInstallment.focusField === 'interest'
                    ? 'bg-blue-50/70 border-blue-200'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <p className="text-xs font-semibold text-[#1E3A8A] uppercase tracking-wide">
                  1. Cálculo de Interés ({breakdown.ratePercentLabel})
                </p>
                <p className="font-mono text-sm font-bold text-slate-900 mt-1 tabular-nums">
                  {breakdown.interestFormula}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Aplicado sobre la deuda inicial de {formatAmount(inspectedInstallment.installment.initialDebt)}.
                </p>
              </div>

              <div
                className={`rounded-xl border p-3.5 ${
                  inspectedInstallment.focusField === 'capital'
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <p className="text-xs font-semibold text-[#10B981] uppercase tracking-wide">
                  2. Amortización de Capital (K)
                </p>
                <p className="font-mono text-sm font-bold text-slate-900 mt-1 tabular-nums">
                  {breakdown.capitalFormula}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {breakdown.isFinalAdjustment
                    ? 'En la última cuota se amortiza exactamente el saldo restante más el interés del periodo.'
                    : `Diferencia entre la cuota fija (${formatAmount(config.fixedInstallment)}) y el interés del periodo.`}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                  3. Total Cuota y Nuevo Saldo
                </p>
                <p className="font-mono text-xs sm:text-sm font-semibold text-slate-800 mt-1 tabular-nums">
                  Total Cuota: {breakdown.totalFormula}
                </p>
                <p className="font-mono text-sm font-bold text-[#1E3A8A] mt-1 tabular-nums">
                  Nuevo Saldo: {breakdown.newDebtFormula}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setInspectedInstallment(null)}
              className="mt-5 w-full py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-blue-950 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
