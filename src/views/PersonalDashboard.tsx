import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { StatusTag } from '../components/StatusTag';
import { PdfAttachmentBadge } from '../components/PdfAttachmentBadge';
import {
  getLocalIsoDate,
  filterAssignmentsForUser,
  formatDateDMY,
  formatTimeShort,
  getAssignmentScopeLabel,
  getAttendanceStatusPresentation,
  getEventTypeLabel,
  getRoleDisplayLabel,
} from '../utils/formatters';
import {
  isPdfFilenameAndMime,
  isValidPdfDataUrl,
  MAX_PDF_BYTES,
  serializePdfAttachment,
} from '../utils/attachments';
import {
  Clock,
  QrCode,
  CalendarCheck,
  XCircle,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  ScanLine,
  Camera,
  UploadCloud,
  IdCard,
  Printer,
  X,
  FileText,
  Inbox,
  Layers,
  Trash2,
} from 'lucide-react';
import {
  generateQRCodeUrl,
  getStaffQRPayload,
  scanQRFromVideo,
  scanQRFromFile,
  playScanSuccessSound,
} from '../utils/qrHelper';

interface PersonalDashboardProps {
  onNavigate?: (view: string, params?: any) => void;
}

interface SelectedPdfState {
  name: string;
  size: number;
  payload: string;
}

