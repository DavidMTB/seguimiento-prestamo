import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Database, Loader2, Lock, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import type {
  AppTab,
  Installment,
  LoanConfig,
  PaymentPayload,
} from '../types/loan';
import {
  DEFAULT_LOAN_CONFIG,
  computeLoanSummary,
} from '../lib/amortization';
import {
  buildWhatsAppShareMessage,
  exportLoanToExcel,
  exportLoanToPdf,
} from '../lib/exportUtils';
import {
  BACKEND_MODE,
  fetchLoanData,
  getAdminSession,
  resetAllPayments,
  revertInstallmentPayment,
  saveInstallmentPayment,
  seedSupabaseIfEmpty,
  signOutAdmin,
  subscribeToAuthChanges,
  subscribeToLoanData,
  updateLoanConfig,
  type AdminUserSession,
} from '../services/loanRepository';
import { AdminConfigModal } from '../components/AdminConfigModal';
import { AdminLoginScreen } from '../components/AdminLoginScreen';
import { AmortizationTable } from '../components/AmortizationTable';
import { HeaderBar } from '../components/HeaderBar';
import { PaymentModal } from '../components/PaymentModal';
import { PinLockScreen } from '../components/PinLockScreen';
import { ReceiptModal } from '../components/ReceiptModal';
import { ReceiptsGallery } from '../components/ReceiptsGallery';
import { SimulatorSection } from '../components/SimulatorSection';
import { SummarySection } from '../components/SummarySection';

const PIN_SESSION_KEY = 'seguimiento_prestamo_pin_unlocked_v1';

interface LoanDashboardProps {
  mode: 'public' | 'admin';
}

