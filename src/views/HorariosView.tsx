import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { getRoleDisplayLabel, formatDateDMY, getAssignmentScopeLabel } from '../utils/formatters';
import {
  Clock,
  BookOpen,
  Plus,
  Trash2,
  Printer,
  CheckCircle2,
  Layers,
  Sun,
  X,
} from 'lucide-react';

interface HorariosViewProps {
  onNavigate: (view: string) => void;
  initialUsuarioId?: number;
}

export const HorariosView: React.FC<HorariosViewProps> = ({ initialUsuarioId }) => {
  const {
    users,
    personalSchedules,
    templates,
    assignments,
    classes,
    guardarHorarioPersonal,
    guardarClasesDocente,
    crearPlantilla,
    asignarPlantilla,
    eliminarAsignacion,
  } = useApp();

  const personalUsers = useMemo(() => users.filter(u => u.rol !== 'directivo'), [users]);
  const roles = useMemo(
    () => Array.from(new Set(personalUsers.map(u => u.rol).filter(Boolean))),
    [personalUsers]
  );
  const departamentos = useMemo(
    () => Array.from(new Set(personalUsers.map(u => u.departamento).filter(Boolean))),
    [personalUsers]
  );

  const [selectedUserId, setSelectedUserId] = useState<number>(
    initialUsuarioId || personalUsers[0]?.id || users[0]?.id || 1
  );

  const selectedUser = useMemo(
    () => users.find(u => u.id === selectedUserId),
    [users, selectedUserId]
  );

  const [jornadas, setJornadas] = useState<{ [day: number]: { entrada: string; salida: string } }>(
    () => {
      const map: { [day: number]: { entrada: string; salida: string } } = {};
      for (let d = 0; d < 7; d++) {
        const match = personalSchedules.find(
          p => p.usuario_id === selectedUserId && p.dia_semana === d
        );
        map[d] = {
          entrada: match?.hora_entrada || (d < 5 ? '07:00' : ''),
          salida: match?.hora_salida || (d < 5 ? '13:00' : ''),
        };
      }
      return map;
    }
  );

  const [courseName, setCourseName] = useState<string>('');
  const [editableClasses, setEditableClasses] = useState<
    {
      nombre: string;
      dia_semana: number;
      hora_inicio: string;
      hora_fin: string;
      aula: string;
      tipo: 'clase' | 'receso';
    }[]
  >([]);

  React.useEffect(() => {
    const map: { [day: number]: { entrada: string; salida: string } } = {};
    for (let d = 0; d < 7; d++) {
      const match = personalSchedules.find(
        p => p.usuario_id === selectedUserId && p.dia_semana === d
      );
      map[d] = {
        entrada: match?.hora_entrada || (d < 5 ? selectedUser?.hora_entrada || '07:00' : ''),
        salida: match?.hora_salida || (d < 5 ? selectedUser?.hora_salida || '13:00' : ''),
      };
    }
    setJornadas(map);

    const teacherClasses = classes.filter(c => c.usuario_id === selectedUserId);
    if (teacherClasses.length > 0) {
      setCourseName(teacherClasses[0].curso || "Segundo Grado 'A'");
      setEditableClasses(
        teacherClasses.map(c => ({
          nombre: c.nombre,
          dia_semana: c.dia_semana,
          hora_inicio: c.hora_inicio,
          hora_fin: c.hora_fin,
          aula: c.aula || '',
          tipo: c.tipo,
        }))
      );
    } else {
      setCourseName('');
      setEditableClasses([]);
    }
  }, [selectedUserId, selectedUser, personalSchedules, classes]);

  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);

  const [templateName, setTemplateName] = useState<string>('');
  const [templateDesc, setTemplateDesc] = useState<string>('');
  const [templateDays, setTemplateDays] = useState<{
    [day: number]: { entrada: string; salida: string };
  }>({
    0: { entrada: '07:00', salida: '13:00' },
    1: { entrada: '07:00', salida: '13:00' },
    2: { entrada: '07:00', salida: '13:00' },
    3: { entrada: '07:00', salida: '13:00' },
    4: { entrada: '07:00', salida: '13:00' },
    5: { entrada: '', salida: '' },
    6: { entrada: '', salida: '' },
  });

  const [assignTemplateId, setAssignTemplateId] = useState<number>(templates[0]?.id || 0);
  const [assignTargetType, setAssignTargetType] = useState<'general' | 'rol' | 'departamento' | 'usuario'>('rol');
  const [assignRole, setAssignRole] = useState<string>(roles[0] || 'personal');
  const [assignDept, setAssignDept] = useState<string>(departamentos[0] || 'Ciencias');
  const [assignUser, setAssignUser] = useState<number>(
    personalUsers[0]?.id || users[0]?.id || 1
  );
  const [assignStart, setAssignStart] = useState<string>(new Date().toISOString().split('T')[0]);
  const [assignEnd, setAssignEnd] = useState<string>('');

  React.useEffect(() => {
    if (templates.length > 0 && !templates.some(t => t.id === assignTemplateId)) {
      setAssignTemplateId(templates[0].id);
    }
  }, [templates, assignTemplateId]);

  React.useEffect(() => {
    if (users.length > 0 && !users.some(u => u.id === selectedUserId)) {
      setSelectedUserId(personalUsers[0]?.id || users[0].id);
    }
    if (users.length > 0 && !users.some(u => u.id === assignUser)) {
      setAssignUser(personalUsers[0]?.id || users[0].id);
    }
  }, [users, personalUsers, selectedUserId, assignUser]);

  const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const dayShorts = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  const applyMorningPreset = () => {
    setJornadas(prev => {
      const next = { ...prev };
      for (let i = 0; i < 5; i++) {
        next[i] = { entrada: '07:00', salida: '13:00' };
      }
      return next;
    });
  };

  const handleSavePersonalSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    const array = Object.entries(jornadas).map(([dayStr, times]) => ({
      dia_semana: Number(dayStr),
      hora_entrada: times.entrada,
      hora_salida: times.salida,
    }));
    guardarHorarioPersonal(selectedUserId, array);
  };

  const handleAddClassRow = () => {
    setEditableClasses(prev => [
      ...prev,
      {
        nombre: '',
        dia_semana: 0,
        hora_inicio: '07:00',
        hora_fin: '08:00',
        aula: '',
        tipo: 'clase',
      },
    ]);
  };

  const handleRemoveClassRow = (index: number) => {
    setEditableClasses(prev => prev.filter((_, i) => i !== index));
  };

  const handleSaveClasses = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    guardarClasesDocente(selectedUserId, courseName, editableClasses);
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    const details = Object.entries(templateDays)
      .filter(([_, val]) => val.entrada && val.salida)
      .map(([dayStr, val]) => ({
        dia_semana: Number(dayStr),
        hora_entrada: val.entrada,
        hora_salida: val.salida,
      }));

    const res = await crearPlantilla(templateName, templateDesc, details);
    if (res.ok) {
      setTemplateName('');
      setTemplateDesc('');
    }
  };

  const handleAssignTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    asignarPlantilla({
      plantilla_id: assignTemplateId,
      usuario_id: assignTargetType === 'usuario' ? assignUser : null,
      rol: assignTargetType === 'general' ? 'general' : assignTargetType === 'rol' ? assignRole : null,
      departamento: assignTargetType === 'departamento' ? assignDept : null,
      fecha_inicio: assignStart,
      fecha_fin: assignEnd || null,
      prioridad:
        assignTargetType === 'usuario'
          ? 30
          : assignTargetType === 'departamento'
          ? 20
          : assignTargetType === 'rol'
          ? 10
          : 5,
    });
  };

  const blocksForPrint = useMemo(() => {
    const list = [...editableClasses].sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio));
    const uniqueBlocks: { start: string; end: string }[] = [];
    list.forEach(c => {
      if (!uniqueBlocks.some(b => b.start === c.hora_inicio && b.end === c.hora_fin)) {
        uniqueBlocks.push({ start: c.hora_inicio, end: c.hora_fin });
      }
    });
    return uniqueBlocks.sort((a, b) => a.start.localeCompare(b.start));
  }, [editableClasses]);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E2E6E2]">
        <h1 className="text-2xl font-bold text-[#141E19] tracking-tight">
          Gestión de Horarios y Cátedras
        </h1>
        <p className="text-sm text-[#5A6760] mt-1">
          Configura jornadas individuales, plantillas reutilizables y materias docentes por grado
        </p>
      </div>

      {/* Main Panel: Horario Individual & Clases */}
      <section className="surface-panel p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E6E2]">
          <div>
            <h2 className="text-base font-bold text-[#141E19] flex items-center gap-2">
              <Sun className="w-4 h-4 text-[#DF5C12]" />
              <span>Horario individual por funcionario</span>
            </h2>
            <p className="text-xs text-[#5A6760] mt-0.5">
              Personaliza la jornada semanal y las materias asignadas a cada miembro
            </p>
          </div>

          <div>
            <label htmlFor="hor-user-select" className="sr-only">
              Seleccionar funcionario
            </label>
            <select
              id="hor-user-select"
              value={selectedUserId}
              onChange={e => setSelectedUserId(Number(e.target.value))}
              className="text-xs font-semibold p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528] text-[#141E19]"
            >
              {personalUsers.map(u => (
                <option key={u.id} value={u.id}>
                  {u.apellido}, {u.nombre} ({getRoleDisplayLabel(u.rol)})
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedUser && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Weekly Times Form (7 cols) */}
              <form onSubmit={handleSavePersonalSchedule} className="lg:col-span-7 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                  <span className="text-xs font-semibold text-[#5A6760]">
                    Jornada semanal · {selectedUser.nombre} {selectedUser.apellido}
                  </span>
                  <button
                    type="button"
                    onClick={applyMorningPreset}
                    className="px-2.5 py-1 text-xs font-semibold bg-[#F6F7F5] text-[#0C5528] border border-[#E2E6E2] rounded-lg hover:bg-emerald-50 transition-ui cursor-pointer inline-flex items-center gap-1"
                  >
                    <Sun className="w-3.5 h-3.5 text-[#DF5C12]" />
                    <span>Aplicar 07:00 – 13:00 (L–V)</span>
                  </button>
                </div>

                <div className="border border-[#E2E6E2] rounded-xl overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="bg-[#F6F7F5] text-[#5A6760] font-semibold border-b border-[#E2E6E2] text-[11px]">
                        <th className="py-2.5 px-3">Día</th>
                        <th className="py-2.5 px-3">Entrada</th>
                        <th className="py-2.5 px-3">Salida</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6E2]">
                      {dayNames.map((name, idx) => (
                        <tr key={name} className="hover:bg-[#F6F7F5]/60">
                          <td className="py-2 px-3 font-medium text-[#141E19]">{name}</td>
                          <td className="py-2 px-3">
                            <input
                              type="time"
                              aria-label={`Entrada ${name}`}
                              value={jornadas[idx]?.entrada || ''}
                              onChange={e =>
                                setJornadas(prev => ({
                                  ...prev,
                                  [idx]: { ...prev[idx], entrada: e.target.value },
                                }))
                              }
                              className="text-xs p-1.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-md focus:outline-none focus:bg-white focus:border-[#0C5528] w-32 font-mono-tabular"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="time"
                              aria-label={`Salida ${name}`}
                              value={jornadas[idx]?.salida || ''}
                              onChange={e =>
                                setJornadas(prev => ({
                                  ...prev,
                                  [idx]: { ...prev[idx], salida: e.target.value },
                                }))
                              }
                              className="text-xs p-1.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-md focus:outline-none focus:bg-white focus:border-[#0C5528] w-32 font-mono-tabular"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button
                  type="submit"
                  className="py-2.5 px-4 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold text-xs rounded-lg transition-ui cursor-pointer inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-amber-300" />
                  <span>Guardar horario individual</span>
                </button>
              </form>

              {/* Right: Visual Matrix Preview (5 cols) */}
              <div className="lg:col-span-5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-medium text-[#5A6760] block">
                      Vista previa matricial
                    </span>
                    <span className="text-xs font-bold text-[#141E19]">
                      {selectedUser.nombre} {selectedUser.apellido}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-[#0C5528]">Jornada activa</span>
                </div>

                <div className="bg-white border border-[#E2E6E2] rounded-lg p-2.5">
                  <div className="grid grid-cols-8 gap-1 text-center">
                    <div className="h-6" />
                    {dayShorts.map(d => (
                      <div
                        key={d}
                        className="h-6 bg-[#0A361C] text-white text-[10px] font-semibold flex items-center justify-center rounded-xs"
                      >
                        {d}
                      </div>
                    ))}

                    {[7, 8, 9, 10, 11, 12, 13, 14, 15].map(hour => {
                      const hourStr = `${String(hour).padStart(2, '0')}:00`;
                      return (
                        <React.Fragment key={hour}>
                          <div className="h-5 text-[10px] text-[#5A6760] font-mono-tabular flex items-center justify-center bg-[#F6F7F5] rounded-xs">
                            {hourStr}
                          </div>
                          {[0, 1, 2, 3, 4, 5, 6].map(dayIndex => {
                            const entry = jornadas[dayIndex]?.entrada;
                            const exit = jornadas[dayIndex]?.salida;
                            const active =
                              entry && exit && entry <= hourStr && exit > hourStr;
                            return (
                              <div
                                key={dayIndex}
                                className={`h-5 rounded-xs border transition-colors ${
                                  active
                                    ? 'bg-[#DF5C12] border-[#DF5C12]'
                                    : 'bg-white border-[#E2E6E2]'
                                }`}
                              />
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                <p className="text-[11px] text-[#5A6760] leading-snug">
                  Los bloques resaltados muestran las horas cubiertas por la jornada configurada.
                </p>
              </div>
            </div>

            {/* Cátedras y Clases */}
            <div className="pt-6 border-t border-[#E2E6E2] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#141E19] flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#0C5528]" />
                    <span>Cátedras y clases asignadas</span>
                  </h3>
                  <p className="text-xs text-[#5A6760] mt-0.5">
                    Define materias, horarios, aulas y recreos del docente
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddClassRow}
                    className="px-3 py-1.5 border border-[#E2E6E2] bg-white hover:bg-[#F6F7F5] text-[#141E19] font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-ui cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#0C5528]" />
                    <span>Agregar clase</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPrintModal(true)}
                    className="px-3.5 py-1.5 bg-[#141E19] hover:bg-[#23312A] text-white font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-ui cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-amber-300" />
                    <span>Generar horario escolar</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveClasses} className="space-y-4">
                <div className="max-w-xs">
                  <label htmlFor="hor-curso" className="block text-xs font-semibold text-[#141E19] mb-1">
                    Curso / grado del horario
                  </label>
                  <input
                    id="hor-curso"
                    type="text"
                    value={courseName}
                    onChange={e => setCourseName(e.target.value)}
                    required
                    placeholder="Ej. Segundo Grado 'A'"
                    className="w-full text-xs p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528] font-medium text-[#141E19]"
                  />
                </div>

                <div className="space-y-2">
                  {editableClasses.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 bg-[#F6F7F5] border border-[#E2E6E2] rounded-xl items-end text-xs"
                    >
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#5A6760] mb-1">
                          Día
                        </label>
                        <select
                          value={item.dia_semana}
                          onChange={e => {
                            const val = Number(e.target.value);
                            setEditableClasses(prev =>
                              prev.map((c, i) => (i === idx ? { ...c, dia_semana: val } : c))
                            );
                          }}
                          className="w-full p-2 bg-white border border-[#E2E6E2] rounded-lg focus:outline-none"
                        >
                          {dayNames.map((n, i) => (
                            <option key={n} value={i}>
                              {n}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-[#5A6760] mb-1">
                          Materia / cátedra
                        </label>
                        <input
                          type="text"
                          value={item.nombre}
                          onChange={e => {
                            const val = e.target.value;
                            setEditableClasses(prev =>
                              prev.map((c, i) => (i === idx ? { ...c, nombre: val } : c))
                            );
                          }}
                          placeholder="Ej. Matemática"
                          required
                          className="w-full p-2 bg-white border border-[#E2E6E2] rounded-lg focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#5A6760] mb-1">
                          Entrada
                        </label>
                        <input
                          type="time"
                          value={item.hora_inicio}
                          onChange={e => {
                            const val = e.target.value;
                            setEditableClasses(prev =>
                              prev.map((c, i) => (i === idx ? { ...c, hora_inicio: val } : c))
                            );
                          }}
                          required
                          className="w-full p-2 bg-white border border-[#E2E6E2] rounded-lg focus:outline-none font-mono-tabular"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#5A6760] mb-1">
                          Salida
                        </label>
                        <input
                          type="time"
                          value={item.hora_fin}
                          onChange={e => {
                            const val = e.target.value;
                            setEditableClasses(prev =>
                              prev.map((c, i) => (i === idx ? { ...c, hora_fin: val } : c))
                            );
                          }}
                          required
                          className="w-full p-2 bg-white border border-[#E2E6E2] rounded-lg focus:outline-none font-mono-tabular"
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <label className="block text-[11px] font-semibold text-[#5A6760] mb-1">
                          Aula
                        </label>
                        <input
                          type="text"
                          value={item.aula}
                          onChange={e => {
                            const val = e.target.value;
                            setEditableClasses(prev =>
                              prev.map((c, i) => (i === idx ? { ...c, aula: val } : c))
                            );
                          }}
                          placeholder="Aula 4"
                          className="w-full p-2 bg-white border border-[#E2E6E2] rounded-lg focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <label className="block text-[11px] font-semibold text-[#5A6760] mb-1">
                          Tipo
                        </label>
                        <select
                          value={item.tipo}
                          onChange={e => {
                            const val = e.target.value as any;
                            setEditableClasses(prev =>
                              prev.map((c, i) => (i === idx ? { ...c, tipo: val } : c))
                            );
                          }}
                          className="w-full p-2 bg-white border border-[#E2E6E2] rounded-lg focus:outline-none"
                        >
                          <option value="clase">Clase</option>
                          <option value="receso">Receso</option>
                        </select>
                      </div>

                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          aria-label={`Quitar clase ${item.nombre || idx + 1}`}
                          onClick={() => handleRemoveClassRow(idx)}
                          className="p-2 border border-red-200 text-red-700 hover:bg-red-50 rounded-lg transition-ui cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  className="py-2.5 px-5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold text-xs rounded-lg transition-ui cursor-pointer inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-amber-300" />
                  <span>Asignar clases al docente</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </section>

      {/* Templates & Assignments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 surface-panel p-5 space-y-4">
          <div className="pb-3 border-b border-[#E2E6E2]">
            <h2 className="text-sm font-bold text-[#141E19] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#DF5C12]" />
              <span>Nueva plantilla de horario</span>
            </h2>
            <p className="text-xs text-[#5A6760] mt-0.5">
              Crea una jornada reutilizable para varios cargos
            </p>
          </div>

          <form onSubmit={handleCreateTemplate} className="space-y-3 text-xs">
            <div>
              <label htmlFor="tpl-name" className="block font-semibold text-[#141E19] mb-1">
                Nombre de la plantilla
              </label>
              <input
                id="tpl-name"
                type="text"
                value={templateName}
                onChange={e => setTemplateName(e.target.value)}
                placeholder="Ej. Jornada Turno Mañana"
                required
                className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
              />
            </div>

            <div>
              <label htmlFor="tpl-desc" className="block font-semibold text-[#141E19] mb-1">
                Descripción
              </label>
              <input
                id="tpl-desc"
                type="text"
                value={templateDesc}
                onChange={e => setTemplateDesc(e.target.value)}
                placeholder="Descripción opcional"
                className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
              />
            </div>

            <div className="space-y-1.5 pt-2">
              <span className="block font-semibold text-[#5A6760]">Definición por días</span>
              {dayNames.map((name, idx) => (
                <div key={name} className="flex items-center gap-2">
                  <span className="w-20 text-xs font-medium text-[#141E19]">{name}</span>
                  <input
                    type="time"
                    aria-label={`Plantilla entrada ${name}`}
                    value={templateDays[idx]?.entrada || ''}
                    onChange={e =>
                      setTemplateDays(prev => ({
                        ...prev,
                        [idx]: { ...prev[idx], entrada: e.target.value },
                      }))
                    }
                    className="p-1.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-md text-xs font-mono-tabular w-24"
                  />
                  <input
                    type="time"
                    aria-label={`Plantilla salida ${name}`}
                    value={templateDays[idx]?.salida || ''}
                    onChange={e =>
                      setTemplateDays(prev => ({
                        ...prev,
                        [idx]: { ...prev[idx], salida: e.target.value },
                      }))
                    }
                    className="p-1.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-md text-xs font-mono-tabular w-24"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-[#141E19] hover:bg-[#23312A] text-white font-semibold rounded-lg transition-ui cursor-pointer mt-2"
            >
              Crear plantilla
            </button>
          </form>
        </section>

        <div className="lg:col-span-7 space-y-5">
          <section className="surface-panel p-5 space-y-4">
            <div className="pb-3 border-b border-[#E2E6E2]">
              <h2 className="text-sm font-bold text-[#141E19] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#0C5528]" />
                <span>Asignar plantilla de horario</span>
              </h2>
              <p className="text-xs text-[#5A6760] mt-0.5">
                Aplica una jornada a un rol, departamento o usuario individual
              </p>
            </div>

            <form onSubmit={handleAssignTemplate} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="asig-tpl" className="block font-semibold text-[#141E19] mb-1">
                    Plantilla
                  </label>
                  <select
                    id="asig-tpl"
                    value={assignTemplateId}
                    onChange={e => setAssignTemplateId(Number(e.target.value))}
                    className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  >
                    {templates.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="asig-target" className="block font-semibold text-[#141E19] mb-1">
                    Aplicar a
                  </label>
                  <select
                    id="asig-target"
                    value={assignTargetType}
                    onChange={e => setAssignTargetType(e.target.value as any)}
                    className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  >
                    <option value="general">Rol general (Todo el personal)</option>
                    <option value="rol">Rol estructural</option>
                    <option value="departamento">Departamento</option>
                    <option value="usuario">Empleado específico</option>
                  </select>
                </div>
              </div>

              {assignTargetType === 'general' && (
                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg text-[11px] text-[#0C5528] font-medium">
                  Esta plantilla aplicará de forma general para todo el personal (docente, administrativo y obrero) y se mostrará en sus portales personales.
                </div>
              )}

              {assignTargetType === 'rol' && (
                <div>
                  <label htmlFor="asig-rol" className="block font-semibold text-[#141E19] mb-1">
                    Rol
                  </label>
                  <select
                    id="asig-rol"
                    value={assignRole}
                    onChange={e => setAssignRole(e.target.value)}
                    className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg"
                  >
                    {roles.map(r => (
                      <option key={r} value={r}>
                        {getRoleDisplayLabel(r)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {assignTargetType === 'departamento' && (
                <div>
                  <label htmlFor="asig-dept" className="block font-semibold text-[#141E19] mb-1">
                    Departamento
                  </label>
                  <select
                    id="asig-dept"
                    value={assignDept}
                    onChange={e => setAssignDept(e.target.value)}
                    className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg"
                  >
                    {departamentos.map(d => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {assignTargetType === 'usuario' && (
                <div>
                  <label htmlFor="asig-user" className="block font-semibold text-[#141E19] mb-1">
                    Empleado
                  </label>
                  <select
                    id="asig-user"
                    value={assignUser}
                    onChange={e => setAssignUser(Number(e.target.value))}
                    className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg"
                  >
                    {personalUsers.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.apellido}, {u.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="asig-start" className="block font-semibold text-[#141E19] mb-1">
                    Vigencia desde
                  </label>
                  <input
                    id="asig-start"
                    type="date"
                    value={assignStart}
                    onChange={e => setAssignStart(e.target.value)}
                    required
                    className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="asig-end" className="block font-semibold text-[#141E19] mb-1">
                    Hasta (opcional)
                  </label>
                  <input
                    id="asig-end"
                    type="date"
                    value={assignEnd}
                    onChange={e => setAssignEnd(e.target.value)}
                    className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold rounded-lg transition-ui cursor-pointer"
              >
                Guardar asignación
              </button>
            </form>
          </section>

          <section className="surface-panel overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E6E2]">
              <h3 className="font-bold text-sm text-[#141E19]">Asignaciones vigentes</h3>
            </div>
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-[#F6F7F5] border-b border-[#E2E6E2] text-[#5A6760] font-semibold text-[11px]">
                    <th className="py-2.5 px-4">Plantilla</th>
                    <th className="py-2.5 px-4">Destino</th>
                    <th className="py-2.5 px-4">Vigencia</th>
                    <th className="py-2.5 px-4 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6E2]">
                  {assignments.map(asig => {
                    const template = templates.find(t => t.id === asig.plantilla_id);
                    return (
                      <tr key={asig.id} className="hover:bg-[#F6F7F5]/60">
                        <td className="py-2.5 px-4 font-semibold text-[#141E19]">
                          {template?.nombre || `Plantilla #${asig.plantilla_id}`}
                        </td>
                        <td className="py-2.5 px-4 text-[#5A6760]">
                          {getAssignmentScopeLabel(asig, users)}
                        </td>
                        <td className="py-2.5 px-4 text-[#5A6760] font-mono-tabular whitespace-nowrap">
                          {formatDateDMY(asig.fecha_inicio)}{' '}
                          {asig.fecha_fin ? `— ${formatDateDMY(asig.fecha_fin)}` : '(Indefinido)'}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            aria-label={`Eliminar asignación ${template?.nombre || asig.id}`}
                            onClick={() => eliminarAsignacion(asig.id)}
                            className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg transition-ui cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      {/* Modal: Horario Escolar Imprimible */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4 overflow-y-auto animate-backdrop-fade">
          <div className="bg-[#F6F7F5] rounded-2xl shadow-2xl max-w-4xl w-full p-6 relative max-h-[95vh] overflow-y-auto border border-[#E2E6E2] animate-modal-pop">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#E2E6E2] no-print">
              <span className="text-xs font-semibold text-[#141E19]">
                Vista de impresión oficial · Horario escolar
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold text-xs rounded-lg transition-ui cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir / Guardar PDF</span>
                </button>
                <button
                  type="button"
                  aria-label="Cerrar vista de impresión"
                  onClick={() => setShowPrintModal(false)}
                  className="p-2 text-[#5A6760] hover:bg-[#E2E6E2]/50 rounded-lg transition-ui cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="school-schedule-print bg-white p-8 rounded-xl border-2 border-[#0A361C] text-[#141E19]">
              <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-4 mb-6 border-b-2 border-[#E2E6E2] pb-4">
                <div className="text-xs font-bold text-[#0C5528]">
                  U.E. "La Constancia"
                  <span className="block text-[#5A6760] font-normal mt-0.5">
                    Control Académico y Asistencia
                  </span>
                </div>
                <div className="text-center">
                  <h1 className="text-2xl font-serif-editorial font-bold text-[#141E19]">
                    Horario Escolar
                  </h1>
                  <span className="text-sm font-semibold text-[#DF5C12]">
                    {courseName || 'Grado asignado'}
                  </span>
                </div>
                <div className="text-right sm:text-center p-2.5 border border-[#E2E6E2] rounded-lg text-xs">
                  Docente titular
                  <strong className="block text-sm font-bold text-[#141E19] mt-0.5">
                    Prof. {selectedUser?.nombre} {selectedUser?.apellido}
                  </strong>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-[#141E19] text-center text-xs">
                  <thead>
                    <tr className="bg-[#0A361C] text-white font-semibold">
                      <th className="border border-[#141E19] p-2.5 w-12">N°</th>
                      <th className="border border-[#141E19] p-2.5 w-28">Hora</th>
                      <th className="border border-[#141E19] p-2.5">Lunes</th>
                      <th className="border border-[#141E19] p-2.5">Martes</th>
                      <th className="border border-[#141E19] p-2.5">Miércoles</th>
                      <th className="border border-[#141E19] p-2.5">Jueves</th>
                      <th className="border border-[#141E19] p-2.5">Viernes</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-[#F6F7F5] font-bold">
                      <td colSpan={2} className="border border-[#141E19] p-2">
                        Ingreso
                      </td>
                      <td colSpan={5} className="border border-[#141E19] p-2 font-mono-tabular">
                        {blocksForPrint[0]?.start || '07:00'}
                      </td>
                    </tr>

                    {blocksForPrint.map((b, idx) => {
                      const isRecess = editableClasses.some(
                        c =>
                          c.hora_inicio === b.start &&
                          c.hora_fin === b.end &&
                          c.tipo === 'receso'
                      );

                      if (isRecess) {
                        return (
                          <tr key={idx} className="bg-amber-50 font-semibold">
                            <td colSpan={2} className="border border-[#141E19] p-2.5 font-mono-tabular">
                              {b.start} – {b.end}
                            </td>
                            <td
                              colSpan={5}
                              className="border border-[#141E19] p-2.5 tracking-widest text-amber-900"
                            >
                              RECREO / RECESO
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr key={idx} className="h-12">
                          <td className="border border-[#141E19] p-2 font-semibold bg-[#F6F7F5]">
                            {idx + 1}°
                          </td>
                          <td className="border border-[#141E19] p-2 font-mono-tabular whitespace-nowrap font-semibold">
                            {b.start} – {b.end}
                          </td>
                          {[0, 1, 2, 3, 4].map(day => {
                            const c = editableClasses.find(
                              cl =>
                                cl.dia_semana === day &&
                                cl.hora_inicio === b.start &&
                                cl.hora_fin === b.end
                            );
                            return (
                              <td key={day} className="border border-[#141E19] p-2">
                                {c ? (
                                  <div>
                                    <div className="font-bold text-[#141E19]">{c.nombre}</div>
                                    {c.aula && (
                                      <small className="block text-[10px] text-[#5A6760]">
                                        ({c.aula})
                                      </small>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-[#C8D0C8]">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}

                    <tr className="bg-[#F6F7F5] font-bold">
                      <td colSpan={2} className="border border-[#141E19] p-2">
                        Salida
                      </td>
                      <td colSpan={5} className="border border-[#141E19] p-2 font-mono-tabular">
                        {blocksForPrint[blocksForPrint.length - 1]?.end || '13:00'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-4 p-3 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-xs text-[#141E19]">
                <strong>Nota institucional:</strong> Se exige puntualidad estricta respetando los
                horarios de ingreso y salida fijados mediante el código QR de portería.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
