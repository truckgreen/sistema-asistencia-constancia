import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { INSTITUTION_CONFIG } from '../config/systemConfig';
import { RolUsuario } from '../types';
import campusPhoto from '../assets/images/campus_editorial_courtyard_1795991305396.jpg';
import {
  GraduationCap,
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  BookOpen,
  Briefcase,
  Wrench,
  Shield,
  ShieldCheck,
  Mail,
} from 'lucide-react';

const ROLE_TABS: {
  id: RolUsuario;
  label: string;
  description: string;
  placeholder: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'directivo',
    label: 'Dirección',
    description: 'Panel directivo, reportes, personal y parámetros.',
    placeholder: 'admin o admin@institucion.edu',
    icon: Shield,
  },
  {
    id: 'personal',
    label: 'Profesor',
    description: 'Asistencia diaria, horarios y solicitud de permisos.',
    placeholder: 'carlos.silva o carlos.silva@institucion.edu',
    icon: BookOpen,
  },
  {
    id: 'administrativo',
    label: 'Administrativo',
    description: 'Control de jornada administrativa y permisos.',
    placeholder: 'elena.mendoza o elena.mendoza@institucion.edu',
    icon: Briefcase,
  },
  {
    id: 'obrero',
    label: 'Obrero',
    description: 'Registro de jornada operativa y justificaciones.',
    placeholder: 'juan.perez o juan.perez@institucion.edu',
    icon: Wrench,
  },
];