export function LoanDashboard({ mode }: LoanDashboardProps) {
  const [activeTab, setActiveTab] = useState<AppTab>('resumen');
  const [config, setConfig] = useState<LoanConfig>(DEFAULT_LOAN_CONFIG);
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [needsCloudSeed, setNeedsCloudSeed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [adminSession, setAdminSession] = useState<AdminUserSession | null>(null);
  const [authChecked, setAuthChecked] = useState(mode !== 'admin');

  const [unlockedPinValue, setUnlockedPinValue] = useState<string | null>(() =>
    sessionStorage.getItem(PIN_SESSION_KEY),
  );

  // Modals
  const [receiptModalItem, setReceiptModalItem] = useState<Installment | null>(null);
  const [paymentModalItem, setPaymentModalItem] = useState<Installment | null>(null);
  const [configModalOpen, setConfigModalOpen] = useState(false);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const applySnapshot = useCallback(async () => {
    try {
      const snapshot = await fetchLoanData();
      setConfig(snapshot.config);
      setInstallments(snapshot.installments);
      setNeedsCloudSeed(snapshot.needsCloudSeed);
      setLoadError(null);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la información del préstamo.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Auth check for /admin
  useEffect(() => {
    if (mode !== 'admin') return;

    let mounted = true;
    void getAdminSession().then((session) => {
      if (!mounted) return;
      setAdminSession(session);
      setAuthChecked(true);
    });

    const unsubAuth = subscribeToAuthChanges((session) => {
      if (!mounted) return;
      setAdminSession(session);
    });

    return () => {
      mounted = false;
      unsubAuth();
    };
  }, [mode]);

  // Initial fetch & real-time subscription
  useEffect(() => {
    let active = true;
    const refresh = () => {
      void fetchLoanData()
        .then((snapshot) => {
          if (!active) return;
          setConfig(snapshot.config);
          setInstallments(snapshot.installments);
          setNeedsCloudSeed(snapshot.needsCloudSeed);
          setLoadError(null);
        })
        .catch((err) => {
          if (!active) return;
          setLoadError(
            err instanceof Error
              ? err.message
              : 'No se pudo cargar la información del préstamo.',
          );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    refresh();
    const unsubRealtime = subscribeToLoanData(refresh);
    return () => {
      active = false;
      unsubRealtime();
    };
  }, []);

  // Auto-seed cloud DB once admin logs in if it was empty
  useEffect(() => {
    if (mode === 'admin' && adminSession && needsCloudSeed) {
      void seedSupabaseIfEmpty().then(() => applySnapshot());
    }
  }, [mode, adminSession, needsCloudSeed, applySnapshot]);

  const isAdminMode = mode === 'admin' && Boolean(adminSession);
  const effectiveAuthReady = mode !== 'admin' || authChecked;

  const summary = useMemo(
    () => computeLoanSummary(installments, config),
    [installments, config],
  );

  const handleUnlockPin = () => {
    sessionStorage.setItem(PIN_SESSION_KEY, config.accessPin);
    setUnlockedPinValue(config.accessPin);
  };

  const handleLockPin = () => {
    sessionStorage.removeItem(PIN_SESSION_KEY);
    setUnlockedPinValue(null);
  };

  const handleExportPdf = async () => {
    try {
      await exportLoanToPdf(installments, config, summary);
      showToast('PDF generado y descargado.');
    } catch {
      showToast('No se pudo generar el PDF.');
    }
  };

  const handleExportExcel = async () => {
    try {
      await exportLoanToExcel(installments, config, summary);
      showToast('Excel (.xlsx) generado y descargado.');
    } catch {
      showToast('No se pudo generar el archivo Excel.');
    }
  };

  const handleShareWhatsApp = async () => {
    const publicUrl = `${window.location.origin}/`;
    const message = buildWhatsAppShareMessage(config, summary, publicUrl);
    try {
      await navigator.clipboard.writeText(message);
      showToast('Mensaje y enlace de WhatsApp copiados al portapapeles.');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = message;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
      showToast('Mensaje y enlace de WhatsApp copiados al portapapeles.');
    }
  };

  const handleSavePayment = async (payload: PaymentPayload) => {
    const updated = await saveInstallmentPayment(payload, installments);
    setInstallments(updated);
    showToast(`Pago de Cuota #${payload.installmentNumber} registrado correctamente.`);
  };

  const handleRevertPayment = async (installmentNumber: number) => {
    const updated = await revertInstallmentPayment(installmentNumber, installments);
    setInstallments(updated);
    showToast(`Pago de Cuota #${installmentNumber} revertido a pendiente.`);
  };

  const handleSaveConfig = async (nextConfig: LoanConfig) => {
    const saved = await updateLoanConfig(nextConfig);
    setConfig(saved);
    showToast('Configuración actualizada correctamente.');
  };

  const handleResetSchedule = async () => {
    const fresh = await resetAllPayments(config);
    setInstallments(fresh);
    showToast('Cronograma restablecido a las 19 cuotas iniciales.');
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    setAdminSession(null);
    showToast('Sesión de administrador cerrada.');
  };

  // Loading state
  if (loading || !effectiveAuthReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6">
        <Loader2 className="w-8 h-8 text-[#1E3A8A] animate-spin mb-3" />
        <p className="text-sm font-medium text-slate-600">
          Cargando Seguimiento de Préstamo...
        </p>
      </div>
    );
  }

  // Error state
  if (loadError) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-rose-200 rounded-2xl shadow-sm p-6 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">Error de conexión</h1>
          <p className="text-sm text-slate-600">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void applySnapshot();
            }}
            className="px-4 py-2 rounded-xl bg-[#1E3A8A] text-white text-sm font-semibold cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  // Admin Login Gate on /admin
  if (mode === 'admin' && !adminSession) {
    return (
      <AdminLoginScreen
        backendMode={BACKEND_MODE}
        onAuthenticated={(session) => {
          setAdminSession(session);
          void applySnapshot();
        }}
      />
    );
  }

  // Cloud DB Empty Before Admin Initializes
  if (needsCloudSeed && mode === 'public') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6 text-center space-y-3">
          <Database className="w-10 h-10 text-[#1E3A8A] mx-auto" />
          <h1 className="text-lg font-bold text-[#1E3A8A]">
            Base de datos lista para inicializar
          </h1>
          <p className="text-sm text-slate-600">
            Inicia sesión en el panel administrador para cargar automáticamente las 19 cuotas iniciales del préstamo.
          </p>
          <Link
            to="/admin"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#1E3A8A] text-white text-sm font-semibold"
          >
            Ir a Acceso Administrador
          </Link>
        </div>
      </div>
    );
  }

  // Debtor PIN Gate on /
  const requiresPinUnlock =
    mode === 'public' &&
    config.pinEnabled &&
    unlockedPinValue !== config.accessPin;

  if (requiresPinUnlock) {
    return (
      <PinLockScreen
        expectedPin={config.accessPin}
        borrowerName={config.borrowerName}
        onUnlock={handleUnlockPin}
      />
    );
  }

  const paidReceiptsCount = installments.filter((r) => r.status === 'PAID').length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <HeaderBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        config={config}
        isAdminMode={isAdminMode}
        adminEmail={adminSession?.email}
        backendMode={BACKEND_MODE}
        paidReceiptsCount={paidReceiptsCount}
        onExportPdf={() => void handleExportPdf()}
        onExportExcel={() => void handleExportExcel()}
        onShareWhatsApp={handleShareWhatsApp}
        onLockPin={config.pinEnabled ? handleLockPin : undefined}
        onOpenConfig={() => setConfigModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7">
        {activeTab === 'resumen' && (
          <SummarySection
            installments={installments}
            config={config}
            summary={summary}
            isAdminMode={isAdminMode}
            onGoToTable={() => setActiveTab('tabla')}
            onOpenPayModal={(item) => setPaymentModalItem(item)}
          />
        )}

        {activeTab === 'tabla' && (
          <AmortizationTable
            installments={installments}
            config={config}
            isAdminMode={isAdminMode}
            onViewReceipt={(item) => setReceiptModalItem(item)}
            onRegisterPayment={(item) => setPaymentModalItem(item)}
            onEditPayment={(item) => setPaymentModalItem(item)}
          />
        )}

        {activeTab === 'simulador' && (
          <SimulatorSection installments={installments} config={config} />
        )}

        {activeTab === 'comprobantes' && (
          <ReceiptsGallery
            installments={installments}
            onOpenReceipt={(item) => setReceiptModalItem(item)}
          />
        )}
      </main>

      {/* Discreet Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p className="text-center sm:text-left">
            Seguimiento de Préstamo · Método Francés · Tasa {(config.interestRate * 100).toFixed(0)}% sobre saldo
          </p>
          <div className="flex items-center gap-4">
            {isAdminMode ? (
              <Link
                to="/"
                className="font-medium text-slate-500 hover:text-[#1E3A8A] transition-colors"
              >
                Ver Vista Pública (Solo Lectura)
              </Link>
            ) : (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1 font-medium text-slate-400 hover:text-[#1E3A8A] transition-colors"
              >
                <Lock className="w-3 h-3" />
                <span>Acceso Admin</span>
              </Link>
            )}
          </div>
        </div>
      </footer>

      {/* Receipt Audit Modal (Admin & Debtor) */}
      <ReceiptModal
        installment={receiptModalItem}
        onClose={() => setReceiptModalItem(null)}
      />

      {/* Payment Modal (Admin Only) */}
      {isAdminMode && (
        <PaymentModal
          installment={paymentModalItem}
          onClose={() => setPaymentModalItem(null)}
          onSavePayment={handleSavePayment}
          onRevertPayment={handleRevertPayment}
        />
      )}

      {/* Admin Config Modal (Admin Only) */}
      {isAdminMode && (
        <AdminConfigModal
          open={configModalOpen}
          config={config}
          onClose={() => setConfigModalOpen(false)}
          onSaveConfig={handleSaveConfig}
          onResetSchedule={handleResetSchedule}
          onCopyShareMessage={handleShareWhatsApp}
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs sm:text-sm font-medium flex items-center gap-2 max-w-[92vw]"
        >
          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
