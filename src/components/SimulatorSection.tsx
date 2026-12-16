import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  Calculator,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import type { Installment, LoanConfig } from '../types/loan';
import { simulateExtraPayment } from '../lib/amortization';
import { formatAmount } from '../lib/format';

interface SimulatorSectionProps {
  installments: Installment[];
  config: LoanConfig;
}

const PRESET_EXTRA_AMOUNTS = [500, 1000, 1500, 2000];

export function SimulatorSection({ installments, config }: SimulatorSectionProps) {
  const [selectedInstallment, setSelectedInstallment] = useState<number>(6);
  const [extraAmountInput, setExtraAmountInput] = useState<string>('1000');

  const parsedExtraAmount = useMemo(() => {
    const cleaned = extraAmountInput.replace(',', '.').trim();
    const numeric = Number(cleaned);
    if (!Number.isFinite(numeric) || numeric < 0) return 0;
    return numeric;
  }, [extraAmountInput]);

  const simulation = useMemo(
    () =>
      simulateExtraPayment(
        installments,
        config,
        selectedInstallment,
        parsedExtraAmount,
      ),
    [installments, config, selectedInstallment, parsedExtraAmount],
  );

  return (
    <div className="space-y-5">
      {/* Clear Non-Persistent Banner */}
      <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-[#1E3A8A] shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-[#1E3A8A]">
            Herramienta de simulación — No modifica el cronograma real
          </p>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Calcula al instante cuántas cuotas y cuánto interés ahorrarías si realizas un abono adicional directo a capital.
          </p>
        </div>
      </div>

      {/* Controls + Comparison Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Controls Card */}
        <section className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
              <Calculator className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-[#1E3A8A]">
              Simulador de Abono Extra a Capital
            </h2>
          </div>

          <div>
            <label
              htmlFor="sim-installment-select"
              className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5"
            >
              ¿En qué cuota realizarías el abono extra?
            </label>
            <select
              id="sim-installment-select"
              value={selectedInstallment}
              onChange={(e) => setSelectedInstallment(Number(e.target.value))}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
            >
              {installments.map((row) => (
                <option key={row.number} value={row.number}>
                  Cuota #{row.number} (Deuda inicial: {formatAmount(row.initialDebt)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="sim-extra-amount"
              className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5"
            >
              Monto adicional directo a capital
            </label>
            <input
              id="sim-extra-amount"
              type="number"
              min={0}
              step="50"
              inputMode="decimal"
              value={extraAmountInput}
              onChange={(e) => setExtraAmountInput(e.target.value)}
              placeholder="1000.00"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-base font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#10B981]"
            />

            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {PRESET_EXTRA_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setExtraAmountInput(String(preset))}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                    parsedExtraAmount === preset
                      ? 'bg-[#10B981] text-white border-[#10B981]'
                      : 'bg-white hover:bg-slate-50 text-slate-600 border-[#E2E8F0]'
                  }`}
                >
                  + {formatAmount(preset)}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Comparative Results Cards */}
        <section className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white border border-emerald-200 rounded-2xl shadow-sm p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">
                Cuotas Ahorradas
              </span>
              <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#10B981] flex items-center justify-center">
                <TrendingDown className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3">
              <p className="text-2xl sm:text-3xl font-extrabold text-[#10B981] tabular-nums">
                {simulation.installmentsSaved}
              </p>
              <p className="text-xs text-slate-600 mt-1 tabular-nums">
                Baja de <span className="font-semibold">{simulation.originalCount}</span> a{' '}
                <span className="font-bold text-slate-900">{simulation.simulatedCount} cuotas</span>
              </p>
            </div>
          </div>

          <div className="bg-white border border-blue-200 rounded-2xl shadow-sm p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">
                Ahorro en Intereses
              </span>
              <span className="w-7 h-7 rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3">
              <p className="text-2xl sm:text-3xl font-extrabold text-[#1E3A8A] tabular-nums">
                {formatAmount(simulation.interestSaved)}
              </p>
              <p className="text-xs text-slate-600 mt-1 tabular-nums">
                Nuevo interés total:{' '}
                <span className="font-bold text-slate-900">
                  {formatAmount(simulation.simulatedTotalInterest)}
                </span>
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">
                Nuevo Total a Pagar
              </span>
              <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                <ArrowDownRight className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3">
              <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
                {formatAmount(simulation.simulatedTotalReturn)}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                Original: {formatAmount(simulation.originalTotalReturn)}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Simulated Schedule Table (Desktop) */}
      <div className="hidden md:block bg-white border border-[#E2E8F0] rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <h3 className="text-sm sm:text-base font-bold text-[#1E3A8A]">
            Proyección Simulada ({simulation.simulatedCount} cuotas)
          </h3>
          {simulation.totalExtraApplied > 0 && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#10B981] border border-emerald-200 tabular-nums">
              Abono extra aplicado en Cuota #{selectedInstallment}: +{formatAmount(simulation.totalExtraApplied)}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4 text-center">Cuota</th>
                <th className="py-3 px-4 text-right">Deuda Inicial</th>
                <th className="py-3 px-4 text-right">Interés (5%)</th>
                <th className="py-3 px-4 text-right">Capital Regular</th>
                <th className="py-3 px-4 text-right">Abono Extra</th>
                <th className="py-3 px-4 text-right">Total Cuota</th>
                <th className="py-3 px-4 text-right">Nuevo Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {simulation.rows.map((row) => {
                const hasExtra = row.extraApplied > 0;
                return (
                  <tr
                    key={row.number}
                    className={
                      hasExtra
                        ? 'bg-emerald-50/70'
                        : 'hover:bg-slate-50/80'
                    }
                  >
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold tabular-nums ${
                          hasExtra
                            ? 'bg-[#10B981] text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {row.number}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                      {formatAmount(row.initialDebt)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#1E3A8A]">
                      {formatAmount(row.interest)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#10B981]">
                      {formatAmount(row.regularCapital)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {hasExtra ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-[#10B981]">
                          +{formatAmount(row.extraApplied)}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold text-slate-900">
                      {formatAmount(row.totalInstallment)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-700">
                      {formatAmount(row.newDebt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Simulated Schedule (Mobile Cards) */}
      <div className="md:hidden space-y-2.5">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#1E3A8A]">
            Cronograma Simulado ({simulation.simulatedCount} cuotas)
          </h3>
          <span className="text-xs font-semibold text-[#10B981] tabular-nums">
            -{simulation.installmentsSaved} cuotas
          </span>
        </div>

        {simulation.rows.map((row) => {
          const hasExtra = row.extraApplied > 0;
          return (
            <div
              key={row.number}
              className={`bg-white border rounded-2xl p-3.5 shadow-sm ${
                hasExtra ? 'border-[#10B981] bg-emerald-50/30' : 'border-[#E2E8F0]'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-lg text-xs font-bold tabular-nums ${
                      hasExtra
                        ? 'bg-[#10B981] text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    Cuota #{row.number}
                  </span>
                  {hasExtra && (
                    <span className="text-[11px] font-bold text-[#10B981] tabular-nums">
                      +{formatAmount(row.extraApplied)} Extra
                    </span>
                  )}
                </div>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {formatAmount(row.totalInstallment)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block">Interés</span>
                  <span className="font-semibold text-[#1E3A8A] tabular-nums">
                    {formatAmount(row.interest)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Capital</span>
                  <span className="font-semibold text-[#10B981] tabular-nums">
                    {formatAmount(row.capital)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block">Nuevo Saldo</span>
                  <span className="font-semibold text-slate-700 tabular-nums">
                    {formatAmount(row.newDebt)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
