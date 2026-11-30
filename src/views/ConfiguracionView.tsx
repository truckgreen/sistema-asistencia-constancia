import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Clock, ShieldCheck, RotateCcw } from 'lucide-react';

export const ConfiguracionView: React.FC = () => {
  const { config, actualizarConfiguracion, resetToDefaults } = useApp();

  const [horaEntrada, setHoraEntrada] = useState(config.hora_entrada_oficial);
  const [horaSalida, setHoraSalida] = useState(config.hora_salida_oficial || '15:30');
  const [diasLaborables, setDiasLaborables] = useState<number[]>(config.dias_laborables);
  const [limitePermisos, setLimitePermisos] = useState<number>(config.limite_permisos);

  React.useEffect(() => {
    setHoraEntrada(config.hora_entrada_oficial);
    setHoraSalida(config.hora_salida_oficial || '15:30');
    setDiasLaborables(config.dias_laborables);
    setLimitePermisos(config.limite_permisos);
  }, [config]);

  const days = [
    { num: 0, label: 'Lun' },
    { num: 1, label: 'Mar' },
    { num: 2, label: 'Mié' },
    { num: 3, label: 'Jue' },
    { num: 4, label: 'Vie' },
    { num: 5, label: 'Sáb' },
    { num: 6, label: 'Dom' },
  ];

  const handleToggleDay = (dayNum: number) => {
    setDiasLaborables(prev =>
      prev.includes(dayNum) ? prev.filter(d => d !== dayNum) : [...prev, dayNum].sort()
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    actualizarConfiguracion({
      hora_entrada_oficial: horaEntrada,
      hora_salida_oficial: horaSalida,
      dias_laborables: diasLaborables,
      limite_permisos: Number(limitePermisos),
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="pb-4 border-b border-[#E2E6E2]">
        <h1 className="text-2xl font-bold text-[#141E19] tracking-tight">
          Parámetros del Sistema
        </h1>
        <p className="text-sm text-[#5A6760] mt-1">
          Ajustes operacionales de control de entrada, días hábiles y puntualidad oficial
        </p>
      </div>

      <section className="surface-panel p-6 sm:p-8 space-y-6">
        <div className="pb-4 border-b border-[#E2E6E2]">
          <h2 className="text-base font-bold text-[#141E19] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#0C5528]" />
            <span>Configuración de jornada oficial</span>
          </h2>
          <p className="text-xs text-[#5A6760] mt-0.5">
            Establece las reglas institucionales para el cálculo automático de puntualidad
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          <div>
            <label htmlFor="cfg-entrada" className="block font-semibold text-[#141E19] mb-1.5">
              Hora oficial de entrada límite
            </label>
            <div className="relative">
              <Clock className="w-4 h-4 text-[#5A6760] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="cfg-entrada"
                type="time"
                value={horaEntrada}
                onChange={e => setHoraEntrada(e.target.value)}
                required
                className="w-full pl-10 pr-3.5 py-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-sm font-mono-tabular font-semibold text-[#141E19] focus:outline-none focus:bg-white focus:border-[#0C5528]"
              />
            </div>
            <p className="text-[11px] text-[#5A6760] mt-2 leading-relaxed bg-[#F6F7F5] p-3 rounded-lg border border-[#E2E6E2]">
              Todo escaneo de QR ejecutado después de esta hora se clasifica automáticamente como{' '}
              <strong className="text-[#141E19]">Con retraso</strong>, registrando los minutos excedidos.
            </p>
          </div>

          <div>
            <label htmlFor="cfg-salida" className="block font-semibold text-[#141E19] mb-1.5">
              Hora de salida referencial
            </label>
            <input
              id="cfg-salida"
              type="time"
              value={horaSalida}
              onChange={e => setHoraSalida(e.target.value)}
              className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-sm font-mono-tabular font-semibold text-[#141E19] focus:outline-none focus:bg-white focus:border-[#0C5528]"
            />
          </div>

          <div>
            <span className="block font-semibold text-[#141E19] mb-2">
              Días laborables semanales
            </span>
            <div className="flex flex-wrap gap-2">
              {days.map(d => {
                const active = diasLaborables.includes(d.num);
                return (
                  <button
                    key={d.num}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleToggleDay(d.num)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-ui cursor-pointer border ${
                      active
                        ? 'bg-[#0C5528] text-white border-[#0C5528]'
                        : 'bg-[#F6F7F5] text-[#5A6760] border-[#E2E6E2] hover:bg-[#F1F3F0] hover:text-[#141E19]'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="cfg-permisos" className="block font-semibold text-[#141E19] mb-1.5">
              Límite de permisos por persona
            </label>
            <input
              id="cfg-permisos"
              type="number"
              min="0"
              max="20"
              value={limitePermisos}
              onChange={e => setLimitePermisos(Number(e.target.value))}
              required
              className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-sm font-mono-tabular font-semibold text-[#141E19] focus:outline-none focus:bg-white focus:border-[#0C5528]"
            />
            <span className="text-[11px] text-[#5A6760] mt-1 block">
              Cantidad máxima de solicitudes de permiso justificadas por año escolar.
            </span>
          </div>

          <div className="pt-4 border-t border-[#E2E6E2] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={resetToDefaults}
              className="px-3.5 py-2 border border-[#E2E6E2] text-[#5A6760] hover:bg-[#F6F7F5] hover:text-[#141E19] rounded-lg font-semibold inline-flex items-center gap-1.5 transition-ui cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restaurar parámetros</span>
            </button>

            <button
              type="submit"
              className="px-5 py-2.5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold rounded-lg transition-ui cursor-pointer inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              <span>Guardar parámetros</span>
            </button>
          </div>
          <p className="text-[11px] text-[#5A6760]">
            Restaurar parámetros únicamente restablece la hora oficial, días hábiles y límite de permisos; no elimina asistencias ni justificaciones registradas.
          </p>
        </form>
      </section>
    </div>
  );
};
