import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { INSTITUTION_CONFIG } from '../config/systemConfig';
import { getRoleDisplayLabel } from '../utils/formatters';
import {
  GraduationCap,
  Gauge,
  Clock,
  CalendarPlus,
  Users,
  CheckCircle2,
  Inbox,
  FileSpreadsheet,
  Settings,
  UserCheck,
  CalendarRange,
  LogOut,
  QrCode,
  X,
} from 'lucide-react';

interface NavbarProps {
  currentView: string;
  currentTipoRegistro?: string;
  onNavigate: (view: string, params?: any) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavGroup {
  label: string;
  items: {
    id: string;
    label: string;
    view: string;
    params?: any;
    icon: React.FC<{ className?: string }>;
    match: () => boolean;
  }[];
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  currentTipoRegistro,
  onNavigate,
  mobileOpen,
  onCloseMobile,
}) => {
  const { currentUser, logout } = useApp();
  const [logoError, setLogoError] = useState(false);

  const isDirectivo = currentUser?.rol === 'directivo';
  const canReviewSolicitudes = isDirectivo || currentUser?.rol === 'administrativo';

  const handleNav = (view: string, params?: any) => {
    onNavigate(view, params);
    onCloseMobile();
  };

  const navGroups: NavGroup[] = isDirectivo
    ? [
        {
          label: 'Principal',
          items: [
            {
              id: 'director',
              label: 'Resumen',
              view: 'director',
              icon: Gauge,
              match: () => currentView === 'director',
            },
            {
              id: 'qr_station',
              label: 'Estación QR',
              view: 'qr_station',
              icon: QrCode,
              match: () => currentView === 'qr_station',
            },
          ],
        },
        {
          label: 'Organización',
          items: [
            {
              id: 'usuarios',
              label: 'Personal y nómina',
              view: 'usuarios',
              icon: Users,
              match: () => currentView === 'usuarios',
            },
            {
              id: 'horarios',
              label: 'Horarios y cátedras',
              view: 'horarios',
              icon: Clock,
              match: () => currentView === 'horarios',
            },
            {
              id: 'planificacion',
              label: 'Planificación',
              view: 'planificacion',
              icon: CalendarPlus,
              match: () => currentView === 'planificacion',
            },
          ],
        },
        {
          label: 'Control y Auditoría',
          items: [
            {
              id: 'reporte-asistencias',
              label: 'Asistencias',
              view: 'reporte',
              params: { tipo_registro: 'asistencias' },
              icon: CheckCircle2,
              match: () => currentView === 'reporte' && currentTipoRegistro === 'asistencias',
            },
            {
              id: 'solicitudes',
              label: 'Solicitudes y permisos',
              view: 'solicitudes',
              icon: Inbox,
              match: () => currentView === 'solicitudes',
            },
            {
              id: 'reporte-todos',
              label: 'Libro completo',
              view: 'reporte',
              params: { tipo_registro: 'todos' },
              icon: FileSpreadsheet,
              match: () =>
                currentView === 'reporte' &&
                (!currentTipoRegistro || currentTipoRegistro === 'todos'),
            },
          ],
        },
        {
          label: 'Sistema',
          items: [
            {
              id: 'configuracion',
              label: 'Parámetros',
              view: 'configuracion',
              icon: Settings,
              match: () => currentView === 'configuracion',
            },
          ],
        },
      ]
    : [
        {
          label: 'Mi Portal',
          items: [
            {
              id: 'personal',
              label: 'Mi asistencia',
              view: 'personal',
              icon: UserCheck,
              match: () => currentView === 'personal',
            },
            {
              id: 'personal_horario',
              label: 'Mis clases y horario',
              view: 'personal_horario',
              icon: CalendarRange,
              match: () => currentView === 'personal_horario',
            },
            ...(canReviewSolicitudes
              ? [
                  {
                    id: 'solicitudes-admin',
                    label: 'Solicitudes y permisos',
                    view: 'solicitudes',
                    icon: Inbox,
                    match: () => currentView === 'solicitudes',
                  },
                ]
              : []),
          ],
        },
      ];

  const railContent = (
    <div className="flex flex-col h-full bg-[#0A361C] text-white select-none">
      {/* Brand Block */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => handleNav(isDirectivo ? 'director' : 'personal')}
          className="flex items-center gap-3 text-left cursor-pointer group min-w-0"
        >
          <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0 overflow-hidden">
            {!logoError ? (
              <img
                src="/img/logo.png"
                alt={`Escudo ${INSTITUTION_CONFIG.shortName}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-7 h-7 object-contain"
              />
            ) : (
              <GraduationCap className="w-5 h-5 text-amber-300" />
            )}
          </div>
          <div className="min-w-0">
            <span className="font-serif-editorial font-bold text-base tracking-tight text-white block leading-tight truncate group-hover:text-amber-300 transition-ui">
              {INSTITUTION_CONFIG.shortName}
            </span>
            <span className="text-[11px] text-emerald-200/75 block truncate">
              U.E. La Constancia
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Cerrar menú lateral"
          className="lg:hidden p-1.5 rounded-lg text-emerald-100/80 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map(group => (
          <div key={group.label} className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-semibold text-emerald-200/55">
              {group.label}
            </div>
            {group.items.map(item => {
              const Icon = item.icon;
              const active = item.match();
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.view, item.params)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-ui cursor-pointer whitespace-nowrap shrink-0 text-left ${
                    active
                      ? 'bg-white/15 text-white font-semibold shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]'
                      : 'text-emerald-100/80 hover:text-white hover:bg-white/8 hover:translate-x-0.5 font-medium'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-amber-300' : 'text-emerald-200/70'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-white/10 shrink-0 space-y-2">
        <div className="px-2.5 py-2 rounded-lg bg-white/6 border border-white/10">
          <div className="text-xs font-semibold text-white truncate">
            {currentUser?.nombre} {currentUser?.apellido}
          </div>
          <div className="text-[11px] text-emerald-200/75 truncate mt-0.5">
            {getRoleDisplayLabel(currentUser?.rol || 'personal')}
            {currentUser?.departamento ? ` · ${currentUser.departamento}` : ''}
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-emerald-100 hover:text-white bg-white/8 hover:bg-red-600/80 transition-ui cursor-pointer whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#082A16] no-print sticky top-0 h-screen">
        {railContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px] animate-backdrop-fade"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] h-full shadow-2xl z-10 animate-drawer-in">
            {railContent}
          </aside>
        </div>
      )}
    </>
  );
};
