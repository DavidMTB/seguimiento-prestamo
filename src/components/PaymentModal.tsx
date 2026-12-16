import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Installment, PaymentPayload } from '../types/loan';
import { formatAmount, getTodayIsoDate } from '../lib/format';
import { validateReceiptFile } from '../lib/imageUtils';

interface PaymentModalProps {
  installment: Installment | null;
  onClose: () => void;
  onSavePayment: (payload: PaymentPayload) => Promise<void>;
  onRevertPayment: (installmentNumber: number) => Promise<void>;
}

export function PaymentModal({
  installment,
  onClose,
  onSavePayment,
  onRevertPayment,
}: PaymentModalProps) {
  if (!installment) return null;

  return (
    <PaymentModalContent
      key={`${installment.number}-${installment.status}-${installment.paidDate ?? ''}`}
      installment={installment}
      onClose={onClose}
      onSavePayment={onSavePayment}
      onRevertPayment={onRevertPayment}
    />
  );
}

interface PaymentModalContentProps {
  installment: Installment;
  onClose: () => void;
  onSavePayment: (payload: PaymentPayload) => Promise<void>;
  onRevertPayment: (installmentNumber: number) => Promise<void>;
}

function PaymentModalContent({
  installment,
  onClose,
  onSavePayment,
  onRevertPayment,
}: PaymentModalContentProps) {
  const [paidDate, setPaidDate] = useState(() => installment.paidDate || getTodayIsoDate());
  const [paidAmountInput, setPaidAmountInput] = useState(() =>
    String(installment.paidAmount ?? installment.totalInstallment),
  );
  const [operationCode, setOperationCode] = useState(() => installment.operationCode ?? '');
  const [receiptUrl, setReceiptUrl] = useState<string | null>(() => installment.receiptUrl);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmingRevert, setConfirmingRevert] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitting, onClose]);

  const isEditing = installment.status === 'PAID';
  const activeImagePreview = previewUrl || receiptUrl;

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const validationErr = validateReceiptFile(file);
    if (validationErr) {
      setError(validationErr);
      event.target.value = '';
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setError(null);
    setReceiptFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setReceiptFile(null);
    setPreviewUrl(null);
    setReceiptUrl(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(paidAmountInput.replace(',', '.'));
    if (!paidDate) {
      setError('Selecciona la fecha de pago.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Ingresa un monto recibido válido mayor a 0.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSavePayment({
        installmentNumber: installment.number,
        paidDate,
        paidAmount: Math.round(numericAmount * 100) / 100,
        operationCode: operationCode.trim() || null,
        receiptUrl,
        receiptFile,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el pago.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevert = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onRevertPayment(installment.number);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo revertir el pago.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => !submitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
              {isEditing ? 'Editar / Auditar Pago' : 'Registro de Pago'}
            </span>
            <h3 id="payment-modal-title" className="text-lg font-bold text-[#1E3A8A]">
              Cuota #{installment.number} — {formatAmount(installment.totalInstallment)}
            </h3>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Cerrar modal de pago"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
          {/* Cuota Breakdown Banner */}
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 grid grid-cols-3 gap-2 text-xs tabular-nums">
            <div>
              <span className="text-slate-400 block">Deuda Inicial</span>
              <span className="font-semibold text-slate-800">
                {formatAmount(installment.initialDebt)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Capital (K)</span>
              <span className="font-bold text-[#10B981]">
                {formatAmount(installment.capital)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Interés (5%)</span>
              <span className="font-bold text-[#1E3A8A]">
                {formatAmount(installment.interest)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="payment-date"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Fecha de pago
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="payment-date"
                  type="date"
                  required
                  value={paidDate}
                  onChange={(e) => setPaidDate(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] pl-9 pr-3 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="payment-amount"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Monto recibido
              </label>
              <input
                id="payment-amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={paidAmountInput}
                onChange={(e) => setPaidAmountInput(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#10B981]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="payment-op-code"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Método / N° de Operación <span className="text-slate-400 font-normal">(opcional)</span>
            </label>
            <input
              id="payment-op-code"
              type="text"
              value={operationCode}
              onChange={(e) => setOperationCode(e.target.value)}
              placeholder="Ej. Yape - Op. 482910"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
            />
          </div>

          {/* Receipt Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Comprobante (Imagen PNG/JPG/WEBP)
            </label>

            {activeImagePreview ? (
              <div className="relative rounded-2xl border border-[#E2E8F0] bg-slate-50 p-2">
                <img
                  src={activeImagePreview}
                  alt="Vista previa del comprobante"
                  className="w-full max-h-48 object-contain rounded-xl"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-rose-600 text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Quitar</span>
                </button>
              </div>
            ) : (
              <label
                htmlFor="receipt-file-input"
                className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#10B981] bg-[#F8FAFC] hover:bg-emerald-50/30 p-5 text-center transition-colors cursor-pointer"
              >
                <Upload className="w-6 h-6 text-[#1E3A8A] mb-1.5" />
                <span className="text-xs sm:text-sm font-semibold text-slate-700">
                  Subir captura de pantalla del pago
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">
                  PNG, JPG o WEBP (máx. 8 MB)
                </span>
                <input
                  id="receipt-file-input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Revert Payment Section (Only when editing PAID installment) */}
          {isEditing && (
            <div className="pt-2 border-t border-slate-100">
              {!confirmingRevert ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmingRevert(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Revertir pago (marcar como no pagada)</span>
                </button>
              ) : (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                  <p className="text-xs font-medium text-rose-800">
                    ¿Seguro? Se borrarán fecha y comprobante de la Cuota #{installment.number}.
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setConfirmingRevert(false)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleRevert}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Sí, revertir
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer Submit Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isEditing ? 'Actualizar Pago' : 'Confirmar Pago'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