export const PersonalDashboard: React.FC<PersonalDashboardProps> = ({ onNavigate }) => {
  const {
    currentUser,
    attendances,
    events,
    permissions,
    assignments,
    templates,
    config,
    registrarAsistencia,
    reportarInasistencia,
    solicitarPermiso,
  } = useApp();

  const user = currentUser;
  const userId = user?.id || 1;
  const todayIso = getLocalIsoDate();

  const [permisoStart, setPermisoStart] = useState(todayIso);
  const [permisoEnd, setPermisoEnd] = useState(todayIso);
  const [permisoMotivo, setPermisoMotivo] = useState('salud');
  const [permisoObs, setPermisoObs] = useState('');
  const [permisoPdf, setPermisoPdf] = useState<SelectedPdfState | null>(null);
  const [permisoPdfError, setPermisoPdfError] = useState<string | null>(null);

  const [inasistenciaFecha, setInasistenciaFecha] = useState(todayIso);
  const [inasistenciaMotivo, setInasistenciaMotivo] = useState('salud');
  const [inasistenciaObs, setInasistenciaObs] = useState('');
  const [inasistenciaPdf, setInasistenciaPdf] = useState<SelectedPdfState | null>(null);
  const [inasistenciaPdfError, setInasistenciaPdfError] = useState<string | null>(null);

  const misRegistros = useMemo(() => {
    return attendances
      .filter(a => a.usuario_id === userId)
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
  }, [attendances, userId]);

  const misPermisos = useMemo(() => {
    return permissions
      .filter(p => p.usuario_id === userId)
      .sort((a, b) => b.fecha_inicio.localeCompare(a.fecha_inicio) || b.id - a.id);
  }, [permissions, userId]);

  const permisosUsados = useMemo(() => {
    return permissions.filter(p => p.usuario_id === userId && p.estado !== 'Rechazado').length;
  }, [permissions, userId]);

  const maxPermisos = user?.limite_permisos ?? config.limite_permisos;

  const misEventos = useMemo(() => {
    return events.filter(e => e.tipo !== 'clase' || e.profesor_id === userId);
  }, [events, userId]);

  const userAssignments = useMemo(() => {
    return filterAssignmentsForUser(assignments, user).filter(asig => {
      const tpl = templates.find(t => t.id === asig.plantilla_id);
      return Boolean(tpl && tpl.activa !== false);
    });
  }, [assignments, templates, user]);

  const isAdministrativo = user?.rol === 'administrativo';
  const pendingReviewCount = useMemo(() => {
    if (!isAdministrativo) return 0;
    const pendingPerm = permissions.filter(p => p.estado === 'Pendiente').length;
    const pendingJust = attendances.filter(a => a.estado === 'Inasistencia Reportada').length;
    return pendingPerm + pendingJust;
  }, [isAdministrativo, permissions, attendances]);

  const [showQRModal, setShowQRModal] = useState(false);
  const [qrModalTab, setQrModalTab] = useState<'scan' | 'carnet'>('scan');
  const [personalQRUrl, setPersonalQRUrl] = useState<string>('');
  const [showPermisoModal, setShowPermisoModal] = useState(false);
  const [showInasistenciaModal, setShowInasistenciaModal] = useState(false);

  const [isCamActive, setIsCamActive] = useState<boolean>(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<{
    ok: boolean;
    message: string;
    estado?: string;
    hora?: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animRef = useRef<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (user) {
      const payload = getStaffQRPayload(user.id, `${user.nombre} ${user.apellido}`, user.rol);
      generateQRCodeUrl(payload).then(setPersonalQRUrl);
    }
  }, [user]);

  const startCamera = async () => {
    setCamError(null);
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setIsCamActive(true);
        startScanning();
      }
    } catch (err: any) {
      console.error('Camera error in PersonalDashboard:', err);
      setCamError(
        'No se pudo acceder a la cámara. Puedes usar "Registrar con 1 clic" o subir una foto del código QR.'
      );
      setIsCamActive(false);
    }
  };

  const stopCamera = () => {
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCamActive(false);
  };

  const startScanning = () => {
    const loop = () => {
      if (videoRef.current && canvasRef.current) {
        const decoded = scanQRFromVideo(videoRef.current, canvasRef.current);
        if (decoded) {
          playScanSuccessSound();
          const res = registrarAsistencia(userId, true);
          setScanResult(res);
          stopCamera();
          return;
        }
      }
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
  };

  const handleScanAttendance = () => {
    playScanSuccessSound();
    const res = registrarAsistencia(userId, true);
    setScanResult(res);
    stopCamera();
  };

  const handleFileScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const decoded = await scanQRFromFile(file);
      if (decoded) {
        playScanSuccessSound();
        const res = registrarAsistencia(userId, true);
        setScanResult(res);
      } else {
        setScanResult({
          ok: false,
          message: 'No se detectó un código QR legible en la imagen seleccionada.',
        });
      }
    } catch {
      setScanResult({ ok: false, message: 'Error procesando la imagen.' });
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handlePdfSelect = (
    file: File | undefined,
    onSuccess: (pdf: SelectedPdfState) => void,
    onError: (err: string | null) => void,
    inputEl: HTMLInputElement
  ) => {
    onError(null);
    if (!file) return;

    if (!isPdfFilenameAndMime(file.name, file.type)) {
      onError('Solo se permiten archivos en formato PDF (.pdf).');
      inputEl.value = '';
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      onError('El archivo PDF no debe superar los 2 MB.');
      inputEl.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!isValidPdfDataUrl(dataUrl)) {
        onError('El archivo seleccionado no tiene una cabecera PDF válida.');
        inputEl.value = '';
        return;
      }
      try {
        const payload = serializePdfAttachment(file.name, dataUrl);
        onSuccess({ name: file.name, size: file.size, payload });
      } catch (err: any) {
        onError(err?.message || 'No se pudo adjuntar el archivo PDF.');
        inputEl.value = '';
      }
    };
    reader.onerror = () => {
      onError('No se pudo leer el archivo PDF seleccionado.');
      inputEl.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleSendPermiso = (e: React.FormEvent) => {
    e.preventDefault();
    solicitarPermiso({
      usuario_id: userId,
      fecha_inicio: permisoStart,
      fecha_fin: permisoEnd,
      motivo: permisoMotivo,
      observaciones: permisoObs,
      archivo_adjunto: permisoPdf?.payload,
    });
    setShowPermisoModal(false);
    setPermisoObs('');
    setPermisoPdf(null);
    setPermisoPdfError(null);
  };

  const handleSendInasistencia = (e: React.FormEvent) => {
    e.preventDefault();
    reportarInasistencia({
      usuario_id: userId,
      fecha: inasistenciaFecha || todayIso,
      motivo: inasistenciaMotivo,
      observaciones: inasistenciaObs,
      archivo_adjunto: inasistenciaPdf?.payload,
    });
    setShowInasistenciaModal(false);
    setInasistenciaFecha(todayIso);
    setInasistenciaObs('');
    setInasistenciaPdf(null);
    setInasistenciaPdfError(null);
  };

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E2E6E2]">
        <div>
          <h1 className="text-2xl font-bold text-[#141E19] tracking-tight">
            Mi Cronograma y Asistencia
          </h1>
          <p className="text-sm text-[#5A6760] mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="whitespace-nowrap">
              Jornada habitual{' '}
              <span className="font-mono-tabular font-semibold text-[#141E19]">
                {user?.hora_entrada || '07:00'} – {user?.hora_salida || '13:00'}
              </span>
            </span>
            <span className="text-[#C8D0C8]" aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              Permisos usados:{' '}
              <span className="font-mono-tabular font-semibold text-[#141E19]">
                {permisosUsados} / {maxPermisos}
              </span>
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setScanResult(null);
              setShowQRModal(true);
            }}
            className="px-3.5 py-2 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-ui cursor-pointer whitespace-nowrap shrink-0"
          >
            <QrCode className="w-4 h-4 text-amber-300" />
            <span>Registrar asistencia</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPermisoModal(true)}
            className="px-3.5 py-2 border border-[#E2E6E2] bg-white hover:bg-[#F1F3F0] text-[#141E19] font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-ui cursor-pointer whitespace-nowrap shrink-0"
          >
            <CalendarCheck className="w-4 h-4 text-amber-600" />
            <span>Solicitar permiso</span>
          </button>

          <button
            type="button"
            onClick={() => setShowInasistenciaModal(true)}
            className="px-3.5 py-2 border border-red-200 bg-red-50/70 hover:bg-red-100/70 text-red-700 font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-ui cursor-pointer whitespace-nowrap shrink-0"
          >
            <XCircle className="w-4 h-4" />
            <span>Reportar inasistencia</span>
          </button>

          {isAdministrativo && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('solicitudes')}
              className="px-3.5 py-2 border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-ui cursor-pointer whitespace-nowrap shrink-0"
            >
              <Inbox className="w-4 h-4 text-[#DF5C12]" />
              <span>Revisar solicitudes ({pendingReviewCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Assigned Schedules (General / Role / Personal) */}
      {userAssignments.length > 0 && (
        <section className="surface-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-[#0C5528] flex items-center justify-center shrink-0 mt-0.5">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#141E19]">
                Horarios institucionales asignados ({userAssignments.length})
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                {userAssignments.map(asig => {
                  const tpl = templates.find(t => t.id === asig.plantilla_id);
                  if (!tpl) return null;
                  return (
                    <span
                      key={asig.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F6F7F5] border border-[#E2E6E2] text-[11px] font-medium text-[#141E19]"
                    >
                      <span className="font-semibold text-[#0C5528]">{tpl.nombre}</span>
                      <span className="text-[#88948D]">·</span>
                      <span className="text-[#5A6760]">{getAssignmentScopeLabel(asig)}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('personal_horario')}
              className="px-3 py-1.5 border border-[#E2E6E2] bg-white hover:bg-[#F6F7F5] text-xs font-semibold text-[#0C5528] rounded-lg transition-ui cursor-pointer whitespace-nowrap self-start sm:self-center shrink-0"
            >
              Ver detalle de horario
            </button>
          )}
        </section>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Agenda & Activities (7 cols) */}
        <section className="lg:col-span-7 surface-panel p-5 space-y-4 animate-panel-enter stagger-1">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E6E2]">
            <div>
              <h2 className="text-sm font-bold text-[#141E19] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#0C5528]" />
                <span>Mi calendario y horario académico</span>
              </h2>
              <p className="text-xs text-[#5A6760] mt-0.5">
                Cátedras asignadas, reuniones institucionales y feriados
              </p>
            </div>
            <span className="text-xs font-mono-tabular text-[#5A6760]">
              {misEventos.length} actividades
            </span>
          </div>

          {misEventos.length > 0 ? (
            <div className="divide-y divide-[#E2E6E2]">
              {misEventos.slice(0, 8).map(ev => {
                const isClass = ev.tipo === 'clase';
                const isFeriado = ev.tipo === 'feriado';
                return (
                  <div
                    key={ev.id}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#141E19] truncate">{ev.titulo}</div>
                      <div className="text-[11px] text-[#5A6760] font-mono-tabular mt-0.5">
                        {ev.fecha_inicio.replace('T', ' ')} a {ev.fecha_fin.split('T')[1] || ev.fecha_fin}
                      </div>
                    </div>

                    <span
                      className={`text-xs font-semibold shrink-0 whitespace-nowrap ${
                        isClass
                          ? 'text-sky-700'
                          : isFeriado
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {getEventTypeLabel(ev.tipo)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-[#5A6760]">
              No tienes actividades ni cátedras programadas en este período.
            </div>
          )}
        </section>

        {/* Right: Attendance History (5 cols) */}
        <section className="lg:col-span-5 surface-panel overflow-hidden animate-panel-enter stagger-2">
          <div className="px-5 py-4 border-b border-[#E2E6E2] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#141E19] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#0C5528]" />
                <span>Mi historial de asistencia</span>
              </h2>
              <p className="text-xs text-[#5A6760] mt-0.5">Marcaciones registradas</p>
            </div>
            <span className="text-xs font-mono-tabular text-[#5A6760]">
              {misRegistros.length} entradas
            </span>
          </div>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#F6F7F5] text-[#5A6760] font-semibold border-b border-[#E2E6E2] text-[11px]">
                  <th className="py-2.5 px-4">Fecha</th>
                  <th className="py-2.5 px-4">Hora</th>
                  <th className="py-2.5 px-4 text-right">Estatus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6E2]">
                {misRegistros.length > 0 ? (
                  misRegistros.map(reg => {
                    const presentation = getAttendanceStatusPresentation(reg.estado);
                    return (
                      <tr key={reg.id} className="hover:bg-[#F6F7F5]/60 transition-ui">
                        <td className="py-3 px-4 font-mono-tabular font-medium text-[#141E19] whitespace-nowrap align-top">
                          {formatDateDMY(reg.fecha)}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-[#5A6760] align-top">
                          <div>{formatTimeShort(reg.hora_registro)}</div>
                          {reg.minutos_retraso > 0 && (
                            <span className="block text-[11px] text-amber-700 font-semibold">
                              +{reg.minutos_retraso} min
                            </span>
                          )}
                          {reg.motivo && (
                            <div className="font-sans text-[11px] text-[#5A6760] capitalize mt-0.5">
                              {reg.motivo}
                            </div>
                          )}
                          {reg.archivo_adjunto && (
                            <div className="font-sans mt-1">
                              <PdfAttachmentBadge rawAttachment={reg.archivo_adjunto} compact />
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap align-top">
                          <StatusTag label={presentation.label} tone={presentation.tone} />
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={3} className="py-10 text-center text-[#5A6760]">
                      Aún no hay marcaciones registradas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* My Permissions & Justifications History */}
      {misPermisos.length > 0 && (
        <section className="surface-panel overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E6E2] flex items-center justify-between bg-[#F6F7F5]/60">
            <h2 className="text-sm font-bold text-[#141E19] flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-[#0C5528]" />
              <span>Mis solicitudes de permiso</span>
            </h2>
            <span className="text-xs font-mono-tabular font-semibold text-[#5A6760]">
              {misPermisos.length} solicitud(es)
            </span>
          </div>
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#F6F7F5] text-[#5A6760] font-semibold border-b border-[#E2E6E2] text-[11px]">
                  <th className="py-2.5 px-4">Período</th>
                  <th className="py-2.5 px-4">Motivo y respaldo</th>
                  <th className="py-2.5 px-4 text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6E2]">
                {misPermisos.map(perm => {
                  const status = getAttendanceStatusPresentation(perm.estado);
                  return (
                    <tr key={perm.id} className="hover:bg-[#F6F7F5]/60 transition-ui">
                      <td className="py-3 px-4 font-mono-tabular font-medium text-[#141E19] whitespace-nowrap align-top">
                        {formatDateDMY(perm.fecha_inicio)} – {formatDateDMY(perm.fecha_fin)}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-semibold text-[#141E19] capitalize">{perm.motivo}</div>
                        {perm.observaciones && (
                          <div className="text-[11px] text-[#5A6760] mt-0.5">{perm.observaciones}</div>
                        )}
                        {perm.archivo_adjunto && (
                          <PdfAttachmentBadge rawAttachment={perm.archivo_adjunto} compact />
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap align-top">
                        <StatusTag label={status.label} tone={status.tone} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <canvas ref={canvasRef} className="hidden" />
      <input type="file" ref={fileRef} onChange={handleFileScan} accept="image/*" className="hidden" />

      {/* Modal: Registrar Asistencia & Carnet Digital */}
      {showQRModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4 animate-backdrop-fade">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-[#E2E6E2] animate-modal-pop">
            <div className="bg-[#0A361C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <QrCode className="w-4 h-4 text-amber-300" />
                <span>Control de asistencia con código QR</span>
              </h3>
              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={() => {
                  stopCamera();
                  setShowQRModal(false);
                }}
                className="p-1 text-white/80 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex border-b border-[#E2E6E2] bg-[#F6F7F5] text-xs font-semibold">
              <button
                type="button"
                onClick={() => setQrModalTab('scan')}
                className={`flex-1 py-2.5 px-3 flex items-center justify-center gap-1.5 transition-ui cursor-pointer ${
                  qrModalTab === 'scan'
                    ? 'bg-white border-b-2 border-[#0C5528] text-[#0C5528]'
                    : 'text-[#5A6760] hover:text-[#141E19]'
                }`}
              >
                <ScanLine className="w-3.5 h-3.5" />
                <span>Escanear portería</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setQrModalTab('carnet');
                }}
                className={`flex-1 py-2.5 px-3 flex items-center justify-center gap-1.5 transition-ui cursor-pointer ${
                  qrModalTab === 'carnet'
                    ? 'bg-white border-b-2 border-[#0C5528] text-[#0C5528]'
                    : 'text-[#5A6760] hover:text-[#141E19]'
                }`}
              >
                <IdCard className="w-3.5 h-3.5" />
                <span>Mi carnet digital QR</span>
              </button>
            </div>

            <div className="p-5 text-center space-y-4">
              {qrModalTab === 'scan' ? (
                <>
                  <div className="relative w-full max-w-xs mx-auto h-56 bg-[#0B1215] rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
                    <video
                      ref={videoRef}
                      className={`w-full h-full object-cover ${isCamActive ? 'block' : 'hidden'}`}
                      autoPlay
                      muted
                      playsInline
                    />

                    {!isCamActive && (
                      <div className="p-4 text-center space-y-2.5 z-10">
                        <div className="w-11 h-11 rounded-xl bg-white/10 text-emerald-400 flex items-center justify-center mx-auto">
                          <Camera className="w-5 h-5" />
                        </div>
                        <p className="text-xs text-slate-300">
                          Activa la cámara para escanear el código QR de portería
                        </p>
                        <button
                          type="button"
                          onClick={startCamera}
                          className="px-3.5 py-2 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold text-xs rounded-lg transition-ui cursor-pointer"
                        >
                          Encender cámara
                        </button>
                      </div>
                    )}

                    {isCamActive && (
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                        <div className="w-36 h-36 border-2 border-emerald-400 rounded-xl relative overflow-hidden">
                          <div
                            aria-hidden="true"
                            className="absolute left-1 right-1 top-1.5 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-qr-sweep"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="absolute top-2 right-2 pointer-events-auto px-2.5 py-1 bg-black/70 text-white text-[11px] rounded-md cursor-pointer"
                        >
                          Apagar
                        </button>
                      </div>
                    )}
                  </div>

                  {camError && (
                    <div className="p-2.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-lg text-xs text-left">
                      {camError}
                    </div>
                  )}

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={handleScanAttendance}
                      className="w-full py-2.5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold rounded-lg text-xs transition-ui cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4 text-amber-300" />
                      <span>Registrar asistencia inmediata</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="w-full py-2 bg-[#F6F7F5] hover:bg-[#F1F3F0] border border-[#E2E6E2] text-[#141E19] font-semibold rounded-lg text-xs transition-ui cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>Subir foto o archivo con QR</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="p-5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-xl text-center">
                    <span className="text-[11px] font-semibold text-[#0C5528] block mb-1">
                      Credencial Digital Institucional
                    </span>
                    <div className="font-serif-editorial text-lg font-bold text-[#141E19]">
                      {user?.nombre} {user?.apellido}
                    </div>
                    <div className="text-xs text-[#5A6760] mt-0.5">
                      {getRoleDisplayLabel(user?.rol || 'personal')} ·{' '}
                      {user?.departamento || 'U.E. La Constancia'}
                    </div>

                    <div className="my-4 p-3 bg-white rounded-xl inline-block border border-[#E2E6E2]">
                      {personalQRUrl ? (
                        <img
                          src={personalQRUrl}
                          alt="QR Personal"
                          className="w-40 h-40 mx-auto object-contain"
                        />
                      ) : (
                        <div className="w-40 h-40 flex items-center justify-center text-xs text-[#5A6760]">
                          Generando QR...
                        </div>
                      )}
                      <div className="text-[11px] font-mono-tabular text-[#5A6760] mt-1">
                        ID #{user?.id}
                      </div>
                    </div>

                    <p className="text-[11px] text-[#5A6760]">
                      Presenta este código al escáner de portería al ingresar.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full py-2.5 bg-white hover:bg-[#F6F7F5] border border-[#E2E6E2] text-[#141E19] font-semibold rounded-lg text-xs transition-ui cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir carnet</span>
                  </button>
                </div>
              )}

              {scanResult && (
                <div
                  className={`p-3 rounded-lg text-xs text-left flex items-start gap-2 border ${
                    scanResult.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  {scanResult.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-semibold">{scanResult.message}</div>
                    {scanResult.estado && (
                      <div className="text-[11px] opacity-85 mt-0.5 font-mono-tabular">
                        Estatus: {scanResult.estado} · Hora: {scanResult.hora}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Solicitar Permiso */}
      {showPermisoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4 animate-backdrop-fade">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-[#E2E6E2] animate-modal-pop">
            <div className="bg-[#0A361C] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-amber-300" />
                <span>Solicitar permiso institucional</span>
              </h3>
              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={() => setShowPermisoModal(false)}
                className="p-1 text-white/80 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendPermiso} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-xs text-[#141E19] flex items-center justify-between">
                <span>Permisos utilizados este período</span>
                <span className="font-mono-tabular font-bold">
                  {permisosUsados} / {maxPermisos}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="permiso-start" className="block font-semibold text-[#141E19] mb-1">
                    Desde
                  </label>
                  <input
                    id="permiso-start"
                    type="date"
                    value={permisoStart}
                    onChange={e => setPermisoStart(e.target.value)}
                    required
                    className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  />
                </div>
                <div>
                  <label htmlFor="permiso-end" className="block font-semibold text-[#141E19] mb-1">
                    Hasta
                  </label>
                  <input
                    id="permiso-end"
                    type="date"
                    value={permisoEnd}
                    onChange={e => setPermisoEnd(e.target.value)}
                    required
                    className="w-full p-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="permiso-motivo" className="block font-semibold text-[#141E19] mb-1">
                  Motivo
                </label>
                <select
                  id="permiso-motivo"
                  value={permisoMotivo}
                  onChange={e => setPermisoMotivo(e.target.value)}
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                >
                  <option value="salud">Cita médica / salud</option>
                  <option value="personal">Asunto personal justificado</option>
                  <option value="emergencia">Emergencia familiar</option>
                  <option value="otro">Otro motivo</option>
                </select>
              </div>

              <div>
                <label htmlFor="permiso-obs" className="block font-semibold text-[#141E19] mb-1">
                  Detalles de la solicitud
                </label>
                <textarea
                  id="permiso-obs"
                  value={permisoObs}
                  onChange={e => setPermisoObs(e.target.value)}
                  rows={3}
                  placeholder="Explica brevemente el motivo del permiso..."
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>

              <div>
                <label htmlFor="permiso-file" className="block font-semibold text-[#141E19] mb-1">
                  Adjuntar justificante (únicamente PDF)
                </label>
                {permisoPdf ? (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-[#0C5528] shrink-0" />
                      <div className="min-w-0">
                        <div className="font-semibold text-[#141E19] truncate">{permisoPdf.name}</div>
                        <div className="text-[11px] text-[#5A6760] font-mono-tabular">
                          {(permisoPdf.size / 1024).toFixed(1)} KB · PDF validado
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Quitar archivo PDF de permiso"
                      onClick={() => {
                        setPermisoPdf(null);
                        setPermisoPdfError(null);
                      }}
                      className="p-1.5 text-red-700 hover:bg-red-100 rounded-lg transition-ui cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="permiso-file"
                    className="flex flex-col items-center justify-center gap-1.5 p-3.5 bg-[#F6F7F5] hover:bg-emerald-50/50 border border-dashed border-[#C8D0C8] hover:border-[#0C5528] rounded-xl cursor-pointer transition-ui text-center"
                  >
                    <UploadCloud className="w-5 h-5 text-[#0C5528]" />
                    <span className="font-semibold text-[#141E19]">
                      Seleccionar archivo PDF
                    </span>
                    <span className="text-[11px] text-[#5A6760]">
                      Solo formato .pdf (máximo 2 MB)
                    </span>
                    <input
                      id="permiso-file"
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={e =>
                        handlePdfSelect(
                          e.target.files?.[0],
                          setPermisoPdf,
                          setPermisoPdfError,
                          e.currentTarget
                        )
                      }
                      className="sr-only"
                    />
                  </label>
                )}
                {permisoPdfError && (
                  <p role="alert" className="text-[11px] text-red-700 font-medium mt-1.5">
                    {permisoPdfError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold rounded-lg transition-ui cursor-pointer"
              >
                Enviar solicitud a Dirección
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reportar Inasistencia */}
      {showInasistenciaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4 animate-backdrop-fade">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-[#E2E6E2] animate-modal-pop">
            <div className="bg-red-700 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <XCircle className="w-4 h-4" />
                <span>Justificar inasistencia</span>
              </h3>
              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={() => setShowInasistenciaModal(false)}
                className="p-1 text-white/80 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendInasistencia} className="p-6 space-y-4 text-xs">
              <div>
                <label htmlFor="ina-fecha" className="block font-semibold text-[#141E19] mb-1">
                  Fecha de la inasistencia
                </label>
                <input
                  id="ina-fecha"
                  type="date"
                  value={inasistenciaFecha}
                  onChange={e => setInasistenciaFecha(e.target.value)}
                  required
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>

              <div>
                <label htmlFor="ina-motivo" className="block font-semibold text-[#141E19] mb-1">
                  Motivo principal
                </label>
                <select
                  id="ina-motivo"
                  value={inasistenciaMotivo}
                  onChange={e => setInasistenciaMotivo(e.target.value)}
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                >
                  <option value="salud">Cita médica / reposo</option>
                  <option value="personal">Asunto personal de fuerza mayor</option>
                  <option value="emergencia">Emergencia familiar</option>
                  <option value="otro">Otro</option>
                </select>
              </div>

              <div>
                <label htmlFor="ina-obs" className="block font-semibold text-[#141E19] mb-1">
                  Detalles / observaciones
                </label>
                <textarea
                  id="ina-obs"
                  value={inasistenciaObs}
                  onChange={e => setInasistenciaObs(e.target.value)}
                  rows={3}
                  placeholder="Detalla brevemente las razones..."
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>

              <div>
                <label htmlFor="ina-file" className="block font-semibold text-[#141E19] mb-1">
                  Adjuntar justificante (únicamente PDF)
                </label>
                {inasistenciaPdf ? (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-[#0C5528] shrink-0" />
                      <div className="min-w-0">
                        <div className="font-semibold text-[#141E19] truncate">
                          {inasistenciaPdf.name}
                        </div>
                        <div className="text-[11px] text-[#5A6760] font-mono-tabular">
                          {(inasistenciaPdf.size / 1024).toFixed(1)} KB · PDF validado
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Quitar archivo PDF de inasistencia"
                      onClick={() => {
                        setInasistenciaPdf(null);
                        setInasistenciaPdfError(null);
                      }}
                      className="p-1.5 text-red-700 hover:bg-red-100 rounded-lg transition-ui cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="ina-file"
                    className="flex flex-col items-center justify-center gap-1.5 p-3.5 bg-[#F6F7F5] hover:bg-emerald-50/50 border border-dashed border-[#C8D0C8] hover:border-[#0C5528] rounded-xl cursor-pointer transition-ui text-center"
                  >
                    <UploadCloud className="w-5 h-5 text-red-700" />
                    <span className="font-semibold text-[#141E19]">
                      Seleccionar archivo PDF
                    </span>
                    <span className="text-[11px] text-[#5A6760]">
                      Solo formato .pdf (máximo 2 MB)
                    </span>
                    <input
                      id="ina-file"
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={e =>
                        handlePdfSelect(
                          e.target.files?.[0],
                          setInasistenciaPdf,
                          setInasistenciaPdfError,
                          e.currentTarget
                        )
                      }
                      className="sr-only"
                    />
                  </label>
                )}
                {inasistenciaPdfError && (
                  <p role="alert" className="text-[11px] text-red-700 font-medium mt-1.5">
                    {inasistenciaPdfError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-red-700 hover:bg-red-800 text-white font-semibold rounded-lg transition-ui cursor-pointer"
              >
                Enviar justificación de inasistencia
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
