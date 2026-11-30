import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { AsistenciaDiaria } from '../types';
import { StatusTag } from '../components/StatusTag';
import { PdfAttachmentBadge } from '../components/PdfAttachmentBadge';
import {
  formatDateDMY,
  formatTimeShort,
  getAttendanceStatusPresentation,
  getRoleDisplayLabel,
} from '../utils/formatters';
import {
  ArrowLeft,
  Download,
  Printer,
  Clock,
  FileHeart,
  Search,
  Eye,
  X,
} from 'lucide-react';

interface ReporteViewProps {
  onNavigate: (view: string) => void;
  initialTipoRegistro?: string;
}

export const ReporteView: React.FC<ReporteViewProps> = ({
  onNavigate,
  initialTipoRegistro = 'todos',
}) => {
  const { attendances, users } = useApp();

  const [rolFiltro, setRolFiltro] = useState<string>('todos');
  const [usuarioIdFiltro, setUsuarioIdFiltro] = useState<string>('todos');
  const [tipoRegistro, setTipoRegistro] = useState<string>(initialTipoRegistro);
  const [fechaInicio, setFechaInicio] = useState<string>('');
  const [fechaFin, setFechaFin] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const [selectedJustification, setSelectedJustification] = useState<AsistenciaDiaria | null>(null);

  useEffect(() => {
    setTipoRegistro(initialTipoRegistro);
  }, [initialTipoRegistro]);

  const hasActiveFilters =
    rolFiltro !== 'todos' ||
    usuarioIdFiltro !== 'todos' ||
    tipoRegistro !== 'todos' ||
    Boolean(fechaInicio) ||
    Boolean(fechaFin) ||
    Boolean(searchTerm.trim());

  const clearFilters = () => {
    setRolFiltro('todos');
    setUsuarioIdFiltro('todos');
    setTipoRegistro('todos');
    setFechaInicio('');
    setFechaFin('');
    setSearchTerm('');
  };

  const filteredAttendances = useMemo(() => {
    return attendances
      .filter(item => {
        const user = users.find(u => u.id === item.usuario_id);

        if (rolFiltro !== 'todos' && user?.rol !== rolFiltro) return false;
        if (usuarioIdFiltro !== 'todos' && String(item.usuario_id) !== usuarioIdFiltro) return false;

        const isInasistencia = [
          'Ausente',
          'Inasistencia Reportada',
          'Inasistencia Aprobada',
          'Inasistencia Rechazada',
        ].includes(item.estado);

        if (tipoRegistro === 'inasistencias' && !isInasistencia) return false;
        if (tipoRegistro === 'asistencias' && isInasistencia) return false;

        if (fechaInicio && item.fecha < fechaInicio) return false;
        if (fechaFin && item.fecha > fechaFin) return false;

        if (searchTerm.trim()) {
          if (!user) return false;
          const term = searchTerm.toLowerCase();
          const fullName = `${user.nombre} ${user.apellido}`.toLowerCase();
          const email = user.correo.toLowerCase();
          if (!fullName.includes(term) && !email.includes(term)) return false;
        }

        return true;
      })
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
  }, [attendances, users, rolFiltro, usuarioIdFiltro, tipoRegistro, fechaInicio, fechaFin, searchTerm]);

  const handleExportCSV = () => {
    const headers = [
      'Fecha',
      'Funcionario',
      'Correo',
      'Rol',
      'Hora Registro',
      'Retraso (min)',
      'Estatus',
      'Motivo',
    ];
    const rows = filteredAttendances.map(item => {
      const u = users.find(usr => usr.id === item.usuario_id);
      return [
        item.fecha,
        u ? `"${u.apellido}, ${u.nombre}"` : 'Desconocido',
        u ? u.correo : '',
        u ? u.rol : '',
        item.hora_registro ? item.hora_registro.split('T')[1] || item.hora_registro : '',
        item.minutos_retraso,
        `"${item.estado}"`,
        item.motivo ? `"${item.motivo}"` : '',
      ];
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Libro_Asistencia_Constancia_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E2E6E2]">
        <div>
          <h1 className="text-2xl font-bold text-[#141E19] tracking-tight">
            {tipoRegistro === 'inasistencias'
              ? 'Libro de Inasistencias'
              : tipoRegistro === 'asistencias'
              ? 'Libro de Asistencias'
              : 'Libro Digital de Asistencia'}
          </h1>
          <p className="text-sm text-[#5A6760] mt-1">
            Auditoría cronológica de ingresos, retrasos y justificaciones escolares
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => onNavigate('director')}
            className="px-3.5 py-2 border border-[#E2E6E2] bg-white hover:bg-[#F1F3F0] text-[#141E19] font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-ui cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Resumen</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-ui cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Exportar CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-[#141E19] hover:bg-[#23312A] text-white font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-ui cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-amber-300" />
            <span>Imprimir</span>
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      <section className="surface-panel p-5 space-y-4 no-print">
        <div className="flex items-center justify-between pb-2 border-b border-[#E2E6E2] gap-2">
          <span className="text-xs font-bold text-[#141E19]">Filtros de búsqueda</span>
          <div className="flex items-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-[#0C5528] hover:underline cursor-pointer"
              >
                Limpiar filtros
              </button>
            )}
            <span className="text-xs text-[#5A6760] font-mono-tabular">
              {filteredAttendances.length} registro(s)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <label htmlFor="rep-rol" className="block font-semibold text-[#141E19] mb-1">
              Rol
            </label>
            <select
              id="rep-rol"
              value={rolFiltro}
              onChange={e => setRolFiltro(e.target.value)}
              className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
            >
              <option value="todos">Todos los roles</option>
              <option value="personal">Profesor</option>
              <option value="administrativo">Administrativo</option>
              <option value="obrero">Obrero</option>
            </select>
          </div>

          <div>
            <label htmlFor="rep-user" className="block font-semibold text-[#141E19] mb-1">
              Funcionario
            </label>
            <select
              id="rep-user"
              value={usuarioIdFiltro}
              onChange={e => setUsuarioIdFiltro(e.target.value)}
              className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
            >
              <option value="todos">Todos los funcionarios</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>
                  {u.apellido}, {u.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rep-tipo" className="block font-semibold text-[#141E19] mb-1">
              Tipo de registro
            </label>
            <select
              id="rep-tipo"
              value={tipoRegistro}
              onChange={e => setTipoRegistro(e.target.value)}
              className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
            >
              <option value="todos">Asistencias e inasistencias</option>
              <option value="asistencias">Solo asistencias</option>
              <option value="inasistencias">Solo inasistencias</option>
            </select>
          </div>

          <div>
            <label htmlFor="rep-desde" className="block font-semibold text-[#141E19] mb-1">
              Desde
            </label>
            <input
              id="rep-desde"
              type="date"
              value={fechaInicio}
              onChange={e => setFechaInicio(e.target.value)}
              className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
            />
          </div>

          <div>
            <label htmlFor="rep-hasta" className="block font-semibold text-[#141E19] mb-1">
              Hasta
            </label>
            <input
              id="rep-hasta"
              type="date"
              value={fechaFin}
              onChange={e => setFechaFin(e.target.value)}
              className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
            />
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#5A6760] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="rep-search" className="sr-only">
            Buscar por nombre o correo
          </label>
          <input
            id="rep-search"
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre o correo del funcionario..."
            className="w-full pl-9 pr-4 py-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-xs text-[#141E19] placeholder:text-[#88948D] focus:outline-none focus:bg-white focus:border-[#0C5528]"
          />
        </div>
      </section>

      {/* Results Table */}
      <section className="surface-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0A361C] text-white font-semibold text-[11px]">
                <th className="py-3 px-4">Fecha</th>
                <th className="py-3 px-4">Funcionario</th>
                <th className="py-3 px-4">Hora de registro</th>
                <th className="py-3 px-4 text-right">Retraso</th>
                <th className="py-3 px-4">Estatus</th>
                <th className="py-3 px-4 text-right">Detalles</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6E2]">
              {filteredAttendances.length > 0 ? (
                filteredAttendances.map(registro => {
                  const user = users.find(u => u.id === registro.usuario_id);
                  const presentation = getAttendanceStatusPresentation(registro.estado);
                  return (
                    <tr key={registro.id} className="hover:bg-[#F6F7F5]/60 transition-ui">
                      <td className="py-3 px-4 font-mono-tabular font-medium text-[#141E19] whitespace-nowrap">
                        {formatDateDMY(registro.fecha)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#141E19]">
                          {user
                            ? `${user.apellido}, ${user.nombre}`
                            : `Usuario #${registro.usuario_id}`}
                        </div>
                        <div className="text-[11px] text-[#5A6760] font-mono-tabular">
                          {user?.correo} · {getRoleDisplayLabel(user?.rol || 'personal')}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono-tabular text-[#5A6760]">
                        <Clock className="w-3.5 h-3.5 inline text-[#88948D] mr-1.5" />
                        {formatTimeShort(registro.hora_registro)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular whitespace-nowrap">
                        {registro.minutos_retraso > 0 ? (
                          <span className="font-semibold text-amber-700">
                            +{registro.minutos_retraso} min
                          </span>
                        ) : (
                          <span className="text-[#88948D]">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusTag label={presentation.label} tone={presentation.tone} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        {registro.motivo || registro.observaciones || registro.archivo_adjunto ? (
                          <button
                            type="button"
                            aria-label="Ver detalles de justificación"
                            onClick={() => setSelectedJustification(registro)}
                            className="p-1.5 rounded-lg border border-[#E2E6E2] hover:bg-[#F1F3F0] text-[#141E19] transition-ui cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="text-[#88948D]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-[#5A6760]">
                    <FileHeart className="w-7 h-7 text-[#C8D0C8] mx-auto mb-2" />
                    No se encontraron registros con los criterios seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal: Detalles de Justificación */}
      {selectedJustification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4 animate-backdrop-fade">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-[#E2E6E2] animate-modal-pop">
            <div className="bg-[#0A361C] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <FileHeart className="w-4 h-4 text-amber-300" />
                <span>Detalles de justificación</span>
              </h3>
              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={() => setSelectedJustification(null)}
                className="p-1 text-white/80 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-[#141E19]">
              <div>
                <span className="block text-[11px] font-medium text-[#5A6760]">Funcionario</span>
                <span className="font-semibold text-sm">
                  {(() => {
                    const u = users.find(usr => usr.id === selectedJustification.usuario_id);
                    return u ? `${u.apellido}, ${u.nombre} · ${u.correo}` : '';
                  })()}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="block text-[11px] font-medium text-[#5A6760]">Fecha</span>
                  <span className="font-mono-tabular font-semibold">
                    {formatDateDMY(selectedJustification.fecha)}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-medium text-[#5A6760]">Motivo</span>
                  <span className="font-semibold capitalize">
                    {selectedJustification.motivo || 'No especificado'}
                  </span>
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-medium text-[#5A6760]">Observaciones</span>
                <div className="p-3 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg mt-1 text-[#141E19] leading-relaxed">
                  {selectedJustification.observaciones || 'Sin observaciones adicionales.'}
                </div>
              </div>

              {selectedJustification.archivo_adjunto && (
                <div className="p-3 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg space-y-1">
                  <span className="block text-[11px] font-medium text-[#5A6760]">
                    Justificante adjunto (PDF)
                  </span>
                  <PdfAttachmentBadge rawAttachment={selectedJustification.archivo_adjunto} />
                </div>
              )}

              <div className="pt-3 border-t border-[#E2E6E2] flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedJustification(null)}
                  className="px-4 py-2 bg-[#141E19] hover:bg-[#23312A] text-white font-semibold rounded-lg text-xs transition-ui cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