export const LoginView: React.FC = () => {
  const { adminClaimed, isGoogleAuthEnabled, claimAdmin, login, loginWithGoogle } = useApp();

  const [selectedRole, setSelectedRole] = useState<RolUsuario>('directivo');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [suggestedRole, setSuggestedRole] = useState<RolUsuario | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [setupNombre, setSetupNombre] = useState('Director');
  const [setupApellido, setSetupApellido] = useState('General');
  const [setupCorreo, setSetupCorreo] = useState('admin@institucion.edu');
  const [setupPassword, setSetupPassword] = useState('');
  const [showSetupPassword, setShowSetupPassword] = useState(false);

  const [logoError, setLogoError] = useState(false);
  const [campusError, setCampusError] = useState(false);

  const activeTab = ROLE_TABS.find(t => t.id === selectedRole) || ROLE_TABS[0];

  const handleRoleChange = (role: RolUsuario) => {
    setSelectedRole(role);
    setErrorMsg(null);
    setSuggestedRole(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuggestedRole(null);
    setIsSubmitting(true);

    const result = await login(identifier, password, selectedRole);
    setIsSubmitting(false);
    if (!result.ok) {
      setErrorMsg(result.message);
      if (result.suggestedRole) {
        setSuggestedRole(result.suggestedRole);
      }
    }
  };

  const handleClaimAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    const result = await claimAdmin({
      nombre: setupNombre,
      apellido: setupApellido,
      correo: setupCorreo,
      password: setupPassword,
    });
    setIsSubmitting(false);
    if (!result.ok) {
      setErrorMsg(result.message);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSuggestedRole(null);
    setIsSubmitting(true);
    const result = await loginWithGoogle();
    setIsSubmitting(false);
    if (!result.ok) {
      setErrorMsg(result.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F5] flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-5xl bg-white border border-[#E2E6E2] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch animate-modal-pop">
        {/* Left Brand & Architectural Context Panel */}
        <aside className="lg:col-span-5 relative bg-[#0A361C] text-white p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-5 lg:gap-8 overflow-hidden min-h-[210px] lg:min-h-[600px]">
          {!campusError && (
            <img
              src={campusPhoto}
              alt="Patio institucional U.E. La Constancia"
              referrerPolicy="no-referrer"
              onError={() => setCampusError(true)}
              className="absolute inset-0 w-full h-full object-cover object-center animate-hero-zoom"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#062312] via-[#0A361C]/80 to-[#0A361C]/55"
          />

          <div className="relative z-10 flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-white border border-white/30 flex items-center justify-center shrink-0 overflow-hidden p-0.5">
              {!logoError ? (
                <img
                  src="/assets/aistudio/image_6064e56d.png"
                  alt={`Escudo ${INSTITUTION_CONFIG.name}`}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <GraduationCap className="w-6 h-6 text-[#0C5528]" />
              )}
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white">
                {INSTITUTION_CONFIG.name}
              </div>
              <div className="text-xs text-emerald-100/85">
                Portal Institucional · Año Lectivo 2026
              </div>
            </div>
          </div>

          <div className="relative z-10 space-y-5 lg:space-y-6 mt-auto">
            <div className="space-y-2">
              <h1
                className="font-serif-editorial text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-white leading-snug"
                style={{ textWrap: 'balance' }}
              >
                Control de asistencias y gestión académica
              </h1>
              <p className="text-xs sm:text-sm text-emerald-50/90 leading-relaxed max-w-sm">
                Registro puntual de jornadas, carnets QR en portería y planificación escolar en un solo espacio.
              </p>
            </div>

            <div className="hidden lg:grid border-t border-white/20 pt-4 grid-cols-2 gap-x-4 gap-y-2 text-xs text-emerald-50/90">
              <div>Dirección · Control y nómina</div>
              <div>Profesor · Clases y asistencia</div>
              <div>Administrativo · Gestión diaria</div>
              <div>Obrero · Turnos y registros</div>
            </div>
          </div>
        </aside>

        {/* Right Form Panel */}
        <section className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
          <div className="max-w-md w-full mx-auto space-y-6 animate-panel-enter stagger-1">
            {adminClaimed === false ? (
              <>
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0C5528]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Configuración inicial</span>
                  </div>
                  <h2 className="text-2xl font-bold text-[#141E19] tracking-tight">
                    Crear acceso de Dirección
                  </h2>
                  <p className="text-sm text-[#5A6760]">
                    Define el usuario y contraseña del administrador principal para inicializar el sistema.
                  </p>
                </div>

                <form onSubmit={handleClaimAdminSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="setup-nombre" className="block text-xs font-semibold text-[#141E19] mb-1.5">
                        Nombre
                      </label>
                      <input
                        id="setup-nombre"
                        type="text"
                        value={setupNombre}
                        onChange={e => setSetupNombre(e.target.value)}
                        required
                        className="w-full px-3 py-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-sm text-[#141E19] focus:outline-none focus:bg-white focus:border-[#0C5528]"
                      />
                    </div>
                    <div>
                      <label htmlFor="setup-apellido" className="block text-xs font-semibold text-[#141E19] mb-1.5">
                        Apellido
                      </label>
                      <input
                        id="setup-apellido"
                        type="text"
                        value={setupApellido}
                        onChange={e => setSetupApellido(e.target.value)}
                        required
                        className="w-full px-3 py-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-sm text-[#141E19] focus:outline-none focus:bg-white focus:border-[#0C5528]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="setup-correo" className="block text-xs font-semibold text-[#141E19] mb-1.5">
                      Correo de Dirección
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#5A6760] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="setup-correo"
                        type="email"
                        value={setupCorreo}
                        onChange={e => setSetupCorreo(e.target.value)}
                        required
                        className="w-full pl-10 pr-3.5 py-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-sm text-[#141E19] focus:outline-none focus:bg-white focus:border-[#0C5528]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="setup-password" className="block text-xs font-semibold text-[#141E19] mb-1.5">
                      Nueva contraseña
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#5A6760] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="setup-password"
                        type={showSetupPassword ? 'text' : 'password'}
                        value={setupPassword}
                        onChange={e => setSetupPassword(e.target.value)}
                        placeholder="Mínimo 4 caracteres"
                        minLength={4}
                        required
                        className="w-full pl-10 pr-10 py-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-sm text-[#141E19] focus:outline-none focus:bg-white focus:border-[#0C5528]"
                      />
                      <button
                        type="button"
                        aria-label={showSetupPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        onClick={() => setShowSetupPassword(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#5A6760] hover:text-[#141E19] cursor-pointer"
                      >
                        {showSetupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {errorMsg && (
                    <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 bg-[#0C5528] hover:bg-[#08381B] disabled:opacity-60 text-white font-semibold text-sm rounded-lg transition-ui flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>{isSubmitting ? 'Guardando...' : 'Guardar y entrar como Dirección'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {isGoogleAuthEnabled && (
                  <>
                    <div className="relative flex items-center py-1">
                      <div className="flex-grow border-t border-[#E2E6E2]" />
                      <span className="shrink mx-3 text-xs text-[#5A6760]">o</span>
                      <div className="flex-grow border-t border-[#E2E6E2]" />
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={isSubmitting}
                      className="w-full py-2.5 px-4 bg-white hover:bg-[#F6F7F5] border border-[#E2E6E2] text-[#141E19] font-semibold text-sm rounded-lg transition-ui flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Continuar con Google</span>
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <div className="space-y-1.5">
                  <h2 className="text-2xl font-bold text-[#141E19] tracking-tight">
                    Iniciar sesión
                  </h2>
                  <p className="text-sm text-[#5A6760]">
                    Selecciona tu rol e ingresa tus credenciales de acceso.
                  </p>
                </div>

                <div className="space-y-2">
                  <div
                    role="tablist"
                    aria-label="Tipo de personal"
                    className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-[#F1F3F0] rounded-xl border border-[#E2E6E2]"
                  >
                    {ROLE_TABS.map(tab => {
                      const Icon = tab.icon;
                      const active = selectedRole === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => handleRoleChange(tab.id)}
                          className={`px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-ui whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-white text-[#0C5528] border border-[#E2E6E2]'
                              : 'text-[#5A6760] hover:text-[#141E19]'
                          }`}
                        >
                          <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#DF5C12]' : 'text-[#5A6760]'}`} />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-[#5A6760] px-0.5">
                    {activeTab.description}
                  </p>
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="login-identifier" className="block text-xs font-semibold text-[#141E19] mb-1.5">
                      Usuario o correo electrónico
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#5A6760] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-identifier"
                        type="text"
                        autoComplete="username"
                        value={identifier}
                        onChange={e => {
                          setIdentifier(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        placeholder={activeTab.placeholder}
                        required
                        className="w-full pl-10 pr-3.5 py-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-sm text-[#141E19] placeholder:text-[#88948D] focus:outline-none focus:bg-white focus:border-[#0C5528] focus:ring-2 focus:ring-[#0C5528]/15 transition-ui"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="login-password" className="block text-xs font-semibold text-[#141E19] mb-1.5">
                      Contraseña
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#5A6760] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={e => {
                          setPassword(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        placeholder="Ingresa tu contraseña"
                        required
                        className="w-full pl-10 pr-10 py-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-sm text-[#141E19] placeholder:text-[#88948D] focus:outline-none focus:bg-white focus:border-[#0C5528] focus:ring-2 focus:ring-[#0C5528]/15 transition-ui"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(v => !v)}
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#5A6760] hover:text-[#141E19] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start justify-between gap-2 animate-toast-in"
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <span>{errorMsg}</span>
                      </div>
                      {suggestedRole && (
                        <button
                          type="button"
                          onClick={() => handleRoleChange(suggestedRole)}
                          className="text-xs font-semibold text-red-900 underline hover:no-underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Cambiar pestaña
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 bg-[#0C5528] hover:bg-[#08381B] disabled:opacity-60 text-white font-semibold text-sm rounded-lg transition-ui flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>{isSubmitting ? 'Verificando...' : `Ingresar como ${activeTab.label}`}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {isGoogleAuthEnabled && (
                  <>
                    <div className="relative flex items-center py-1">
                      <div className="flex-grow border-t border-[#E2E6E2]" />
                      <span className="shrink mx-3 text-xs text-[#5A6760]">o</span>
                      <div className="flex-grow border-t border-[#E2E6E2]" />
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={isSubmitting}
                      className="w-full py-2.5 px-4 bg-white hover:bg-[#F6F7F5] border border-[#E2E6E2] text-[#141E19] font-semibold text-sm rounded-lg transition-ui flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Continuar con Google</span>
                    </button>
                  </>
                )}

                <p className="text-xs text-[#5A6760] text-center pt-1">
                  Si olvidaste tu usuario o contraseña, solicítalos en Dirección o Administración.
                </p>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
