import { AsignacionHorario, RolUsuario, TipoEvento, Usuario } from '../types';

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

export function getLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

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
    case 'general':
      return 'General (Todo el personal)';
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

export function filterAssignmentsForUser(
  assignments: AsignacionHorario[],
  user?: Pick<Usuario, 'id' | 'rol' | 'departamento'> | null
): AsignacionHorario[] {
  if (!user) return [];
  return assignments
    .filter(a => {
      if (a.usuario_id && a.usuario_id === user.id) return true;
      if (!a.usuario_id && a.rol === 'general') return true;
      if (!a.usuario_id && a.rol && a.rol === user.rol) return true;
      if (!a.usuario_id && a.departamento && user.departamento && a.departamento === user.departamento) {
        return true;
      }
      return false;
    })
    .sort((a, b) => (b.prioridad ?? 0) - (a.prioridad ?? 0));
}

export function getAssignmentScopeLabel(
  asig: Pick<AsignacionHorario, 'usuario_id' | 'rol' | 'departamento'>,
  users: Pick<Usuario, 'id' | 'nombre' | 'apellido'>[] = []
): string {
  if (asig.usuario_id) {
    const found = users.find(u => u.id === asig.usuario_id);
    return found ? `${found.nombre} ${found.apellido}` : `Empleado #${asig.usuario_id}`;
  }
  if (asig.departamento) {
    return `Dpto: ${asig.departamento}`;
  }
  if (asig.rol === 'general') {
    return 'General · Todo el personal';
  }
  return `Rol: ${getRoleDisplayLabel(asig.rol || 'personal')}`;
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
      return { title: 'Mi Jornada y Asistencia', section: 'Portal del Personal' };
    case 'personal_horario':
      return { title: 'Mis Clases y Horario', section: 'Portal del Personal' };
    default:
      return { title: 'Portal Institucional', section: 'La Constancia' };
  }
}
