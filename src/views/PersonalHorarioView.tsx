import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  filterAssignmentsForUser,
  formatDateDMY,
  getAssignmentScopeLabel,
  getRoleDisplayLabel,
} from '../utils/formatters';
import { GraduationCap, Clock, BookOpen, Layers, MapPin } from 'lucide-react';

export const PersonalHorarioView: React.FC = () => {
  const { currentUser, assignments, templates, classes } = useApp();
  const user = currentUser;
  const userId = user?.id || 2;

  const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  const userAssignments = useMemo(() => {
    return filterAssignmentsForUser(assignments, user).filter(asig => {
      const tpl = templates.find(t => t.id === asig.plantilla_id);
      return Boolean(tpl && tpl.activa !== false);
    });
  }, [assignments, templates, user]);

  const classesByCourse = useMemo(() => {
    const userClasses = classes.filter(c => c.usuario_id === userId);
    const groups: { [curso: string]: typeof userClasses } = {};

    userClasses.forEach(c => {
      const course = c.curso?.trim() || 'Sin curso asignado';
      if (!groups[course]) groups[course] = [];
      groups[course].push(c);
    });

    Object.keys(groups).forEach(course => {
      groups[course].sort((a, b) => {
        if (a.dia_semana !== b.dia_semana) return a.dia_semana - b.dia_semana;
        return a.hora_inicio.localeCompare(b.hora_inicio);
      });
    });

    return groups;
  }, [classes, userId]);

  const courseNames = Object.keys(classesByCourse);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E2E6E2]">
        <h1 className="text-2xl font-bold text-[#141E19] tracking-tight">
          Mis Clases y Horario Escolar
        </h1>
        <p className="text-sm text-[#5A6760] mt-1">
          {getRoleDisplayLabel(user?.rol || 'personal')} · {user?.nombre} {user?.apellido} ·{' '}
          {user?.departamento || 'U.E. La Constancia'}
        </p>
      </div>

      {/* Section 1: Plantilla de Jornada */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-[#141E19] flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#0C5528]" />
          <span>Plantilla de jornada asignada</span>
        </h2>

        {userAssignments.length > 0 ? (
          userAssignments.map(asig => {
            const template = templates.find(t => t.id === asig.plantilla_id);
            if (!template) return null;
            const scopeLabel = getAssignmentScopeLabel(asig);

            return (
              <div key={asig.id} className="surface-panel overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E2E6E2] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-[#141E19]">{template.nombre}</h3>
                    <p className="text-xs text-[#5A6760] font-mono-tabular mt-0.5">
                      Vigente desde {formatDateDMY(asig.fecha_inicio)}{' '}
                      {asig.fecha_fin ? `hasta ${formatDateDMY(asig.fecha_fin)}` : '(Indefinido)'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-[#0C5528]">
                    {scopeLabel}
                  </span>
                </div>

                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-[#F6F7F5] text-[#5A6760] font-semibold border-b border-[#E2E6E2] text-[11px]">
                        <th className="py-2.5 px-4">Día</th>
                        <th className="py-2.5 px-4">Hora entrada</th>
                        <th className="py-2.5 px-4">Hora salida</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6E2]">
                      {template.detalles.map(d => (
                        <tr key={d.dia_semana} className="hover:bg-[#F6F7F5]/60">
                          <td className="py-2.5 px-4 font-medium text-[#141E19]">
                            {dayNames[d.dia_semana]}
                          </td>
                          <td className="py-2.5 px-4 font-mono-tabular text-[#5A6760]">
                            {d.hora_entrada}
                          </td>
                          <td className="py-2.5 px-4 font-mono-tabular text-[#5A6760]">
                            {d.hora_salida}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })
        ) : (
          <div className="surface-panel p-4 text-xs text-[#141E19] flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-[#0C5528] shrink-0" />
            <span>
              Su jornada configurada corresponde a{' '}
              <strong className="font-mono-tabular">
                {user?.hora_entrada || '07:00'} – {user?.hora_salida || '13:00'}
              </strong>{' '}
              (Lunes a Viernes).
            </span>
          </div>
        )}
      </section>

      {/* Section 2: Mis Horarios Por Grado */}
      <section className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#141E19] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#0C5528]" />
              <span>Horarios por grado y cátedra</span>
            </h2>
            <p className="text-xs text-[#5A6760] mt-0.5">
              Detalle semanal agrupado por curso asignado
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-[#5A6760]">
            {courseNames.length} grado(s)
          </span>
        </div>

        {courseNames.length > 0 ? (
          courseNames.map(course => {
            const courseClasses = classesByCourse[course];
            return (
              <div key={course} className="surface-panel overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E2E6E2] flex items-center justify-between bg-[#F6F7F5]/60">
                  <h3 className="font-bold text-sm text-[#141E19] flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-[#DF5C12]" />
                    <span>{course}</span>
                  </h3>
                  <span className="text-xs font-mono-tabular text-[#5A6760]">
                    {courseClasses.length} clase(s)
                  </span>
                </div>

                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-[#F6F7F5] text-[#5A6760] font-semibold border-b border-[#E2E6E2] text-[11px]">
                        <th className="py-2.5 px-4">Día</th>
                        <th className="py-2.5 px-4">Materia / asignación</th>
                        <th className="py-2.5 px-4">Horario</th>
                        <th className="py-2.5 px-4">Aula</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6E2]">
                      {courseClasses.map((item, idx) => (
                        <tr key={idx} className="hover:bg-[#F6F7F5]/60">
                          <td className="py-3 px-4 font-medium text-[#141E19]">
                            {dayNames[item.dia_semana]}
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-semibold text-[#141E19]">{item.nombre}</span>
                            {item.tipo === 'receso' && (
                              <span className="ml-2 text-[11px] font-semibold text-amber-700">
                                · Receso
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular text-[#5A6760] whitespace-nowrap">
                            {item.hora_inicio} – {item.hora_fin}
                          </td>
                          <td className="py-3 px-4 text-[#5A6760]">
                            {item.aula ? (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-[#88948D]" />
                                <span>{item.aula}</span>
                              </span>
                            ) : (
                              'Sin aula asignada'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })
        ) : (
          <div className="surface-panel p-8 border-dashed text-center text-xs text-[#5A6760]">
            Todavía no tienes clases asignadas por grado.
          </div>
        )}
      </section>
    </div>
  );
};
