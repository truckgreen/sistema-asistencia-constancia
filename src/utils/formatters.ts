import { RolUsuario, TipoEvento } from '../types';

const SPANISH_MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

export function formatDayMonthShort(date: Date): string {
  const day = date.getDate();
  const month = SPANISH_MONTHS_SHORT[date.getMonth()] ?? '';
  return `${day} ${month}`;
}

export function formatDateDMY(isoDate?: string | null): string {
  if (!isoDate) return '—';
  const clean = isoDate.split('T')[0];
  const parts = clean.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatTimeShort(isoOrDate?: string | null): string {
  if (!isoOrDate) return '--:--:--';
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleTimeString('es-VE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export function getRoleDisplayLabel(role: RolUsuario | string): string {
  switch (role) {
    case 'directivo':
      return 'Dirección';
    case 'personal':
      return 'Profesor';
    case 'administrativo':
      return 'Administrativo';
    case 'obrero':
      return 'Obrero';
    default:
      return role;
  }
}

export type SemanticTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface StatusPresentation {
  label: string;
  tone: SemanticTone;
}

export function getAttendanceStatusPresentation(estado: string): StatusPresentation {
  switch (estado) {
    case 'A tiempo':
      return { label: 'A tiempo', tone: 'success' };
    case 'Tarde':
      return { label: 'Con retraso', tone: 'warning' };
    case 'Inasistencia Reportada':
      return { label: 'Por revisar', tone: 'info' };
    case 'Inasistencia Aprobada':
    case 'Aprobado':
      return { label: 'Aprobada', tone: 'success' };
    case 'Inasistencia Rechazada':
    case 'Rechazado':
      return { label: 'Rechazada', tone: 'danger' };
    case 'Pendiente':
      return { label: 'Pendiente', tone: 'warning' };
    case 'Guardado Offline':
      return { label: 'Pendiente de sincronizar', tone: 'warning' };
    case 'Sincronizado':
      return { label: 'Sincronizado', tone: 'success' };
    case 'Ausente':
      return { label: 'Ausente', tone: 'danger' };
    default:
      return { label: estado, tone: 'neutral' };
  }
}

export function getEventTypeLabel(tipo: TipoEvento | string): string {
  switch (tipo) {
    case 'clase':
      return 'Cátedra';
    case 'feriado':
      return 'Feriado';
    case 'institucional':
      return 'Institucional';
    default:
      return tipo;
  }
}

export function getViewTitleMeta(view: string): { title: string; section: string } {
  switch (view) {
    case 'director':
      return { title: 'Resumen Ejecutivo', section: 'Dirección' };
    case 'usuarios':
      return { title: 'Personal y Departamentos', section: 'Organización' };
    case 'horarios':
      return { title: 'Horarios y Cátedras', section: 'Organización' };
    case 'planificacion':
      return { title: 'Planificación Académica', section: 'Organización' };
    case 'reporte':
      return { title: 'Libro Digital de Asistencias', section: 'Control' };
    case 'solicitudes':
      return { title: 'Justificaciones y Permisos', section: 'Control' };
    case 'qr_station':
      return { title: 'Estación QR de Portería', section: 'Portería' };
    case 'configuracion':
      return { title: 'Parámetros de Puntualidad', section: 'Sistema' };
    case 'personal':
      return { title: 'Mi Jornada y Asistencia', section: 'Portal Docente' };
    case 'personal_horario':
      return { title: 'Mis Clases y Horario', section: 'Portal Docente' };
    default:
      return { title: 'Portal Institucional', section: 'La Constancia' };
  }
}
