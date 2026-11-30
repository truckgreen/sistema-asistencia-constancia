import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Evento } from '../types';
import { PdfAttachmentBadge } from '../components/PdfAttachmentBadge';
import { ConfirmApproveModal, PendingApprovalItem } from '../components/ConfirmApproveModal';
import {
  getLocalIsoDate,
  formatDayMonthShort,
  formatDateDMY,
  getEventTypeLabel,
  getRoleDisplayLabel,
} from '../utils/formatters';
import {
  Users,
  CheckCircle2,
  AlertTriangle,
  FileHeart,
  QrCode,
  FileSpreadsheet,
  Inbox,
  CalendarCheck,
  Edit3,
  Cake,
  Calendar,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';

interface DirectorDashboardProps {
  onNavigate: (view: string, params?: any) => void;
}

export const DirectorDashboard: React.FC<DirectorDashboardProps> = ({ onNavigate }) => {
  const {
    users,
    attendances,
    events,
    permissions,
    aprobarInasistencia,
    rechazarInasistencia,
    resolverPermiso,
    registrarAsistenciaManual,
    crearEvento,
    editarEvento,
    eliminarEvento,
  } = useApp();

  const todayStr = useMemo(() => getLocalIsoDate(), []);
  const today = useMemo(() => new Date(), []);

  const [manualUser, setManualUser] = useState<string>('');
  const [manualDate, setManualDate] = useState<string>(getLocalIsoDate());
  const [manualTime, setManualTime] = useState<string>('07:30');

  const [teacherFilter, setTeacherFilter] = useState<string>('todos');
  const [currentWeekOffset, setCurrentWeekOffset] = useState<number>(0);

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [selectedEvent, setSelectedEvent] = useState<Evento | null>(null);
  const [pendingApproval, setPendingApproval] = useState<PendingApprovalItem | null>(null);
  const [eventForm, setEventForm] = useState({
    titulo: '',
    tipo: 'clase' as 'clase' | 'feriado' | 'institucional',
    profesor_id: '' as string,
    fecha_inicio: '',
    fecha_fin: '',
  });

  const handleConfirmApproval = () => {
    if (!pendingApproval) return;
    if (pendingApproval.kind === 'justificacion') {
      aprobarInasistencia(pendingApproval.id);
    } else {
      resolverPermiso(pendingApproval.id, 'aprobar');
    }
    setPendingApproval(null);
  };

  const registrosHoy = useMemo(
    () => attendances.filter(a => a.fecha === todayStr),
    [attendances, todayStr]
  );
  const aTiempo = useMemo(
    () => registrosHoy.filter(a => a.estado === 'A tiempo'),
    [registrosHoy]
  );
  const conRetraso = useMemo(
    () => registrosHoy.filter(a => a.estado === 'Tarde'),
    [registrosHoy]
  );
  const solicitudesPendientes = useMemo(
    () =>
      attendances
        .filter(a => a.estado === 'Inasistencia Reportada')
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id),
    [attendances]
  );
  const inasistenciasAprobadas = useMemo(
    () => attendances.filter(a => a.estado === 'Inasistencia Aprobada'),
    [attendances]
  );
  const inasistenciasRechazadas = useMemo(
    () => attendances.filter(a => a.estado === 'Inasistencia Rechazada'),
    [attendances]
  );
  const registrosOtrosDiasCount = useMemo(
    () => attendances.filter(a => a.fecha !== todayStr).length,
    [attendances, todayStr]
  );

  const permisosPendientes = useMemo(
    () => permissions.filter(p => p.estado === 'Pendiente'),
    [permissions]
  );

  const cumpleaneros = useMemo(() => {
    return users.filter(u => {
      if (!u.fecha_nacimiento) return false;
      const bDate = new Date(u.fecha_nacimiento + 'T12:00:00');
      return bDate.getMonth() === today.getMonth() && bDate.getDate() === today.getDate();
    });
  }, [users, today]);

  const proximasActividades = useMemo(() => {
    const start = new Date(todayStr + 'T00:00:00');
    const end = new Date(start);
    end.setDate(end.getDate() + 14);

    return events
      .filter(e => {
        if (e.tipo === 'clase') return false;
        const eDate = new Date(e.fecha_inicio);
        return eDate >= start && eDate <= end;
      })
      .sort((a, b) => new Date(a.fecha_inicio).getTime() - new Date(b.fecha_inicio).getTime())
      .slice(0, 6);
  }, [events, todayStr]);

  const filteredEvents = useMemo(() => {
    if (teacherFilter === 'todos') return events;
    const profId = Number(teacherFilter);
    return events.filter(e => e.tipo !== 'clase' || e.profesor_id === profId);
  }, [events, teacherFilter]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualUser || !manualDate || !manualTime) return;
    registrarAsistenciaManual(Number(manualUser), manualDate, manualTime);
    setManualUser('');
  };

  const openEditModal = (event: Evento) => {
    setSelectedEvent(event);
    setEventForm({
      titulo: event.titulo,
      tipo: event.tipo,
      profesor_id: event.profesor_id ? String(event.profesor_id) : '',
      fecha_inicio: event.fecha_inicio,
      fecha_fin: event.fecha_fin,
    });
    setModalOpen(true);
  };

  const openNewEventModal = () => {
    setSelectedEvent(null);
    setEventForm({
      titulo: '',
      tipo: 'clase',
      profesor_id: users.find(u => u.rol === 'personal')?.id
        ? String(users.find(u => u.rol === 'personal')?.id)
        : '',
      fecha_inicio: `${todayStr}T08:00`,
      fecha_fin: `${todayStr}T09:30`,
    });
    setModalOpen(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const profId =
      eventForm.tipo === 'clase' && eventForm.profesor_id
        ? Number(eventForm.profesor_id)
        : null;

    if (selectedEvent) {
      editarEvento(selectedEvent.id, {
        titulo: eventForm.titulo,
        tipo: eventForm.tipo,
        profesor_id: profId,
        fecha_inicio: eventForm.fecha_inicio,
        fecha_fin: eventForm.fecha_fin,
      });
    } else {
      crearEvento({
        titulo: eventForm.titulo,
        tipo: eventForm.tipo,
        profesor_id: profId,
        fecha_inicio: eventForm.fecha_inicio,
        fecha_fin: eventForm.fecha_fin,
      });
    }
    setModalOpen(false);
  };

  const weekDays = useMemo(() => {
    const base = new Date(todayStr + 'T12:00:00');
    const day = (base.getDay() + 6) % 7;
    const monday = new Date(base);
    monday.setDate(base.getDate() - day + currentWeekOffset * 7);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const iso = d.toISOString().split('T')[0];
      days.push({
        date: d,
        iso,
        name: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][i],
        isToday: iso === todayStr,
      });
    }
    return days;
  }, [todayStr, currentWeekOffset]);

  const timeSlots = [
    '07:00',
    '08:00',
    '09:00',
    '10:00',
    '11:00',
    '12:00',
    '13:00',
    '14:00',
    '15:00',
    '16:00',
    '17:00',
  ];

  const nonAdminStaff = users.filter(u => u.rol !== 'directivo');

  return (
    <div className="space-y-6">
      {/* Page Title & Quick Navigation */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E2E6E2]">
        <div>
          <h1 className="text-2xl font-bold text-[#141E19] tracking-tight">
            Consola Ejecutiva del Directivo
          </h1>
          <p className="text-sm text-[#5A6760] mt-1">
            Estado de la jornada institucional, solicitudes pendientes y agenda académica
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('qr_station')}
            className="px-3.5 py-2 rounded-lg bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-ui cursor-pointer whitespace-nowrap shrink-0"
          >
            <QrCode className="w-4 h-4 text-amber-300" />
            <span>Desplegar QR de entrada</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reporte')}
            className="px-3.5 py-2 rounded-lg bg-white border border-[#E2E6E2] hover:bg-[#F1F3F0] text-[#141E19] font-semibold text-xs inline-flex items-center gap-1.5 transition-ui cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#0C5528]" />
            <span>Libro de asistencia</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('solicitudes')}
            className="px-3.5 py-2 rounded-lg bg-white border border-[#E2E6E2] hover:bg-[#F1F3F0] text-[#141E19] font-semibold text-xs inline-flex items-center gap-1.5 transition-ui cursor-pointer whitespace-nowrap shrink-0"
          >
            <Inbox className="w-4 h-4 text-[#DF5C12]" />
            <span>Justificaciones y permisos</span>
          </button>
        </div>
      </div>

      {/* KPI Metric Strip — 4 columns unified */}
      <div className="bg-white border border-[#E2E6E2] rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E6E2]">
        <div className="p-5 flex items-start justify-between gap-3 animate-panel-enter stagger-1">
          <div>
            <span className="text-xs font-medium text-[#5A6760] block">
              Registros del día
            </span>
            <span className="text-3xl font-bold text-[#141E19] font-mono-tabular block mt-1">
              {registrosHoy.length}
            </span>
            <span className="text-xs text-[#5A6760] mt-2 block font-mono-tabular">
              {formatDateDMY(todayStr)} · {registrosOtrosDiasCount} de otros días
            </span>
          </div>
          <Users className="w-5 h-5 text-[#5A6760] shrink-0 mt-0.5" />
        </div>

        <div className="p-5 flex items-start justify-between gap-3 animate-panel-enter stagger-2">
          <div>
            <span className="text-xs font-medium text-[#5A6760] block">
              A tiempo
            </span>
            <span className="text-3xl font-bold text-emerald-700 font-mono-tabular block mt-1">
              {aTiempo.length}
            </span>
            <span className="text-xs text-[#5A6760] mt-2 block">
              Ingreso puntual hoy
            </span>
          </div>
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
        </div>

        <div className="p-5 flex items-start justify-between gap-3 animate-panel-enter stagger-3">
          <div>
            <span className="text-xs font-medium text-[#5A6760] block">
              Con retraso
            </span>
            <span className="text-3xl font-bold text-amber-700 font-mono-tabular block mt-1">
              {conRetraso.length}
            </span>
            <span className="text-xs text-[#5A6760] mt-2 block">
              Fuera de hora límite
            </span>
          </div>
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        </div>

        <div className="p-5 flex items-start justify-between gap-3 animate-panel-enter stagger-4">
          <div>
            <span className="text-xs font-medium text-[#5A6760] block">
              Justificaciones
            </span>
            <span className="text-3xl font-bold text-[#141E19] font-mono-tabular block mt-1">
              {solicitudesPendientes.length + permisosPendientes.length}
            </span>
            <span className="text-xs text-[#5A6760] mt-2 block font-mono-tabular">
              {solicitudesPendientes.length} faltas · {permisosPendientes.length} permisos
            </span>
          </div>
          <FileHeart className="w-5 h-5 text-[#DF5C12] shrink-0 mt-0.5" />
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Operational Queues & Manual Entry (4 cols) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Justificaciones Pendientes (todos los días) */}
          <section className="surface-panel overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E6E2] flex items-center justify-between bg-[#F6F7F5]/60">
              <h2 className="text-xs font-bold text-[#141E19] flex items-center gap-2">
                <FileHeart className="w-4 h-4 text-[#DF5C12]" />
                <span>Justificaciones pendientes</span>
              </h2>
              <span className="text-xs font-mono-tabular font-semibold text-[#5A6760]">
                {solicitudesPendientes.length}
              </span>
            </div>

            <div className="p-4 space-y-3">
              {solicitudesPendientes.length > 0 ? (
                solicitudesPendientes.map(solicitud => {
                  const user = users.find(u => u.id === solicitud.usuario_id);
                  const isToday = solicitud.fecha === todayStr;
                  return (
                    <div
                      key={solicitud.id}
                      className="p-3 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-xs space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-[#141E19]">
                            {user ? `${user.apellido}, ${user.nombre}` : `Usuario #${solicitud.usuario_id}`}
                          </div>
                          <div className="text-[#5A6760] mt-0.5 capitalize">
                            Motivo: {solicitud.motivo || 'Sin motivo'}
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-mono-tabular font-semibold px-2 py-0.5 rounded-md border shrink-0 ${
                            isToday
                              ? 'bg-emerald-50 border-emerald-200 text-[#0C5528]'
                              : 'bg-white border-[#E2E6E2] text-[#5A6760]'
                          }`}
                        >
                          {isToday ? `Hoy · ${formatDateDMY(solicitud.fecha)}` : formatDateDMY(solicitud.fecha)}
                        </span>
                      </div>
                      {solicitud.observaciones && (
                        <p className="text-[11px] text-[#5A6760] italic border-t border-[#E2E6E2] pt-2">
                          "{solicitud.observaciones}"
                        </p>
                      )}
                      {solicitud.archivo_adjunto && (
                        <PdfAttachmentBadge rawAttachment={solicitud.archivo_adjunto} compact />
                      )}
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setPendingApproval({
                              kind: 'justificacion',
                              id: solicitud.id,
                              personName: user
                                ? `${user.apellido}, ${user.nombre}`
                                : `Usuario #${solicitud.usuario_id}`,
                              dateLabel: formatDateDMY(solicitud.fecha),
                              motivo: solicitud.motivo || 'Sin motivo',
                              observaciones: solicitud.observaciones,
                            })
                          }
                          className="flex-1 py-1.5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold rounded-lg text-xs transition-ui cursor-pointer"
                        >
                          Aprobar
                        </button>
                        <button
                          type="button"
                          onClick={() => rechazarInasistencia(solicitud.id)}
                          className="flex-1 py-1.5 border border-[#E2E6E2] bg-white text-red-700 hover:bg-red-50 font-semibold rounded-lg text-xs transition-ui cursor-pointer"
                        >
                          Rechazar
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-4 text-xs text-[#5A6760]">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 mx-auto mb-1.5" />
                  No hay justificaciones pendientes.
                </div>
              )}

              <div className="pt-2.5 text-[11px] text-[#5A6760] border-t border-[#E2E6E2] flex items-center justify-between font-mono-tabular">
                <span>{inasistenciasAprobadas.length} aprobadas</span>
                <span>{inasistenciasRechazadas.length} rechazadas</span>
              </div>
            </div>
          </section>

          {/* Permisos Pendientes */}
          <section className="surface-panel overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E6E2] flex items-center justify-between bg-[#F6F7F5]/60">
              <h2 className="text-xs font-bold text-[#141E19] flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-[#0C5528]" />
                <span>Permisos pendientes</span>
              </h2>
              <span className="text-xs font-mono-tabular font-semibold text-[#5A6760]">
                {permisosPendientes.length}
              </span>
            </div>

            <div className="p-4 space-y-3">
              {permisosPendientes.length > 0 ? (
                permisosPendientes.map(permiso => {
                  const user = users.find(u => u.id === permiso.usuario_id);
                  return (
                    <div
                      key={permiso.id}
                      className="p-3 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-xs space-y-2"
                    >
                      <div>
                        <div className="font-semibold text-[#141E19]">
                          {user ? `${user.apellido}, ${user.nombre}` : `Usuario #${permiso.usuario_id}`}
                        </div>
                        <div className="text-[11px] text-[#5A6760] mt-0.5 font-mono-tabular">
                          {formatDateDMY(permiso.fecha_inicio)} – {formatDateDMY(permiso.fecha_fin)} ·{' '}
                          <span className="font-sans capitalize font-medium text-[#141E19]">
                            {permiso.motivo}
                          </span>
                        </div>
                      </div>
                      {permiso.observaciones && (
                        <p className="text-[11px] text-[#5A6760] italic border-t border-[#E2E6E2] pt-2">
                          "{permiso.observaciones}"
                        </p>
                      )}
                      {permiso.archivo_adjunto && (
                        <PdfAttachmentBadge rawAttachment={permiso.archivo_adjunto} compact />
                      )}
                      <div className="flex gap-2 pt-1">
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
                          className="flex-1 py-1.5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold rounded-lg text-xs transition-ui cursor-pointer"
                        >
                          Aprobar
                        </button>
                        <button
                          type="button"
                          onClick={() => resolverPermiso(permiso.id, 'rechazar')}
                          className="flex-1 py-1.5 border border-[#E2E6E2] bg-white text-red-700 hover:bg-red-50 font-semibold rounded-lg text-xs transition-ui cursor-pointer"
                        >
                          Rechazar
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-4 text-xs text-[#5A6760]">
                  No hay permisos pendientes por revisar.
                </div>
              )}
            </div>
          </section>

          {/* Registro Manual */}
          <section className="surface-panel overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E6E2] flex items-center justify-between bg-[#F6F7F5]/60">
              <h2 className="text-xs font-bold text-[#141E19] flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#0C5528]" />
                <span>Registro manual de asistencia</span>
              </h2>
            </div>

            <form onSubmit={handleManualSubmit} className="p-4 space-y-3 text-xs">
              <div>
                <label htmlFor="manual-user" className="block font-semibold text-[#141E19] mb-1">
                  Funcionario
                </label>
                <select
                  id="manual-user"
                  value={manualUser}
                  onChange={e => setManualUser(e.target.value)}
                  required
                  className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-[#141E19] focus:outline-none focus:bg-white focus:border-[#0C5528]"
                >
                  <option value="">Seleccione personal...</option>
                  {nonAdminStaff.length === 0 ? (
                    <option value="" disabled>
                      Sin personal registrado aún
                    </option>
                  ) : (
                    nonAdminStaff.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.apellido}, {u.nombre} ({getRoleDisplayLabel(u.rol)})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="manual-date" className="block font-semibold text-[#141E19] mb-1">
                    Fecha
                  </label>
                  <input
                    id="manual-date"
                    type="date"
                    value={manualDate}
                    onChange={e => setManualDate(e.target.value)}
                    required
                    className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  />
                </div>
                <div>
                  <label htmlFor="manual-time" className="block font-semibold text-[#141E19] mb-1">
                    Hora
                  </label>
                  <input
                    id="manual-time"
                    type="time"
                    value={manualTime}
                    onChange={e => setManualTime(e.target.value)}
                    required
                    className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#141E19] hover:bg-[#23312A] text-white font-semibold rounded-lg text-xs transition-ui cursor-pointer"
              >
                Guardar asistencia manual
              </button>
            </form>
          </section>

          {/* Cumpleaños Hoy & Próximas Actividades */}
          <section className="surface-panel divide-y divide-[#E2E6E2]">
            <div className="p-4">
              <h3 className="text-xs font-bold text-[#141E19] flex items-center gap-2 mb-2.5">
                <Cake className="w-4 h-4 text-[#DF5C12]" />
                <span>Cumpleaños hoy</span>
              </h3>
              {cumpleaneros.length > 0 ? (
                <div className="space-y-1.5">
                  {cumpleaneros.map(c => (
                    <div key={c.id} className="text-xs font-medium text-[#141E19]">
                      {c.nombre} {c.apellido}{' '}
                      <span className="text-[#5A6760] font-normal">
                        · {c.departamento || getRoleDisplayLabel(c.rol)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-[#5A6760]">Sin cumpleaños registrados hoy.</div>
              )}
            </div>

            <div className="p-4">
              <h3 className="text-xs font-bold text-[#141E19] flex items-center gap-2 mb-2.5">
                <Calendar className="w-4 h-4 text-[#0C5528]" />
                <span>Próximas actividades</span>
              </h3>
              {proximasActividades.length > 0 ? (
                <div className="space-y-2.5">
                  {proximasActividades.map(act => (
                    <div key={act.id} className="text-xs">
                      <div className="font-semibold text-[#141E19] flex items-center gap-1.5">
                        <span className="font-mono-tabular text-[#0C5528]">
                          {formatDateDMY(act.fecha_inicio)}
                        </span>
                        <span aria-hidden="true" className="text-[#C8D0C8]">
                          ·
                        </span>
                        <span className="truncate">{act.titulo}</span>
                      </div>
                      <span className="text-[11px] text-[#5A6760]">
                        {getEventTypeLabel(act.tipo)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-[#5A6760]">Sin actividades institucionales próximas.</div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Weekly Interactive Matrix Calendar (8 cols) */}
        <section className="lg:col-span-8 surface-panel p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E6E2]">
            <div>
              <h2 className="text-base font-bold text-[#141E19] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#0C5528]" />
                <span>Visor semanal de agenda y cátedras</span>
              </h2>
              <p className="text-xs text-[#5A6760] mt-0.5">
                Haz clic en un bloque para reajustar o agendar una actividad
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="calendar-teacher-filter" className="sr-only">
                Filtrar por docente
              </label>
              <select
                id="calendar-teacher-filter"
                value={teacherFilter}
                onChange={e => setTeacherFilter(e.target.value)}
                className="text-xs bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg px-3 py-2 font-medium text-[#141E19] focus:outline-none focus:border-[#0C5528]"
              >
                <option value="todos">Agenda completa</option>
                {users
                  .filter(u => u.rol === 'personal')
                  .map(p => (
                    <option key={p.id} value={p.id}>
                      {p.apellido}, {p.nombre} (Profesor)
                    </option>
                  ))}
              </select>

              <button
                type="button"
                onClick={openNewEventModal}
                className="px-3.5 py-2 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-ui cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agendar</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentWeekOffset(prev => prev - 1)}
                aria-label="Semana anterior"
                className="p-1.5 rounded-lg border border-[#E2E6E2] hover:bg-[#F6F7F5] text-[#141E19] transition-ui cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentWeekOffset(0)}
                className="px-3 py-1 rounded-lg border border-[#E2E6E2] text-xs font-semibold text-[#141E19] hover:bg-[#F6F7F5] transition-ui cursor-pointer whitespace-nowrap"
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={() => setCurrentWeekOffset(prev => prev + 1)}
                aria-label="Semana siguiente"
                className="p-1.5 rounded-lg border border-[#E2E6E2] hover:bg-[#F6F7F5] text-[#141E19] transition-ui cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs font-semibold text-[#141E19] font-mono-tabular">
              {weekDays[0].name} {formatDayMonthShort(weekDays[0].date)} — {weekDays[4].name}{' '}
              {formatDayMonthShort(weekDays[4].date)}
            </div>

            <div className="flex items-center gap-3 text-xs text-[#5A6760]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-sky-600 inline-block" aria-hidden="true" />
                <span>Cátedra</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" aria-hidden="true" />
                <span>Institucional</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-red-600 inline-block" aria-hidden="true" />
                <span>Feriado</span>
              </span>
            </div>
          </div>

          <div className="border border-[#E2E6E2] rounded-xl overflow-x-auto bg-white">
            <div className="min-w-[650px]">
              <div className="grid grid-cols-6 border-b border-[#E2E6E2] bg-[#F6F7F5]">
                <div className="p-2.5 text-center text-[11px] font-semibold text-[#5A6760] border-r border-[#E2E6E2]">
                  Hora
                </div>
                {weekDays.slice(0, 5).map(day => (
                  <div
                    key={day.iso}
                    className={`p-2.5 text-center border-r border-[#E2E6E2] last:border-0 ${
                      day.isToday ? 'bg-emerald-50 text-[#0C5528]' : 'text-[#141E19]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{day.name}</div>
                    <div
                      className={`text-[11px] font-mono-tabular ${
                        day.isToday ? 'text-[#0C5528] font-bold' : 'text-[#5A6760]'
                      }`}
                    >
                      {formatDayMonthShort(day.date)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="divide-y divide-[#E2E6E2]">
                {timeSlots.map(time => (
                  <div key={time} className="grid grid-cols-6 min-h-[54px]">
                    <div className="p-2 text-center text-xs font-mono-tabular text-[#5A6760] bg-[#F6F7F5]/60 border-r border-[#E2E6E2] flex items-center justify-center">
                      {time}
                    </div>

                    {weekDays.slice(0, 5).map(day => {
                      const eventsInSlot = filteredEvents.filter(e => {
                        const start = e.fecha_inicio;
                        return start.startsWith(day.iso) && start.includes(time.substring(0, 2));
                      });

                      return (
                        <div
                          key={day.iso}
                          className="p-1 border-r border-[#E2E6E2] last:border-0 hover:bg-[#F6F7F5]/60 transition-ui"
                        >
                          {eventsInSlot.map(ev => {
                            const isClass = ev.tipo === 'clase';
                            const isFeriado = ev.tipo === 'feriado';
                            const teacher = ev.profesor_id
                              ? users.find(u => u.id === ev.profesor_id)
                              : null;

                            return (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={() => openEditModal(ev)}
                                className={`w-full text-left p-1.5 rounded-md mb-1 transition-ui text-xs cursor-pointer border ${
                                  isClass
                                    ? 'bg-sky-50 text-sky-950 border-sky-200 hover:bg-sky-100'
                                    : isFeriado
                                    ? 'bg-red-50 text-red-950 border-red-200 hover:bg-red-100'
                                    : 'bg-amber-50 text-amber-950 border-amber-200 hover:bg-amber-100'
                                }`}
                              >
                                <div className="truncate font-semibold">{ev.titulo}</div>
                                {teacher && (
                                  <div className="text-[10px] opacity-80 truncate">
                                    Prof. {teacher.apellido}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Modal: Crear / Editar Evento */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4 animate-backdrop-fade">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-[#E2E6E2] animate-modal-pop">
            <div className="bg-[#0A361C] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-amber-300" />
                <span>{selectedEvent ? 'Reajustar actividad' : 'Agendar nueva actividad'}</span>
              </h3>
              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={() => setModalOpen(false)}
                className="p-1 text-white/80 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="p-6 space-y-4 text-xs">
              <div>
                <label htmlFor="ev-titulo" className="block font-semibold text-[#141E19] mb-1">
                  Título de la actividad
                </label>
                <input
                  id="ev-titulo"
                  type="text"
                  value={eventForm.titulo}
                  onChange={e => setEventForm(prev => ({ ...prev, titulo: e.target.value }))}
                  required
                  placeholder="Ej: Física de 5to Año, Consejo Docente"
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>

              <div>
                <label htmlFor="ev-tipo" className="block font-semibold text-[#141E19] mb-1">
                  Naturaleza
                </label>
                <select
                  id="ev-tipo"
                  value={eventForm.tipo}
                  onChange={e => setEventForm(prev => ({ ...prev, tipo: e.target.value as any }))}
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                >
                  <option value="clase">Clase ordinaria académica</option>
                  <option value="feriado">Feriado obligatorio</option>
                  <option value="institucional">Reunión de personal / evento</option>
                </select>
              </div>

              {eventForm.tipo === 'clase' && (
                <div>
                  <label htmlFor="ev-profesor" className="block font-semibold text-[#141E19] mb-1">
                    Docente responsable
                  </label>
                  <select
                    id="ev-profesor"
                    value={eventForm.profesor_id}
                    onChange={e =>
                      setEventForm(prev => ({ ...prev, profesor_id: e.target.value }))
                    }
                    className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  >
                    <option value="">Seleccione docente...</option>
                    {users
                      .filter(u => u.rol === 'personal')
                      .map(p => (
                        <option key={p.id} value={p.id}>
                          {p.apellido}, {p.nombre}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ev-inicio" className="block font-semibold text-[#141E19] mb-1">
                    Inicio
                  </label>
                  <input
                    id="ev-inicio"
                    type="datetime-local"
                    value={eventForm.fecha_inicio}
                    onChange={e =>
                      setEventForm(prev => ({ ...prev, fecha_inicio: e.target.value }))
                    }
                    required
                    className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  />
                </div>
                <div>
                  <label htmlFor="ev-fin" className="block font-semibold text-[#141E19] mb-1">
                    Cierre
                  </label>
                  <input
                    id="ev-fin"
                    type="datetime-local"
                    value={eventForm.fecha_fin}
                    onChange={e =>
                      setEventForm(prev => ({ ...prev, fecha_fin: e.target.value }))
                    }
                    required
                    className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#E2E6E2] gap-2">
                {selectedEvent ? (
                  <button
                    type="button"
                    onClick={() => {
                      eliminarEvento(selectedEvent.id);
                      setModalOpen(false);
                    }}
                    className="px-3 py-2 border border-red-200 text-red-700 hover:bg-red-50 font-semibold rounded-lg inline-flex items-center gap-1 transition-ui cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar</span>
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 font-semibold text-[#5A6760] hover:bg-[#F6F7F5] rounded-lg transition-ui cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 font-semibold bg-[#0C5528] hover:bg-[#08381B] text-white rounded-lg transition-ui cursor-pointer"
                  >
                    Guardar cambios
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmApproveModal
        item={pendingApproval}
        onCancel={() => setPendingApproval(null)}
        onConfirm={handleConfirmApproval}
      />
    </div>
  );
};
