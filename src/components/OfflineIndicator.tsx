import React from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-3 rounded-xl bg-[#1C1917] text-white px-4 py-2.5 text-xs border border-amber-500/40 shadow-lg max-w-sm"
    >
      <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
      <div className="min-w-0">
        <span className="font-semibold block leading-tight text-amber-300">
          Modo Portería Offline Activo
        </span>
        <span className="block text-[11px] text-slate-300 leading-snug mt-0.5">
          Los escaneos QR se guardan localmente hasta recuperar conexión.
        </span>
      </div>
    </div>
  );
};
