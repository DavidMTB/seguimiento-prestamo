import { Calendar, Eye, FileImage, Receipt, ShieldCheck } from 'lucide-react';
import type { Installment } from '../types/loan';
import { formatAmount, formatDateDisplay } from '../lib/format';

interface ReceiptsGalleryProps {
  installments: Installment[];
  onOpenReceipt: (installment: Installment) => void;
}

export function ReceiptsGallery({
  installments,
  onOpenReceipt,
}: ReceiptsGalleryProps) {
  const paidInstallments = installments
    .filter((row) => row.status === 'PAID')
    .sort((a, b) => {
      if (a.paidDate && b.paidDate && a.paidDate !== b.paidDate) {
        return a.paidDate.localeCompare(b.paidDate);
      }
      return a.number - b.number;
    });

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#1E3A8A]">
            Galería Cronológica de Comprobantes
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Historial auditable de todos los pagos registrados con sus capturas de operación.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#10B981] border border-emerald-200 tabular-nums">
          <ShieldCheck className="w-4 h-4" />
          {paidInstallments.length} {paidInstallments.length === 1 ? 'pago registrado' : 'pagos registrados'}
        </span>
      </div>

      {paidInstallments.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Receipt className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            Aún no hay comprobantes registrados
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
            Cuando el administrador registre el pago de una cuota, la fecha, código de operación y captura aparecerán aquí en orden cronológico.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {paidInstallments.map((item) => (
            <article
              key={item.number}
              className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm overflow-hidden flex flex-col hover:border-emerald-300 transition-colors"
            >
              <button
                type="button"
                onClick={() => onOpenReceipt(item)}
                className="relative h-44 bg-slate-100 flex items-center justify-center overflow-hidden group cursor-pointer"
              >
                {item.receiptUrl ? (
                  <img
                    src={item.receiptUrl}
                    alt={`Comprobante Cuota ${item.number}`}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-slate-400 px-4 text-center">
                    <FileImage className="w-8 h-8" />
                    <span className="text-xs font-medium">Sin imagen adjunta</span>
                  </div>
                )}
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-bold bg-[#10B981] text-white shadow-xs">
                  Cuota #{item.number}
                </span>
                <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-900/75 text-white opacity-90 group-hover:opacity-100">
                  <Eye className="w-3.5 h-3.5" />
                  Ampliar
                </span>
              </button>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-[#1E3A8A]" />
                      {formatDateDisplay(item.paidDate)}
                    </span>
                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatAmount(item.paidAmount ?? item.totalInstallment)}
                    </span>
                  </div>

                  {item.operationCode && (
                    <p className="text-xs font-medium text-slate-600 mt-1.5 truncate">
                      Op.: {item.operationCode}
                    </p>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs tabular-nums">
                  <span className="text-[#10B981] font-semibold">
                    Capital: {formatAmount(item.capital)}
                  </span>
                  <span className="text-[#1E3A8A] font-semibold">
                    Interés: {formatAmount(item.interest)}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
