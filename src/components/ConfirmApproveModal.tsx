import React from 'react';
import { CheckCircle2, X } from 'lucide-react';

export interface PendingApprovalItem {
  kind: 'justificacion' | 'permiso';
  id: number;
  personName: string;
  dateLabel: string;
  motivo: string;
  observaciones?: string;
}

interface ConfirmApproveModalProps {
  item: PendingApprovalItem | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmApproveModal: React.FC<ConfirmApproveModalProps> = ({
  item,
  onCancel,
  onConfirm,
}) => {
  if (!item) return null;

  const isJustificacion = item.kind === 'justificacion';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4 animate-backdrop-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-approve-title"
    >
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-[#E2E6E2] animate-modal-pop">
        <div className="bg-[#0A361C] text-white px-5 py-4 flex items-center justify-between">
          <h3 id="confirm-approve-title" className="font-semibold text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            <span>
              {isJustificacion
                ? 'Confirmar aprobación de justificación'
                : 'Confirmar aprobación de permiso'}
            </span>
          </h3>
          <button
            type="button"
            aria-label="Cerrar confirmación"
            onClick={onCancel}
            className="p-1 text-white/80 hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <p className="text-sm text-[#141E19] leading-relaxed">
            {isJustificacion
              ? '¿Estás seguro de que deseas aprobar esta justificación de inasistencia?'
              : '¿Estás seguro de que deseas aprobar esta solicitud de permiso?'}
          </p>

          <div className="p-3.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-xl space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#5A6760]">Personal</span>
              <span className="font-semibold text-[#141E19] text-right">{item.personName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#5A6760]">
                {isJustificacion ? 'Fecha' : 'Período'}
              </span>
              <span className="font-mono-tabular font-medium text-[#141E19] text-right">
                {item.dateLabel}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#5A6760]">Motivo</span>
              <span className="font-medium text-[#141E19] capitalize text-right">
                {item.motivo}
              </span>
            </div>
            {item.observaciones && (
              <div className="pt-2 border-t border-[#E2E6E2] text-[11px] text-[#5A6760] italic">
                "{item.observaciones}"
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E6E2]">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 border border-[#E2E6E2] bg-white hover:bg-[#F6F7F5] text-[#141E19] font-semibold rounded-lg text-xs transition-ui cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="px-4 py-2 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold rounded-lg text-xs transition-ui cursor-pointer inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirmar aprobación</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
