import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { StatusTag } from '../components/StatusTag';
import { getAttendanceStatusPresentation, getRoleDisplayLabel } from '../utils/formatters';
import {
  QrCode,
  ArrowLeft,
  Printer,
  ShieldAlert,
  Clock,
  CheckCircle2,
  ScanLine,
  UserCheck,
  Wifi,
  WifiOff,
  RefreshCw,
  HardDriveDownload,
  Database,
  Camera,
  CameraOff,
  UploadCloud,
  IdCard,
  X,
  Volume2,
  AlertCircle,
} from 'lucide-react';
import {
  generateQRCodeUrl,
  getStationQRPayload,
  getStaffQRPayload,
  parseScannedQR,
  scanQRFromVideo,
  scanQRFromFile,
  playScanSuccessSound,
} from '../utils/qrHelper';
import { INSTITUTION_CONFIG } from '../config/systemConfig';

interface QRStationViewProps {
  onNavigate: (view: string, params?: any) => void;
}

interface OfflineScanRecord {
  id: number;
  usuario_id: number;
  nombre_completo: string;
  timestamp: string;
  hora_str: string;
}

const OFFLINE_QUEUE_KEY = 'constancia_porteria_offline_queue';

export const QRStationView: React.FC<QRStationViewProps> = ({ onNavigate }) => {
  const { users, currentUser, registrarAsistencia } = useApp();
  const realIsOnline = useOnlineStatus();

  const [forceSimulatedOffline, setForceSimulatedOffline] = useState(false);
  const effectiveOnline = realIsOnline && !forceSimulatedOffline;

  const [stationQRUrl, setStationQRUrl] = useState<string>('');
  const [selectedUserToScan, setSelectedUserToScan] = useState<number>(
    currentUser?.id || users[0]?.id || 1
  );
  const [scanResult, setScanResult] = useState<{
    ok: boolean;
    message: string;
    estado?: string;
    hora?: string;
    yaRegistrado?: boolean;
    usuario?: { nombre: string; apellido: string; rol: string; departamento?: string };
  } | null>(null);
  const [currentTime, setCurrentTime] = useState<string>('');

  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanningCooldown, setIsScanningCooldown] = useState<boolean>(false);

  const [showStaffCardsModal, setShowStaffCardsModal] = useState<boolean>(false);
  const [staffQRCodes, setStaffQRCodes] = useState<Record<number, string>>({});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cooldownRef = useRef<boolean>(false);

  const [offlineQueue, setOfflineQueue] = useState<OfflineScanRecord[]>(() => {
    try {
      const saved = localStorage.getItem(OFFLINE_QUEUE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(offlineQueue));
  }, [offlineQueue]);

  useEffect(() => {
    generateQRCodeUrl(getStationQRPayload()).then(url => {
      setStationQRUrl(url);
    });
  }, []);

  useEffect(() => {
    async function loadAllCards() {
      const map: Record<number, string> = {};
      for (const u of users) {
        const payload = getStaffQRPayload(u.id, `${u.nombre} ${u.apellido}`, u.rol);
        const url = await generateQRCodeUrl(payload);
        map[u.id] = url;
      }
      setStaffQRCodes(map);
    }
    loadAllCards();
  }, [users]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('es-VE', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleProcessScannedCode = (decodedText: string) => {
    if (isScanningCooldown) return;

    const parsed = parseScannedQR(decodedText, users);
    let targetUserId: number;

    if (parsed.type === 'user' && parsed.userId) {
      targetUserId = parsed.userId;
    } else if (parsed.type === 'station') {
      targetUserId = selectedUserToScan || currentUser?.id || users[0]?.id || 1;
    } else {
      const match = users.find(
        u =>
          decodedText.includes(String(u.id)) ||
          decodedText.toLowerCase().includes(u.correo.toLowerCase()) ||
          decodedText.toLowerCase().includes(u.nombre.toLowerCase())
      );
      targetUserId = match ? match.id : selectedUserToScan || 1;
    }

    const targetUser = users.find(u => u.id === targetUserId);
    if (!targetUser) {
      setScanResult({
        ok: false,
        message: `El código QR escaneado no coincide con ningún funcionario registrado.`,
      });
      return;
    }

    playScanSuccessSound();

    if (!effectiveOnline) {
      const now = new Date();
      const hora_str = now.toLocaleTimeString('es-VE', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      const record: OfflineScanRecord = {
        id: Date.now(),
        usuario_id: targetUserId,
        nombre_completo: `${targetUser.nombre} ${targetUser.apellido}`,
        timestamp: now.toISOString(),
        hora_str,
      };

      setOfflineQueue(prev => [record, ...prev]);
      setScanResult({
        ok: true,
        message: `Marcación de ${targetUser.nombre} ${targetUser.apellido} guardada localmente en portería.`,
        estado: 'Guardado Offline',
        hora: hora_str,
        usuario: targetUser,
      });
    } else {
      const res = registrarAsistencia(targetUserId, true);
      setScanResult({
        ...res,
        usuario: targetUser,
      });
    }

    cooldownRef.current = true;
    setIsScanningCooldown(true);
    setTimeout(() => {
      cooldownRef.current = false;
      setIsScanningCooldown(false);
    }, 2800);
  };

  const startCamera = async () => {
    setCameraError(null);
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: cameraFacing,
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setIsCameraActive(true);
        startScanningLoop();
      }
    } catch (err: any) {
      console.error('Error opening camera:', err);
      let errorText = 'No se pudo acceder a la cámara.';
      if (err.name === 'NotAllowedError') {
        errorText =
          'Permiso denegado para usar la cámara. Habilítalo en el navegador o sube una foto QR.';
      } else if (err.name === 'NotFoundError') {
        errorText = 'No se encontró ningún dispositivo de cámara en este equipo.';
      } else if (err.name === 'NotReadableError') {
        errorText = 'La cámara está siendo usada por otra aplicación.';
      }
      setCameraError(errorText);
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const startScanningLoop = () => {
    const scanFrame = () => {
      if (!streamRef.current || !videoRef.current) return;
      if (videoRef.current && canvasRef.current && !cooldownRef.current) {
        const decoded = scanQRFromVideo(videoRef.current, canvasRef.current);
        if (decoded) {
          handleProcessScannedCode(decoded);
        }
      }
      animFrameRef.current = requestAnimationFrame(scanFrame);
    };
    animFrameRef.current = requestAnimationFrame(scanFrame);
  };

  const toggleCameraFacing = () => {
    const nextFacing = cameraFacing === 'environment' ? 'user' : 'environment';
    setCameraFacing(nextFacing);
    if (isCameraActive) {
      setTimeout(() => startCamera(), 100);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const decoded = await scanQRFromFile(file);
      if (decoded) {
        handleProcessScannedCode(decoded);
      } else {
        setScanResult({
          ok: false,
          message: 'No se detectó ningún código QR legible en la imagen seleccionada.',
        });
      }
    } catch {
      setScanResult({
        ok: false,
        message: 'Error al procesar el archivo de imagen.',
      });
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleSyncQueue = () => {
    if (offlineQueue.length === 0) return;
    let syncCount = 0;
    offlineQueue.forEach(item => {
      registrarAsistencia(item.usuario_id, true);
      syncCount++;
    });

    setOfflineQueue([]);
    setScanResult({
      ok: true,
      message: `Se sincronizaron ${syncCount} marcación(es) acumuladas con el Libro Digital.`,
      estado: 'Sincronizado',
    });
  };

  const handleExportOfflineBackup = () => {
    if (offlineQueue.length === 0) return;
    const headers = ['ID', 'Funcionario', 'Hora Marcacion', 'Fecha ISO'];
    const rows = offlineQueue.map(item => [
      item.usuario_id,
      `"${item.nombre_completo}"`,
      item.hora_str,
      item.timestamp,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Respaldo_Porteria_Offline_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <canvas ref={canvasRef} className="hidden" />
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="image/*"
        className="hidden"
      />

      {/* Station Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E2E6E2]">
        <div>
          <h1 className="text-2xl font-bold text-[#141E19] tracking-tight">
            Estación QR de Portería
          </h1>
          <p className="text-sm text-[#5A6760] mt-1">
            {INSTITUTION_CONFIG.name} · Escaneo de carnets, marcación instantánea y respaldo sin conexión
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-3.5 py-2 rounded-lg bg-[#141E19] text-white font-mono-tabular text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-amber-300" />
            <span>{currentTime || '07:30:00 AM'}</span>
          </div>

          <button
            type="button"
            onClick={() => setForceSimulatedOffline(v => !v)}
            className={`px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-ui cursor-pointer whitespace-nowrap ${
              effectiveOnline
                ? 'bg-white border-[#E2E6E2] text-[#141E19] hover:bg-[#F1F3F0]'
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
          >
            {effectiveOnline ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-amber-700" />
            )}
            <span>{forceSimulatedOffline ? 'Restablecer red' : 'Simular modo offline'}</span>
          </button>
        </div>
      </div>

      {/* Live Scan Confirmation Banner */}
      {scanResult && (
        <div
          role="status"
          className={`p-4 rounded-xl border flex items-start gap-3 ${
            scanResult.ok
              ? scanResult.estado === 'Tarde'
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-red-50 border-red-200 text-red-950'
          }`}
        >
          {scanResult.ok ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          )}

          <div className="flex-1 text-xs space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-[#141E19]">
                {scanResult.ok ? 'Marcación validada' : 'Aviso de marcación'}
              </span>
              {scanResult.estado && (
                <StatusTag
                  label={getAttendanceStatusPresentation(scanResult.estado).label}
                  tone={getAttendanceStatusPresentation(scanResult.estado).tone}
                />
              )}
            </div>
            <p className="text-[#141E19]">{scanResult.message}</p>
            {scanResult.usuario && (
              <div className="text-[11px] text-[#5A6760] pt-1 font-mono-tabular">
                {scanResult.usuario.nombre} {scanResult.usuario.apellido} ·{' '}
                {getRoleDisplayLabel(scanResult.usuario.rol)} · Hora: {scanResult.hora}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main 2-Column Station Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Larger Station QR Stand + Compact Optical Camera Chamber (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Station QR Stand — Larger & Primary */}
          <section className="surface-panel p-6 flex flex-col sm:flex-row items-center gap-6">
            <div className="p-4 bg-[#F6F7F5] rounded-2xl border-2 border-[#E2E6E2] shrink-0 text-center shadow-xs">
              {stationQRUrl ? (
                <img
                  src={stationQRUrl}
                  alt="QR Portería La Constancia"
                  data-testid="station-qr-image"
                  className="w-56 h-56 sm:w-64 sm:h-64 object-contain mx-auto"
                />
              ) : (
                <div className="w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center text-[#5A6760] text-xs">
                  Generando QR...
                </div>
              )}
            </div>
            <div className="space-y-3 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-[#0C5528]">
                <QrCode className="w-3.5 h-3.5" />
                <span>Punto de escaneo principal</span>
              </div>
              <h2 className="text-lg font-bold text-[#141E19] leading-snug">
                Código QR institucional de portería
              </h2>
              <p className="text-xs text-[#5A6760] leading-relaxed">
                Imprime o mantén visible este código en recepción para que el personal registre su llegada desde su dispositivo al ingresar.
              </p>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold text-xs rounded-lg inline-flex items-center gap-2 transition-ui cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-amber-300" />
                <span>Imprimir QR de portería</span>
              </button>
            </div>
          </section>

          {/* Compact Dark Optical Scanner Chamber */}
          <section
            data-testid="optical-scanner-card"
            className="bg-[#0B1215] text-white rounded-xl p-4 border border-slate-800 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                  <ScanLine className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold text-white leading-tight">
                    Escáner óptico de códigos QR
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Lector auxiliar de carnets del personal en tiempo real
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isCameraActive && (
                  <button
                    type="button"
                    onClick={toggleCameraFacing}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium transition-ui cursor-pointer whitespace-nowrap"
                  >
                    Voltear cámara
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-ui cursor-pointer border border-slate-700 whitespace-nowrap"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-amber-300" />
                  <span>Subir foto QR</span>
                </button>
              </div>
            </div>

            <div
              data-testid="optical-scanner-viewport"
              className="relative w-full h-40 sm:h-44 bg-[#05080A] rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center"
            >
              <video
                ref={videoRef}
                className={`w-full h-full object-cover ${isCameraActive ? 'block' : 'hidden'}`}
                autoPlay
                muted
                playsInline
              />

              {!isCameraActive && (
                <div className="text-center p-4 space-y-2 z-10">
                  <div className="w-9 h-9 rounded-lg bg-slate-800/90 border border-slate-700 text-emerald-400 flex items-center justify-center mx-auto">
                    <Camera className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-white">Cámara lista para escanear</h3>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-0.5">
                      Activa la cámara para leer carnets al instante.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="py-1.5 px-3.5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold rounded-lg text-xs transition-ui cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5 text-amber-300" />
                    <span>Activar cámara de portería</span>
                  </button>
                </div>
              )}

              {isCameraActive && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-32 h-32 border-2 border-emerald-400 rounded-xl relative overflow-hidden flex items-center justify-center">
                    {!isScanningCooldown && (
                      <div
                        aria-hidden="true"
                        className="absolute left-1.5 right-1.5 top-1.5 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_8px_rgba(52,211,153,0.9)] animate-qr-sweep"
                      />
                    )}
                    {isScanningCooldown && (
                      <div className="absolute inset-0 bg-emerald-950/85 flex flex-col items-center justify-center p-2 text-center rounded-xl animate-modal-pop">
                        <CheckCircle2 className="w-6 h-6 text-emerald-400 mb-1" />
                        <span className="text-[11px] font-semibold text-white">QR procesado</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {isCameraActive && (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-black/70 hover:bg-black text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-ui cursor-pointer"
                >
                  <CameraOff className="w-3.5 h-3.5 text-red-400" />
                  <span>Detener</span>
                </button>
              )}
            </div>

            {cameraError && (
              <div className="p-2.5 bg-red-950/60 border border-red-800 text-red-200 text-xs rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{cameraError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Confirma con sonido al validar</span>
              </span>
              <span>Compatible con teléfonos, tablets y cámaras web</span>
            </div>
          </section>
        </div>

        {/* Right: Quick Staff Check-In + Offline Queue (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Quick 1-click Check-In */}
          <section className="surface-panel p-5 space-y-4">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E2E6E2]">
              <div>
                <h2 className="text-sm font-bold text-[#141E19] flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#0C5528]" />
                  <span>Validación rápida en portería</span>
                </h2>
                <p className="text-xs text-[#5A6760] mt-0.5">
                  Registra la llegada del funcionario en un clic
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowStaffCardsModal(true)}
                className="px-3 py-1.5 bg-[#F6F7F5] hover:bg-[#F1F3F0] border border-[#E2E6E2] rounded-lg text-xs font-semibold text-[#141E19] inline-flex items-center gap-1.5 transition-ui cursor-pointer shrink-0 whitespace-nowrap"
              >
                <IdCard className="w-3.5 h-3.5 text-[#DF5C12]" />
                <span>Carnets ({users.length})</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <label htmlFor="quick-scan-user" className="sr-only">
                Seleccionar funcionario
              </label>
              <select
                id="quick-scan-user"
                value={selectedUserToScan}
                onChange={e => setSelectedUserToScan(Number(e.target.value))}
                className="text-xs p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg flex-1 focus:outline-none focus:bg-white focus:border-[#0C5528]"
              >
                {users.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.apellido}, {u.nombre} · {getRoleDisplayLabel(u.rol)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const userObj = users.find(u => u.id === selectedUserToScan);
                  if (userObj) {
                    const payload = getStaffQRPayload(
                      userObj.id,
                      `${userObj.nombre} ${userObj.apellido}`,
                      userObj.rol
                    );
                    handleProcessScannedCode(payload);
                  }
                }}
                className="px-4 py-2.5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold text-xs rounded-lg transition-ui cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
                <span>Validar llegada</span>
              </button>
            </div>

            <div className="space-y-2 pt-1">
              <span className="text-xs font-semibold text-[#5A6760] block">
                Marcación instantánea por personal
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {users.map(u => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setSelectedUserToScan(u.id);
                      const payload = getStaffQRPayload(
                        u.id,
                        `${u.nombre} ${u.apellido}`,
                        u.rol
                      );
                      handleProcessScannedCode(payload);
                    }}
                    className="px-3 py-2 rounded-lg bg-[#F6F7F5] hover:bg-emerald-50 border border-[#E2E6E2] hover:border-emerald-300 text-xs font-medium text-[#141E19] hover:text-[#0C5528] transition-ui cursor-pointer text-left truncate"
                  >
                    {u.nombre} {u.apellido}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Offline Queue */}
          <section className="surface-panel p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#141E19] inline-flex items-center gap-2">
                <Database className="w-4 h-4 text-amber-600" />
                <span>Cola offline de portería</span>
              </span>
              <span className="font-mono-tabular font-semibold text-[#5A6760]">
                {offlineQueue.length} pendiente(s)
              </span>
            </div>

            {offlineQueue.length > 0 ? (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSyncQueue}
                  className="flex-1 py-2 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold rounded-lg text-xs inline-flex items-center justify-center gap-1.5 transition-ui cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sincronizar al servidor</span>
                </button>
                <button
                  type="button"
                  aria-label="Exportar respaldo CSV de cola offline"
                  onClick={handleExportOfflineBackup}
                  className="p-2 bg-white border border-[#E2E6E2] hover:bg-[#F6F7F5] text-[#141E19] rounded-lg transition-ui cursor-pointer"
                >
                  <HardDriveDownload className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#5A6760]">
                Sin marcaciones locales pendientes por sincronizar.
              </p>
            )}
          </section>

          {/* Footer Shortcuts */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onNavigate('director')}
              className="px-3.5 py-2 border border-[#E2E6E2] bg-white text-[#141E19] hover:bg-[#F1F3F0] font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-ui cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver a resumen</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reporte', { tipo_registro: 'asistencias' })}
              className="px-4 py-2 bg-[#141E19] hover:bg-[#23312A] text-white font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-ui cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
              <span>Ver libro de asistencias</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal: Carnets Digitales */}
      {showStaffCardsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4 animate-backdrop-fade">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-[#E2E6E2] animate-modal-pop">
            <div className="bg-[#0A361C] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <IdCard className="w-4 h-4 text-amber-300" />
                  <span>Carnets digitales del personal</span>
                </h3>
                <p className="text-xs text-emerald-100/80 mt-0.5">
                  Escanea directamente o registra la entrada de prueba
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar ventana de carnets"
                onClick={() => setShowStaffCardsModal(false)}
                className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-ui cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {users.map(u => {
                const qrUrl = staffQRCodes[u.id];
                return (
                  <div
                    key={u.id}
                    className="bg-white border border-[#E2E6E2] hover:border-[#0C5528] rounded-xl p-4 transition-ui text-center flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-[11px] font-mono-tabular text-[#5A6760]">
                        ID #{u.id}
                      </div>
                      <div className="text-xs font-bold text-[#141E19] mt-0.5">
                        {u.nombre} {u.apellido}
                      </div>
                      <div className="text-[11px] text-[#5A6760]">
                        {getRoleDisplayLabel(u.rol)} · {u.departamento || 'Institucional'}
                      </div>
                    </div>

                    <div className="my-3 p-2 bg-[#F6F7F5] rounded-lg inline-block border border-[#E2E6E2] mx-auto">
                      {qrUrl ? (
                        <img
                          src={qrUrl}
                          alt={`QR ${u.nombre}`}
                          className="w-28 h-28 mx-auto object-contain"
                        />
                      ) : (
                        <div className="w-28 h-28 flex items-center justify-center text-xs text-[#5A6760]">
                          Cargando...
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const payload = getStaffQRPayload(
                          u.id,
                          `${u.nombre} ${u.apellido}`,
                          u.rol
                        );
                        handleProcessScannedCode(payload);
                        setShowStaffCardsModal(false);
                      }}
                      className="w-full py-2 px-3 bg-[#F6F7F5] hover:bg-emerald-50 border border-[#E2E6E2] hover:border-[#0C5528] text-[#0C5528] font-semibold text-xs rounded-lg transition-ui cursor-pointer"
                    >
                      Validar llegada
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="p-4 bg-[#F6F7F5] border-t border-[#E2E6E2] flex items-center justify-between">
              <span className="text-xs text-[#5A6760] font-mono-tabular">
                {users.length} funcionario(s) con credencial QR
              </span>
              <button
                type="button"
                onClick={() => setShowStaffCardsModal(false)}
                className="px-4 py-2 bg-white border border-[#E2E6E2] hover:bg-[#F1F3F0] text-[#141E19] font-semibold text-xs rounded-lg transition-ui cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
