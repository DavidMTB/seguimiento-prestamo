import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Download,
  FileImage,
  Hash,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Installment } from '../types/loan';
import { formatAmount, formatDateDisplay } from '../lib/format';

interface ReceiptModalProps {
  installment: Installment | null;
  onClose: () => void;
}

export function ReceiptModal({ installment, onClose }: ReceiptModalProps) {
  if (!installment) return null;

  return (
    <ReceiptModalContent
      key={installment.number}
      installment={installment}
      onClose={onClose}
    />
  );
}

interface ReceiptModalContentProps {
  installment: Installment;
  onClose: () => void;
}

function ReceiptModalContent({ installment, onClose }: ReceiptModalContentProps) {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleDownload = async () => {
    if (!installment.receiptUrl) return;
    try {
      const response = await fetch(installment.receiptUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `comprobante-cuota-${installment.number}.jpg`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      window.open(installment.receiptUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-[#10B981] border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Pagada
            </span>
            <h3 id="receipt-modal-title" className="text-base sm:text-lg font-bold text-[#1E3A8A]">
              Comprobante — Cuota #{installment.number}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar comprobante"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
              <span className="text-slate-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#1E3A8A]" />
                Fecha de Pago
              </span>
              <span className="block text-sm font-bold text-slate-900 mt-1 tabular-nums">
                {formatDateDisplay(installment.paidDate)}
              </span>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
              <span className="text-slate-400">Monto Recibido</span>
              <span className="block text-sm font-bold text-slate-900 mt-1 tabular-nums">
                {formatAmount(installment.paidAmount ?? installment.totalInstallment)}
              </span>
            </div>

            <div className="rounded-xl bg-emerald-50/60 border border-emerald-100 p-3">
              <span className="text-[#10B981] font-medium">Capital (K)</span>
              <span className="block text-sm font-bold text-[#10B981] mt-1 tabular-nums">
                {formatAmount(installment.capital)}
              </span>
            </div>

            <div className="rounded-xl bg-blue-50/60 border border-blue-100 p-3">
              <span className="text-[#1E3A8A] font-medium">Interés (5%)</span>
              <span className="block text-sm font-bold text-[#1E3A8A] mt-1 tabular-nums">
                {formatAmount(installment.interest)}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 flex items-center justify-between text-xs sm:text-sm">
            <span className="text-slate-500 flex items-center gap-1.5">
              <Hash className="w-4 h-4 text-slate-400" />
              Método / N° Operación:
            </span>
            <span className="font-semibold text-slate-800">
              {installment.operationCode || 'No especificado'}
            </span>
          </div>

          {/* Receipt Image Frame */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-slate-100 overflow-hidden">
            {installment.receiptUrl ? (
              <div className={`overflow-auto max-h-[420px] ${zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}>
                <img
                  src={installment.receiptUrl}
                  alt={`Comprobante de pago cuota ${installment.number}`}
                  onClick={() => setZoomed((z) => !z)}
                  className={`mx-auto transition-transform duration-200 ${
                    zoomed ? 'w-[150%] max-w-none' : 'w-full h-auto max-h-[400px] object-contain'
                  }`}
                />
              </div>
            ) : (
              <div className="py-12 px-4 flex flex-col items-center text-center text-slate-400">
                <FileImage className="w-10 h-10 mb-2" />
                <p className="text-sm font-medium text-slate-600">
                  Pago registrado sin imagen adjunta
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  El administrador puede adjuntar una captura editando esta cuota.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-2">
          {installment.receiptUrl ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
                <span>{zoomed ? 'Ajustar' : 'Ampliar'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Descargar</span>
              </button>
            </div>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#1E3A8A] hover:bg-blue-950 text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
