import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useApp } from '../context/AppContext';
import { Download, Smartphone, X } from 'lucide-react';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { setNotification } = useApp();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0C5528] hover:bg-[#08381B] text-white px-3 py-1.5 text-xs font-semibold transition-ui cursor-pointer whitespace-nowrap shrink-0"
        title="Instalar aplicación en el dispositivo"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-[#F1F3F0] border border-[#E2E6E2] text-[#141E19] px-3 py-1.5 text-xs font-semibold transition-ui cursor-pointer whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#0C5528]" />
          <span>Instalar en iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 animate-backdrop-fade">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl border border-[#E2E6E2] text-[#141E19] animate-modal-pop">
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E6E2]">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#0C5528]" />
                  Instalar en iPhone / iPad
                </h3>
                <button
                  type="button"
                  aria-label="Cerrar guía de instalación"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-lg hover:bg-[#F1F3F0] text-[#5A6760] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-3 text-xs text-[#5A6760] space-y-2.5 leading-relaxed">
                <p>
                  1. Toca el botón <strong className="text-[#141E19]">Compartir</strong> en la barra inferior de Safari.
                </p>
                <p>
                  2. Desliza y selecciona <strong className="text-[#141E19]">"Agregar a Inicio"</strong>.
                </p>
                <p className="text-[#0C5528] bg-emerald-50/70 p-3 rounded-xl border border-emerald-200/80">
                  La aplicación quedará disponible en la pantalla de inicio para portería sin conexión.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-lg bg-[#0C5528] py-2.5 text-xs font-semibold text-white hover:bg-[#08381B] transition-ui cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setNotification(
          'Para instalar la aplicación, usa la opción del navegador "Instalar aplicación" o "Agregar a pantalla de inicio".',
          'info'
        );
      }}
      className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-[#F1F3F0] border border-[#E2E6E2] text-[#141E19] px-3 py-1.5 text-xs font-semibold transition-ui cursor-pointer whitespace-nowrap shrink-0"
      title="Instalar aplicación de escritorio o móvil"
    >
      <Download className="w-3.5 h-3.5 text-[#0C5528]" />
      <span>Instalar PWA</span>
    </button>
  );
};
