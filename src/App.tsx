import React, { useState } from 'react';
import { useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { PWAInstallButton } from './components/PWAInstallButton';
import { DirectorDashboard } from './views/DirectorDashboard';
import { QRStationView } from './views/QRStationView';
import { ReporteView } from './views/ReporteView';
import { DirectivoSolicitudesView } from './views/DirectivoSolicitudesView';
import { HorariosView } from './views/HorariosView';
import { PlanificacionView } from './views/PlanificacionView';
import { UsuariosView } from './views/UsuariosView';
import { ConfiguracionView } from './views/ConfiguracionView';
import { PersonalDashboard } from './views/PersonalDashboard';
import { PersonalHorarioView } from './views/PersonalHorarioView';
import { LoginView } from './views/LoginView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { getViewTitleMeta } from './utils/formatters';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X, Menu, QrCode } from 'lucide-react';

export const AppContent: React.FC = () => {
  const { currentUser, authReady, activeNotification, clearNotification } = useApp();

  const [currentView, setCurrentView] = useState<string>('director');
  const [navParams, setNavParams] = useState<any>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  React.useEffect(() => {
    if (currentUser) {
      setCurrentView(currentUser.rol === 'directivo' ? 'director' : 'personal');
    }
  }, [currentUser?.id, currentUser?.rol]);

  const handleNavigate = (view: string, params?: any) => {
    setCurrentView(view);
    setNavParams(params || {});
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F7F5] flex items-center justify-center p-6">
        <div className="bg-white border border-[#E2E6E2] rounded-xl px-6 py-4 text-sm font-medium text-[#5A6760]">
          Cargando portal institucional...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginView />;
  }

  const isDirectivo = currentUser.rol === 'directivo';
  const canReviewSolicitudes = isDirectivo || currentUser.rol === 'administrativo';
  const viewMeta = getViewTitleMeta(currentView);
  const todayLabel = new Date().toLocaleDateString('es-VE', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const renderView = () => {
    switch (currentView) {
      case 'director':
        return isDirectivo ? (
          <DirectorDashboard onNavigate={handleNavigate} />
        ) : (
          <PersonalDashboard onNavigate={handleNavigate} />
        );
      case 'personal':
        return <PersonalDashboard onNavigate={handleNavigate} />;
      case 'personal_horario':
        return <PersonalHorarioView />;
      case 'qr_station':
        return <QRStationView onNavigate={handleNavigate} />;
      case 'reporte':
        return (
          <ReporteView
            onNavigate={handleNavigate}
            initialTipoRegistro={navParams?.tipo_registro || 'todos'}
          />
        );
      case 'solicitudes':
        return canReviewSolicitudes ? (
          <DirectivoSolicitudesView onNavigate={handleNavigate} />
        ) : (
          <PersonalDashboard onNavigate={handleNavigate} />
        );
      case 'horarios':
        return <HorariosView onNavigate={handleNavigate} initialUsuarioId={navParams?.usuario_id} />;
      case 'planificacion':
        return <PlanificacionView />;
      case 'usuarios':
        return <UsuariosView />;
      case 'configuracion':
        return <ConfiguracionView />;
      default:
        return isDirectivo ? (
          <DirectorDashboard onNavigate={handleNavigate} />
        ) : (
          <PersonalDashboard onNavigate={handleNavigate} />
        );
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F6F7F5] text-[#141E19]">
      <Navbar
        currentView={currentView}
        currentTipoRegistro={navParams?.tipo_registro}
        onNavigate={handleNavigate}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Workspace Header */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-sm border-b border-[#E2E6E2] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú de navegación"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#141E19] hover:bg-[#F1F3F0] transition-ui cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs min-w-0">
              <span className="hidden sm:inline text-[#5A6760] font-medium whitespace-nowrap">
                {viewMeta.section}
              </span>
              <span className="hidden sm:inline text-[#C8D0C8]" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#141E19] truncate">
                {viewMeta.title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs text-[#5A6760] font-mono-tabular whitespace-nowrap">
              {todayLabel}
            </span>
            <PWAInstallButton />
            {isDirectivo && currentView !== 'qr_station' && (
              <button
                type="button"
                onClick={() => handleNavigate('qr_station')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0C5528] hover:bg-[#08381B] text-white px-3 py-1.5 text-xs font-semibold transition-ui cursor-pointer whitespace-nowrap shrink-0"
              >
                <QrCode className="w-3.5 h-3.5 text-amber-300" />
                <span>Estación QR</span>
              </button>
            )}
          </div>
        </header>

        {/* Global Notification Bar */}
        {activeNotification && (
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4 no-print animate-toast-in">
            <div
              role="status"
              className={`px-4 py-3 rounded-xl text-xs font-medium flex items-center justify-between gap-3 border ${
                activeNotification.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : activeNotification.type === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-950'
                  : activeNotification.type === 'danger'
                  ? 'bg-red-50 border-red-200 text-red-950'
                  : 'bg-sky-50 border-sky-200 text-sky-950'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {activeNotification.type === 'success' && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                )}
                {activeNotification.type === 'warning' && (
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                )}
                {activeNotification.type === 'danger' && (
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
                )}
                {activeNotification.type === 'info' && (
                  <Info className="w-4 h-4 text-sky-700 shrink-0" />
                )}
                <span>{activeNotification.message}</span>
              </div>
              <button
                type="button"
                aria-label="Cerrar notificación"
                onClick={clearNotification}
                className="p-1 hover:bg-black/5 rounded-lg transition-ui cursor-pointer text-[#5A6760] shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <OfflineIndicator />

        <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex-1">
          <div key={currentView} className="animate-view-enter">
            {renderView()}
          </div>
        </main>

        <footer className="mt-auto py-4 border-t border-[#E2E6E2] bg-white/70 text-xs text-[#5A6760] no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-[#141E19]">U.E. "La Constancia"</span>
              <span className="mx-2 text-[#C8D0C8]" aria-hidden="true">·</span>
              <span>Sistema de Control de Asistencias y Horarios</span>
            </div>
            <div className="text-[11px] font-mono-tabular">Año Lectivo 2026</div>
          </div>
        </footer>
      </div>
    </div>
  );
};
