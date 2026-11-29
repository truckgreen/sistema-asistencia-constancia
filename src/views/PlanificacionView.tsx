import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { TipoEvento } from '../types';
import { getEventTypeLabel } from '../utils/formatters';
import { Calendar, CloudCheck, Trash2 } from 'lucide-react';

export const PlanificacionView: React.FC = () => {
  const { events, users, crearEvento, eliminarEvento } = useApp();

  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState<TipoEvento>('clase');
  const [profesorId, setProfesorId] = useState<string>(
    users.find(u => u.rol === 'personal')?.id
      ? String(users.find(u => u.rol === 'personal')?.id)
      : ''
  );
  const todayIso = new Date().toISOString().split('T')[0];
  const [fechaInicio, setFechaInicio] = useState(`${todayIso}T08:00`);
  const [fechaFin, setFechaFin] = useState(`${todayIso}T10:00`);

  const teachers = users.filter(u => u.rol === 'personal');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim() || !fechaInicio || !fechaFin) return;

    crearEvento({
      titulo: titulo.trim(),
      tipo,
      profesor_id: tipo === 'clase' && profesorId ? Number(profesorId) : null,
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
    });

    setTitulo('');
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E2E6E2]">
        <h1 className="text-2xl font-bold text-[#141E19] tracking-tight">
          Planificación y Agenda Académica
        </h1>
        <p className="text-sm text-[#5A6760] mt-1">
          Carga de actividades pedagógicas, cátedras institucionales y efemérides
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Card (5 cols) */}
        <section className="lg:col-span-5 surface-panel p-6 space-y-4">
          <div className="pb-3 border-b border-[#E2E6E2]">
            <h2 className="text-sm font-bold text-[#141E19] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#0C5528]" />
              <span>Agendar nueva actividad</span>
            </h2>
            <p className="text-xs text-[#5A6760] mt-0.5">
              Publica la actividad en el calendario de docentes y personal
            </p>
          </div>

          <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
            <div>
              <label htmlFor="plan-titulo" className="block font-semibold text-[#141E19] mb-1">
                Nombre de la asignación / cátedra / reunión
              </label>
              <input
                id="plan-titulo"
                type="text"
                value={titulo}
                onChange={e => setTitulo(e.target.value)}
                placeholder="Ej: Física de 5to Año, Consejo de Profesores"
                required
                className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
              />
            </div>

            <div>
              <label htmlFor="plan-tipo" className="block font-semibold text-[#141E19] mb-1">
                Tipo de actividad
              </label>
              <select
                id="plan-tipo"
                value={tipo}
                onChange={e => setTipo(e.target.value as TipoEvento)}
                className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-medium focus:outline-none focus:bg-white focus:border-[#0C5528]"
              >
                <option value="clase">Clase académica ordinaria</option>
                <option value="feriado">Día feriado obligatorio</option>
                <option value="institucional">Evento / reunión administrativa</option>
              </select>
            </div>

            {tipo === 'clase' && (
              <div>
                <label htmlFor="plan-prof" className="block font-semibold text-[#141E19] mb-1">
                  Docente responsable
                </label>
                <select
                  id="plan-prof"
                  value={profesorId}
                  onChange={e => setProfesorId(e.target.value)}
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                >
                  <option value="">Seleccione docente...</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.apellido}, {t.nombre}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="plan-ini" className="block font-semibold text-[#141E19] mb-1">
                  Fecha y hora inicio
                </label>
                <input
                  id="plan-ini"
                  type="datetime-local"
                  value={fechaInicio}
                  onChange={e => setFechaInicio(e.target.value)}
                  required
                  className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>
              <div>
                <label htmlFor="plan-fin" className="block font-semibold text-[#141E19] mb-1">
                  Fecha y hora cierre
                </label>
                <input
                  id="plan-fin"
                  type="datetime-local"
                  value={fechaFin}
                  onChange={e => setFechaFin(e.target.value)}
                  required
                  className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold rounded-lg transition-ui cursor-pointer inline-flex items-center justify-center gap-2 mt-2"
            >
              <CloudCheck className="w-4 h-4 text-amber-300" />
              <span>Publicar en calendario</span>
            </button>
          </form>
        </section>

        {/* Activities List (7 cols) */}
        <section className="lg:col-span-7 surface-panel overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E6E2] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#141E19]">Catálogo de actividades</h2>
            <span className="text-xs font-mono-tabular text-[#5A6760]">
              {events.length} agendada(s)
            </span>
          </div>

          <div className="divide-y divide-[#E2E6E2] max-h-[520px] overflow-y-auto">
            {events.length > 0 ? (
              events.map(ev => {
                const teacher = ev.profesor_id
                  ? users.find(u => u.id === ev.profesor_id)
                  : null;
                return (
                  <div
                    key={ev.id}
                    className="px-5 py-3.5 hover:bg-[#F6F7F5]/60 transition-ui flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-semibold text-[#141E19] truncate">{ev.titulo}</div>
                      <div className="text-[11px] text-[#5A6760] font-mono-tabular">
                        {ev.fecha_inicio.replace('T', ' ')} —{' '}
                        {ev.fecha_fin.split('T')[1] || ev.fecha_fin}
                      </div>
                      {teacher && (
                        <div className="text-[11px] text-[#0C5528] font-medium">
                          Prof. {teacher.nombre} {teacher.apellido}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-xs font-semibold whitespace-nowrap ${
                          ev.tipo === 'clase'
                            ? 'text-sky-700'
                            : ev.tipo === 'feriado'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {getEventTypeLabel(ev.tipo)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Eliminar actividad ${ev.titulo}`}
                        onClick={() => eliminarEvento(ev.id)}
                        className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg transition-ui cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center text-xs text-[#5A6760]">
                No hay actividades agendadas en el calendario.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
