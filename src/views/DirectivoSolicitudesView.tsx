import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { StatusTag } from '../components/StatusTag';
import { PdfAttachmentBadge } from '../components/PdfAttachmentBadge';
import { ConfirmApproveModal, PendingApprovalItem } from '../components/ConfirmApproveModal';
import { formatDateDMY, getAttendanceStatusPresentation } from '../utils/formatters';
import {
  ArrowLeft,
  FileHeart,
  CalendarCheck,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

interface DirectivoSolicitudesViewProps {
  onNavigate: (view: string) => void;
}

export const DirectivoSolicitudesView: React.FC<DirectivoSolicitudesViewProps> = ({ onNavigate }) => {
  const {
    currentUser,
    attendances,
    permissions,
    users,
    aprobarInasistencia,
    rechazarInasistencia,
    resolverPermiso,
  } = useApp();

  const isDirectivo = currentUser?.rol === 'directivo';

  const [tipoFiltro, setTipoFiltro] = useState<'todos' | 'justificaciones' | 'permisos'>('todos');
  const [estadoFiltro, setEstadoFiltro] = useState<string>('todos');
  const [pendingApproval, setPendingApproval] = useState<PendingApprovalItem | null>(null);

  const handleConfirmApproval = () => {
    if (!pendingApproval) return;
    if (pendingApproval.kind === 'justificacion') {
      aprobarInasistencia(pendingApproval.id);
    } else {
      resolverPermiso(pendingApproval.id, 'aprobar');
    }
    setPendingApproval(null);
  };

  const justificaciones = useMemo(() => {
    return attendances
      .filter(a => {
        const isJust = [
          'Inasistencia Reportada',
          'Inasistencia Aprobada',
          'Inasistencia Rechazada',
          'Ausente',
        ].includes(a.estado);

        if (!isJust) return false;

        if (estadoFiltro === 'Pendiente' || estadoFiltro === 'Inasistencia Reportada') {
          return a.estado === 'Inasistencia Reportada';
        }
        if (estadoFiltro === 'Aprobado') {
          return a.estado === 'Inasistencia Aprobada';
        }
        if (estadoFiltro === 'Rechazado') {
          return a.estado === 'Inasistencia Rechazada';
        }
        return true;
      })
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
  }, [attendances, estadoFiltro]);

  const permisosFiltrados = useMemo(() => {
    return permissions
      .filter(p => {
        if (estadoFiltro === 'Pendiente' || estadoFiltro === 'Inasistencia Reportada') {
          return p.estado === 'Pendiente';
        }
        if (estadoFiltro === 'Aprobado') {
          return p.estado === 'Aprobado';
        }
        if (estadoFiltro === 'Rechazado') {
          return p.estado === 'Rechazado';
        }
        return true;
      })
      .sort((a, b) => b.fecha_inicio.localeCompare(a.fecha_inicio) || b.id - a.id);
  }, [permissions, estadoFiltro]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E2E6E2]">
        <div>
          <h1 className="text-2xl font-bold text-[#141E19] tracking-tight">
            Justificaciones y Permisos
          </h1>
          <p className="text-sm text-[#5A6760] mt-1">
            Revisión y resolución formal de solicitudes presentadas por el personal
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate(isDirectivo ? 'director' : 'personal')}
          className="px-3.5 py-2 border border-[#E2E6E2] bg-white hover:bg-[#F1F3F0] text-[#141E19] font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-ui cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isDirectivo ? 'Volver a resumen' : 'Volver a mi portal'}</span>
        </button>
      </div>

      {/* Filters */}
      <section className="surface-panel p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label htmlFor="sol-tipo" className="block font-semibold text-[#141E19] mb-1">
            Mostrar
          </label>
          <select
            id="sol-tipo"
            value={tipoFiltro}
            onChange={e => setTipoFiltro(e.target.value as any)}
            className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
          >
            <option value="todos">Justificaciones y permisos</option>
            <option value="justificaciones">Solo justificaciones de inasistencia</option>
            <option value="permisos">Solo permisos del personal</option>
          </select>
        </div>

        <div>
          <label htmlFor="sol-estado" className="block font-semibold text-[#141E19] mb-1">
            Estado
          </label>
          <select
            id="sol-estado"
            value={estadoFiltro}
            onChange={e => setEstadoFiltro(e.target.value)}
            className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
          >
            <option value="todos">Todos los estados</option>
            <option value="Pendiente">Pendientes de revisión</option>
            <option value="Aprobado">Aprobados</option>
            <option value="Rechazado">Rechazados</option>
          </select>
        </div>
      </section>

      {/* Section 1: Justificaciones de Inasistencia */}
      {(tipoFiltro === 'todos' || tipoFiltro === 'justificaciones') && (
        <section className="surface-panel overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E6E2] flex items-center justify-between bg-[#F6F7F5]/60">
            <h2 className="text-sm font-bold text-[#141E19] flex items-center gap-2">
              <FileHeart className="w-4 h-4 text-[#DF5C12]" />
              <span>Justificaciones de inasistencia</span>
            </h2>
            <span className="text-xs font-mono-tabular font-semibold text-[#5A6760]">
              {justificaciones.length} registro(s)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#F6F7F5] text-[#5A6760] font-semibold border-b border-[#E2E6E2] text-[11px]">
                  <th className="py-3 px-4">Persona</th>
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Motivo y observaciones</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6E2]">
                {justificaciones.length > 0 ? (
                  justificaciones.map(item => {
                    const user = users.find(u => u.id === item.usuario_id);
                    const status = getAttendanceStatusPresentation(item.estado);
                    return (
                      <tr key={item.id} className="hover:bg-[#F6F7F5]/60 transition-ui">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#141E19]">
                            {user ? `${user.apellido}, ${user.nombre}` : `Usuario #${item.usuario_id}`}
                          </div>
                          <div className="text-[11px] text-[#5A6760] font-mono-tabular">
                            {user?.correo}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-[#141E19] whitespace-nowrap">
                          {formatDateDMY(item.fecha)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#141E19] capitalize">
                            {item.motivo || 'Sin motivo'}
                          </div>
                          {item.observaciones && (
                            <div className="text-[11px] text-[#5A6760] mt-0.5">
                              {item.observaciones}
                            </div>
                          )}
                          {item.archivo_adjunto && (
                            <PdfAttachmentBadge rawAttachment={item.archivo_adjunto} />
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusTag label={status.label} tone={status.tone} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {item.estado === 'Inasistencia Reportada' ? (
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingApproval({
                                    kind: 'justificacion',
                                    id: item.id,
                                    personName: user
                                      ? `${user.apellido}, ${user.nombre}`
                                      : `Usuario #${item.usuario_id}`,
                                    dateLabel: formatDateDMY(item.fecha),
                                    motivo: item.motivo || 'Sin motivo',
                                    observaciones: item.observaciones,
                                  })
                                }
                                className="px-2.5 py-1.5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold rounded-lg text-xs transition-ui cursor-pointer inline-flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Aprobar</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => rechazarInasistencia(item.id)}
                                className="px-2.5 py-1.5 border border-[#E2E6E2] text-red-700 hover:bg-red-50 font-semibold rounded-lg text-xs transition-ui cursor-pointer inline-flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Rechazar</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#5A6760]">Resuelto</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-[#5A6760]">
                      No hay justificaciones para los filtros seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Section 2: Permisos del Personal */}
      {(tipoFiltro === 'todos' || tipoFiltro === 'permisos') && (
        <section className="surface-panel overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E6E2] flex items-center justify-between bg-[#F6F7F5]/60">
            <h2 className="text-sm font-bold text-[#141E19] flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-[#0C5528]" />
              <span>Permisos solicitados por el personal</span>
            </h2>
            <span className="text-xs font-mono-tabular font-semibold text-[#5A6760]">
              {permisosFiltrados.length} registro(s)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#F6F7F5] text-[#5A6760] font-semibold border-b border-[#E2E6E2] text-[11px]">
                  <th className="py-3 px-4">Persona</th>
                  <th className="py-3 px-4">Período</th>
                  <th className="py-3 px-4">Motivo y observaciones</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6E2]">
                {permisosFiltrados.length > 0 ? (
                  permisosFiltrados.map(permiso => {
                    const user = users.find(u => u.id === permiso.usuario_id);
                    const status = getAttendanceStatusPresentation(permiso.estado);
                    return (
                      <tr key={permiso.id} className="hover:bg-[#F6F7F5]/60 transition-ui">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#141E19]">
                            {user ? `${user.apellido}, ${user.nombre}` : `Usuario #${permiso.usuario_id}`}
                          </div>
                          <div className="text-[11px] text-[#5A6760] font-mono-tabular">
                            {user?.correo}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-[#141E19] whitespace-nowrap">
                          {formatDateDMY(permiso.fecha_inicio)} – {formatDateDMY(permiso.fecha_fin)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#141E19] capitalize">
                            {permiso.motivo}
                          </div>
                          {permiso.observaciones && (
                            <div className="text-[11px] text-[#5A6760] mt-0.5">
                              {permiso.observaciones}
                            </div>
                          )}
                          {permiso.archivo_adjunto && (
                            <PdfAttachmentBadge rawAttachment={permiso.archivo_adjunto} />
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusTag label={status.label} tone={status.tone} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {permiso.estado === 'Pendiente' ? (
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingApproval({
                                    kind: 'permiso',
                                    id: permiso.id,
                                    personName: user
                                      ? `${user.apellido}, ${user.nombre}`
                                      : `Usuario #${permiso.usuario_id}`,
                                    dateLabel: `${formatDateDMY(permiso.fecha_inicio)} – ${formatDateDMY(permiso.fecha_fin)}`,
                                    motivo: permiso.motivo,
                                    observaciones: permiso.observaciones,
                                  })
                                }
                                className="px-2.5 py-1.5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold rounded-lg text-xs transition-ui cursor-pointer inline-flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Aprobar</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => resolverPermiso(permiso.id, 'rechazar')}
                                className="px-2.5 py-1.5 border border-[#E2E6E2] text-red-700 hover:bg-red-50 font-semibold rounded-lg text-xs transition-ui cursor-pointer inline-flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Rechazar</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#5A6760]">Resuelto</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-[#5A6760]">
                      No hay permisos solicitados para los filtros seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ConfirmApproveModal
        item={pendingApproval}
        onCancel={() => setPendingApproval(null)}
        onConfirm={handleConfirmApproval}
      />
    </div>
  );
};
