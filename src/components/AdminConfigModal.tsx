import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  KeyRound,
  Loader2,
  RotateCcw,
  Save,
  Share2,
  X,
} from 'lucide-react';
import type { LoanConfig } from '../types/loan';

interface AdminConfigModalProps {
  open: boolean;
  config: LoanConfig;
  onClose: () => void;
  onSaveConfig: (nextConfig: LoanConfig) => Promise<void>;
  onResetSchedule: () => Promise<void>;
  onCopyShareMessage: () => void;
}

export function AdminConfigModal({
  open,
  config,
  onClose,
  onSaveConfig,
  onResetSchedule,
  onCopyShareMessage,
}: AdminConfigModalProps) {
  if (!open) return null;

  return (
    <AdminConfigModalContent
      key={`${config.borrowerName}-${config.pinEnabled}-${config.accessPin}`}
      config={config}
      onClose={onClose}
      onSaveConfig={onSaveConfig}
      onResetSchedule={onResetSchedule}
      onCopyShareMessage={onCopyShareMessage}
    />
  );
}

interface AdminConfigModalContentProps {
  config: LoanConfig;
  onClose: () => void;
  onSaveConfig: (nextConfig: LoanConfig) => Promise<void>;
  onResetSchedule: () => Promise<void>;
  onCopyShareMessage: () => void;
}

function AdminConfigModalContent({
  config,
  onClose,
  onSaveConfig,
  onResetSchedule,
  onCopyShareMessage,
}: AdminConfigModalContentProps) {
  const [borrowerName, setBorrowerName] = useState(config.borrowerName);
  const [pinEnabled, setPinEnabled] = useState(config.pinEnabled);
  const [accessPin, setAccessPin] = useState(config.accessPin);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (pinEnabled && !/^\d{4}$/.test(accessPin)) {
      setError('El PIN debe tener exactamente 4 dígitos numéricos (ej. 1234).');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSaveConfig({
        ...config,
        borrowerName: borrowerName.trim() || 'Préstamo Personal',
        pinEnabled,
        accessPin: pinEnabled ? accessPin : config.accessPin,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la configuración.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setError(null);
    setSaving(true);
    try {
      await onResetSchedule();
      setConfirmReset(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo reiniciar el cronograma.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => !saving && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="config-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">
              Panel de Control
            </span>
            <h3 id="config-modal-title" className="text-lg font-bold text-slate-900">
              Configuración y Privacidad
            </h3>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Cerrar configuración"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
          <div>
            <label
              htmlFor="config-borrower-name"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Nombre del Deudor / Referencia del Préstamo
            </label>
            <input
              id="config-borrower-name"
              type="text"
              value={borrowerName}
              onChange={(e) => setBorrowerName(e.target.value)}
              placeholder="Ej. Préstamo Personal — Juan Pérez"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
            />
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <KeyRound className="w-4 h-4 text-[#1E3A8A] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Protección con PIN en Vista Pública
                  </p>
                  <p className="text-xs text-slate-500">
                    Solicita un PIN de 4 dígitos al abrir el enlace de solo lectura (`/`).
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={pinEnabled}
                onClick={() => setPinEnabled((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                  pinEnabled ? 'bg-[#10B981]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform ${
                    pinEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {pinEnabled && (
              <div>
                <label
                  htmlFor="config-access-pin"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  PIN numérico de 4 dígitos
                </label>
                <input
                  id="config-access-pin"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={accessPin}
                  onChange={(e) =>
                    setAccessPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                  }
                  placeholder="1234"
                  className="w-36 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-center text-lg font-bold tracking-[0.35em] text-[#1E3A8A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                />
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onCopyShareMessage();
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[#10B981] text-sm font-semibold transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>
              {copied
                ? 'Enlace y PIN copiados para WhatsApp'
                : 'Copiar enlace y mensaje de WhatsApp'}
            </span>
          </button>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Reset Schedule Option */}
          <div className="pt-3 border-t border-slate-100">
            {!confirmReset ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restablecer las 19 cuotas al estado inicial</span>
              </button>
            ) : (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 space-y-2">
                <p className="text-xs font-medium text-rose-800">
                  Esto reiniciará las 19 cuotas a estado inicial (Cuota 1 Próxima, 2-19 Pendientes) y limpiará pagos registrados.
                </p>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleReset}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Sí, restablecer
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-blue-950 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Guardar Cambios</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
