import { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Landmark,
  LayoutDashboard,
  Lock,
  LogOut,
  Receipt,
  Settings,
  Share2,
  Shield,
  Table2,
} from 'lucide-react';
import type { AppTab, DataBackendMode, LoanConfig } from '../types/loan';

interface HeaderBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  config: LoanConfig;
  isAdminMode: boolean;
  adminEmail?: string;
  backendMode: DataBackendMode;
  paidReceiptsCount: number;
  onExportPdf: () => void;
  onExportExcel: () => void;
  onShareWhatsApp: () => void;
  onLockPin?: () => void;
  onOpenConfig?: () => void;
  onSignOut?: () => void;
}

export function HeaderBar({
  activeTab,
  onSelectTab,
  config,
  isAdminMode,
  adminEmail,
  backendMode,
  paidReceiptsCount,
  onExportPdf,
  onExportExcel,
  onShareWhatsApp,
  onLockPin,
  onOpenConfig,
  onSignOut,
}: HeaderBarProps) {
  const [exportOpen, setExportOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const tabs: { id: AppTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
    { id: 'tabla', label: 'Tabla de Amortización', icon: Table2 },
    { id: 'simulador', label: 'Simulador', icon: Calculator },
    {
      id: 'comprobantes',
      label: 'Comprobantes',
      icon: Receipt,
      badge: paidReceiptsCount > 0 ? paidReceiptsCount : undefined,
    },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Top Row: Brand & Primary Actions */}
        <div className="py-3.5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#1E3A8A] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-bold text-[#1E3A8A] tracking-tight">
                    Seguimiento de Préstamo
                  </h1>
                  {isAdminMode ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#1E3A8A]/10 text-[#1E3A8A]">
                      <Shield className="w-3 h-3" />
                      Administrador
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-[#10B981] border border-emerald-200/60">
                      Solo Lectura
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                  <span className="font-medium text-slate-700">{config.borrowerName}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                    {backendMode === 'supabase' ? 'Sincronización en vivo' : 'Modo Demo Local'}
                  </span>
                  {isAdminMode && adminEmail && (
                    <>
                      <span className="hidden sm:inline">•</span>
                      <span className="hidden sm:inline text-slate-400">{adminEmail}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Export Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setExportOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-700 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#1E3A8A]" />
                <span>PDF / Excel</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {exportOpen && (
                <div className="absolute left-0 md:left-auto md:right-0 mt-1.5 w-52 bg-white border border-[#E2E8F0] rounded-xl shadow-lg py-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setExportOpen(false);
                      onExportPdf();
                    }}
                    className="w-full px-3.5 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-rose-600" />
                    <div>
                      <p className="font-medium">Descargar PDF</p>
                      <p className="text-[11px] text-slate-400">Estado de cuenta formal</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportOpen(false);
                      onExportExcel();
                    }}
                    className="w-full px-3.5 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#10B981]" />
                    <div>
                      <p className="font-medium">Descargar Excel</p>
                      <p className="text-[11px] text-slate-400">Tabla numérica (.xlsx)</p>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Share WhatsApp */}
            <button
              type="button"
              onClick={onShareWhatsApp}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs sm:text-sm font-medium transition-colors shadow-xs cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Compartir WhatsApp</span>
            </button>

            {!isAdminMode && config.pinEnabled && onLockPin && (
              <button
                type="button"
                onClick={onLockPin}
                title="Bloquear pantalla con PIN"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Bloquear</span>
              </button>
            )}

            {isAdminMode && onOpenConfig && (
              <button
                type="button"
                onClick={onOpenConfig}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-700 transition-colors cursor-pointer"
              >
                <Settings className="w-4 h-4 text-slate-600" />
                <span className="hidden sm:inline">Configurar</span>
              </button>
            )}

            {isAdminMode && onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                title="Cerrar sesión de administrador"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-xs sm:text-sm font-medium text-rose-700 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          aria-label="Secciones principales"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar -mb-px"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#1E3A8A] text-[#1E3A8A]'
                    : 'border-transparent text-[#64748B] hover:text-slate-800 hover:border-slate-300'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? 'text-[#1E3A8A]' : 'text-slate-400'
                  }`}
                />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                      isActive
                        ? 'bg-[#10B981]/15 text-[#10B981]'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
