import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Usuario, RolUsuario } from '../types';
import { getRoleDisplayLabel } from '../utils/formatters';
import {
  Users,
  Edit,
  Trash2,
  Search,
  Key,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';

function generateReadablePassword(seed?: string): string {
  const cleanSeed = (seed || 'constancia')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 6);
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `${cleanSeed || 'clave'}${digits}`;
}

export const UsuariosView: React.FC = () => {
  const {
    users,
    currentUser,
    sessionPasswords,
    crearUsuario,
    editarUsuario,
    eliminarUsuario,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('todos');

  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [correo, setCorreo] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [telefono, setTelefono] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [rol, setRol] = useState<RolUsuario>('personal');
  const [departamento, setDepartamento] = useState('');
  const [horaEntrada, setHoraEntrada] = useState('07:30');
  const [horaSalida, setHoraSalida] = useState('15:30');

  const [visibleRowPasswords, setVisibleRowPasswords] = useState<Record<number, boolean>>({});
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const [recentCredential, setRecentCredential] = useState<{
    nombreCompleto: string;
    correo: string;
    password: string;
  } | null>(null);
  const [showRecentPass, setShowRecentPass] = useState(true);

  const [editingUser, setEditingUser] = useState<Usuario | null>(null);
  const [editForm, setEditForm] = useState({
    nombre: '',
    apellido: '',
    telefono: '',
    rol: 'personal' as RolUsuario,
    departamento: '',
    hora_entrada: '07:30',
    hora_salida: '15:30',
    password: '',
  });
  const [showEditPassword, setShowEditPassword] = useState(false);

  const [passwordModalUser, setPasswordModalUser] = useState<Usuario | null>(null);
  const [modalPassword, setModalPassword] = useState('');
  const [showModalPassword, setShowModalPassword] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const filteredStaff = users.filter(u => {
    if (roleFilter !== 'todos' && u.rol !== roleFilter) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const full = `${u.nombre} ${u.apellido}`.toLowerCase();
      const mail = u.correo.toLowerCase();
      const dept = (u.departamento || '').toLowerCase();
      return full.includes(term) || mail.includes(term) || dept.includes(term);
    }
    return true;
  });

  const handleCopy = (text: string, id: number) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(prev => (prev === id ? null : prev)), 1800);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !apellido.trim() || !correo.trim()) return;

    const cleanNombre = nombre.trim();
    const cleanApellido = apellido.trim();
    const cleanCorreo = correo.trim();

    const res = await crearUsuario({
      nombre: cleanNombre,
      apellido: cleanApellido,
      correo: cleanCorreo,
      password: newPassword.trim() || undefined,
      telefono: telefono.trim() || undefined,
      fecha_nacimiento: fechaNacimiento || undefined,
      rol,
      departamento: departamento.trim() || undefined,
      hora_entrada: horaEntrada,
      hora_salida: horaSalida,
      limite_permisos: 3,
    });

    if (res.ok) {
      if (res.password) {
        setRecentCredential({
          nombreCompleto: `${cleanNombre} ${cleanApellido}`,
          correo: cleanCorreo,
          password: res.password,
        });
        setShowRecentPass(true);
      }
      setNombre('');
      setApellido('');
      setCorreo('');
      setNewPassword('');
      setTelefono('');
      setFechaNacimiento('');
      setDepartamento('');
    }
  };

  const openEditModal = (u: Usuario) => {
    setEditingUser(u);
    setShowEditPassword(false);
    setEditForm({
      nombre: u.nombre,
      apellido: u.apellido,
      telefono: u.telefono || '',
      rol: u.rol,
      departamento: u.departamento || '',
      hora_entrada: u.hora_entrada || '07:30',
      hora_salida: u.hora_salida || '15:30',
      password: sessionPasswords[u.id] || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    const updatedPass = editForm.password.trim();
    const res = await editarUsuario(editingUser.id, {
      nombre: editForm.nombre,
      apellido: editForm.apellido,
      telefono: editForm.telefono || undefined,
      rol: editForm.rol,
      departamento: editForm.departamento || undefined,
      hora_entrada: editForm.hora_entrada,
      hora_salida: editForm.hora_salida,
      ...(updatedPass ? { password: updatedPass } : {}),
    });
    if (res.ok && updatedPass) {
      setRecentCredential({
        nombreCompleto: `${editForm.nombre} ${editForm.apellido}`,
        correo: editingUser.correo,
        password: updatedPass,
      });
      setShowRecentPass(true);
    }
    setEditingUser(null);
  };

  const openPasswordModal = (u: Usuario) => {
    setPasswordModalUser(u);
    setModalPassword(sessionPasswords[u.id] || '');
    setShowModalPassword(true);
  };

  const handleSavePasswordModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalUser || modalPassword.trim().length < 4) return;
    const cleanPass = modalPassword.trim();
    const res = await editarUsuario(passwordModalUser.id, { password: cleanPass });
    if (res.ok) {
      setRecentCredential({
        nombreCompleto: `${passwordModalUser.nombre} ${passwordModalUser.apellido}`,
        correo: passwordModalUser.correo,
        password: cleanPass,
      });
      setShowRecentPass(true);
      setVisibleRowPasswords(prev => ({ ...prev, [passwordModalUser.id]: true }));
      setPasswordModalUser(null);
    }
  };

  const getRoleToneClass = (r: RolUsuario) => {
    switch (r) {
      case 'directivo':
        return 'text-purple-800';
      case 'personal':
        return 'text-[#0C5528]';
      case 'administrativo':
        return 'text-sky-800';
      case 'obrero':
        return 'text-amber-800';
    }
  };

  const roleTabs = [
    { id: 'todos', label: 'Todos' },
    { id: 'personal', label: 'Profesores' },
    { id: 'administrativo', label: 'Administrativos' },
    { id: 'obrero', label: 'Obreros' },
    { id: 'directivo', label: 'Dirección' },
  ];

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E2E6E2]">
        <h1 className="text-2xl font-bold text-[#141E19] tracking-tight">
          Personal y Departamentos
        </h1>
        <p className="text-sm text-[#5A6760] mt-1">
          Registro de fichas de personal, asignación de roles y gestión de contraseñas institucionales
        </p>
      </div>

      {recentCredential && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#0C5528] text-amber-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-1">
              <div className="font-bold text-emerald-950">
                Credencial lista para {recentCredential.nombreCompleto}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-emerald-900">
                <span>
                  Correo: <strong className="font-mono-tabular">{recentCredential.correo}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  Contraseña:{' '}
                  <strong className="font-mono-tabular bg-white px-2 py-0.5 rounded border border-emerald-200">
                    {showRecentPass ? recentCredential.password : '••••••••'}
                  </strong>
                  <button
                    type="button"
                    aria-label={showRecentPass ? 'Ocultar contraseña reciente' : 'Ver contraseña reciente'}
                    onClick={() => setShowRecentPass(v => !v)}
                    className="p-1 rounded hover:bg-emerald-100 text-emerald-800 cursor-pointer"
                  >
                    {showRecentPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(recentCredential.password, -1)}
                    className="px-1.5 py-0.5 rounded hover:bg-emerald-100 text-emerald-800 cursor-pointer inline-flex items-center gap-1 font-semibold"
                  >
                    {copiedId === -1 ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === -1 ? 'Copiada' : 'Copiar'}</span>
                  </button>
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Cerrar aviso de credencial"
            onClick={() => setRecentCredential(null)}
            className="self-end sm:self-center p-1.5 text-emerald-800 hover:bg-emerald-100 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form: Nuevo Funcionario (4 cols on xl) */}
        <section className="xl:col-span-4 surface-panel p-6 space-y-4">
          <div className="pb-3 border-b border-[#E2E6E2]">
            <h2 className="text-sm font-bold text-[#141E19]">Incorporar nuevo funcionario</h2>
            <p className="text-xs text-[#5A6760] mt-0.5">
              Crea la ficha institucional y define o genera su contraseña de acceso
            </p>
          </div>

          <form onSubmit={handleCreate} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="new-nombre" className="block font-semibold text-[#141E19] mb-1">
                  Nombres
                </label>
                <input
                  id="new-nombre"
                  type="text"
                  value={nombre}
                  onChange={e => setNombre(e.target.value)}
                  placeholder="Ej. Juan Carlos"
                  required
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>
              <div>
                <label htmlFor="new-apellido" className="block font-semibold text-[#141E19] mb-1">
                  Apellidos
                </label>
                <input
                  id="new-apellido"
                  type="text"
                  value={apellido}
                  onChange={e => setApellido(e.target.value)}
                  placeholder="Ej. Pérez Márquez"
                  required
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="new-correo" className="block font-semibold text-[#141E19] mb-1">
                Correo electrónico
              </label>
              <input
                id="new-correo"
                type="email"
                value={correo}
                onChange={e => setCorreo(e.target.value)}
                placeholder="usuario@institucion.edu"
                required
                className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="new-password" className="font-semibold text-[#141E19]">
                  Contraseña de acceso
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setNewPassword(generateReadablePassword(nombre));
                    setShowNewPassword(true);
                  }}
                  className="text-[11px] font-semibold text-[#0C5528] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Generar clave</span>
                </button>
              </div>
              <div className="relative">
                <input
                  id="new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Opcional (mín. 4 caracteres)"
                  minLength={4}
                  className="w-full p-2.5 pr-9 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528] font-mono-tabular"
                />
                <button
                  type="button"
                  aria-label={showNewPassword ? 'Ocultar contraseña nueva' : 'Mostrar contraseña nueva'}
                  onClick={() => setShowNewPassword(v => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5A6760] hover:text-[#141E19] cursor-pointer"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <span className="text-[11px] text-[#5A6760] mt-1 block">
                Si queda vacía, el sistema asignará una automática y podrás copiarla al guardar.
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="new-telefono" className="block font-semibold text-[#141E19] mb-1">
                  Teléfono
                </label>
                <input
                  id="new-telefono"
                  type="text"
                  value={telefono}
                  onChange={e => setTelefono(e.target.value)}
                  placeholder="0414-1234567"
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>
              <div>
                <label htmlFor="new-nacimiento" className="block font-semibold text-[#141E19] mb-1">
                  Fecha de nacimiento
                </label>
                <input
                  id="new-nacimiento"
                  type="date"
                  value={fechaNacimiento}
                  onChange={e => setFechaNacimiento(e.target.value)}
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="new-rol" className="block font-semibold text-[#141E19] mb-1">
                Rol estructural / cargo
              </label>
              <select
                id="new-rol"
                value={rol}
                onChange={e => setRol(e.target.value as RolUsuario)}
                className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528] font-medium text-[#141E19]"
              >
                <option value="personal">Profesor / personal docente</option>
                <option value="administrativo">Personal administrativo</option>
                <option value="obrero">Personal obrero / operativo</option>
                <option value="directivo">Dirección / directivo</option>
              </select>
            </div>

            <div>
              <label htmlFor="new-dept" className="block font-semibold text-[#141E19] mb-1">
                Departamento
              </label>
              <input
                id="new-dept"
                type="text"
                value={departamento}
                onChange={e => setDepartamento(e.target.value)}
                placeholder="Ej. Ciencias, Secretaría, Mantenimiento"
                className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="new-entrada" className="block font-semibold text-[#141E19] mb-1">
                  Hora entrada
                </label>
                <input
                  id="new-entrada"
                  type="time"
                  value={horaEntrada}
                  onChange={e => setHoraEntrada(e.target.value)}
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>
              <div>
                <label htmlFor="new-salida" className="block font-semibold text-[#141E19] mb-1">
                  Hora salida
                </label>
                <input
                  id="new-salida"
                  type="time"
                  value={horaSalida}
                  onChange={e => setHoraSalida(e.target.value)}
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-[#0C5528] hover:bg-[#08381B] text-white font-semibold rounded-lg transition-ui cursor-pointer flex items-center justify-center gap-1.5 mt-2"
            >
              <Key className="w-4 h-4 text-amber-300" />
              <span>Registrar y guardar credenciales</span>
            </button>
          </form>
        </section>

        {/* Table: Nómina Activa (8 cols on xl) */}
        <section className="xl:col-span-8 surface-panel overflow-hidden">
          <div className="p-5 border-b border-[#E2E6E2] space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-[#141E19]">Nómina activa de personal</h2>
              <span className="text-xs text-[#5A6760] font-mono-tabular whitespace-nowrap">
                {filteredStaff.length} funcionario(s)
              </span>
            </div>

            {/* Segmented Filter Controls */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F3F0] rounded-lg border border-[#E2E6E2] w-fit max-w-full">
              {roleTabs.map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoleFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-ui cursor-pointer whitespace-nowrap ${
                    roleFilter === tab.id
                      ? 'bg-white text-[#141E19] border border-[#E2E6E2]'
                      : 'text-[#5A6760] hover:text-[#141E19]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#5A6760] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="staff-search" className="sr-only">
                Buscar personal
              </label>
              <input
                id="staff-search"
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre, correo o departamento..."
                className="w-full pl-9 pr-3 py-2 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg text-xs text-[#141E19] placeholder:text-[#88948D] focus:outline-none focus:bg-white focus:border-[#0C5528]"
              />
            </div>
          </div>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#F6F7F5] text-[#5A6760] font-semibold border-b border-[#E2E6E2] text-[11px]">
                  <th className="py-2.5 px-3.5">Funcionario</th>
                  <th className="py-2.5 px-3.5">Cargo y jornada</th>
                  <th className="py-2.5 px-3.5">Acceso</th>
                  <th className="py-2.5 px-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6E2]">
                {filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-xs text-[#5A6760]">
                      <Users className="w-7 h-7 text-[#C8D0C8] mx-auto mb-2" />
                      <span className="font-semibold text-[#141E19] block">
                        No se encontraron funcionarios con ese criterio.
                      </span>
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map(p => {
                    const isVisible = Boolean(visibleRowPasswords[p.id]);
                    return (
                      <tr key={p.id} className="hover:bg-[#F6F7F5]/60 transition-ui">
                        <td className="py-3 px-3.5">
                          <div className="font-semibold text-[#141E19]">
                            {p.apellido}, {p.nombre}
                            {p.id === currentUser?.id && (
                              <span className="ml-1.5 text-[11px] font-medium text-[#0C5528]">
                                · Sesión actual
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#5A6760] font-mono-tabular">
                            {p.correo}
                          </div>
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="flex items-center gap-2">
                            <span className={`font-semibold ${getRoleToneClass(p.rol)}`}>
                              {getRoleDisplayLabel(p.rol)}
                            </span>
                            <span className="text-[#C8D0C8]" aria-hidden="true">·</span>
                            <span className="font-mono-tabular text-[11px] text-[#5A6760]">
                              {p.hora_entrada || '07:30'}–{p.hora_salida || '15:30'}
                            </span>
                          </div>
                          {p.departamento && (
                            <div className="text-[11px] text-[#5A6760] mt-0.5">
                              {p.departamento}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          {sessionPasswords[p.id] ? (
                            <div className="inline-flex items-center gap-1 bg-[#F6F7F5] px-2 py-1 rounded-md border border-[#E2E6E2]">
                              <span className="font-mono-tabular text-[11px] font-semibold text-[#141E19]">
                                {isVisible ? sessionPasswords[p.id] : '••••••••'}
                              </span>
                              <button
                                type="button"
                                aria-label={isVisible ? `Ocultar clave de ${p.nombre}` : `Ver clave de ${p.nombre}`}
                                onClick={() =>
                                  setVisibleRowPasswords(prev => ({
                                    ...prev,
                                    [p.id]: !prev[p.id],
                                  }))
                                }
                                className="p-0.5 text-[#5A6760] hover:text-[#141E19] cursor-pointer"
                              >
                                {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                aria-label={`Copiar clave de ${p.nombre}`}
                                onClick={() => handleCopy(sessionPasswords[p.id], p.id)}
                                className="p-0.5 text-[#5A6760] hover:text-[#0C5528] cursor-pointer"
                              >
                                {copiedId === p.id ? (
                                  <Check className="w-3.5 h-3.5 text-[#0C5528]" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          ) : p.has_password ? (
                            <button
                              type="button"
                              onClick={() => openPasswordModal(p)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#0C5528] hover:underline cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              <span>Cifrada · Cambiar</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openPasswordModal(p)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              <span>Asignar clave</span>
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              aria-label={`Cambiar contraseña de ${p.nombre} ${p.apellido}`}
                              onClick={() => openPasswordModal(p)}
                              className="p-1.5 text-amber-700 hover:bg-amber-50 rounded-lg transition-ui cursor-pointer"
                            >
                              <KeyRound className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Editar ficha de ${p.nombre} ${p.apellido}`}
                              onClick={() => openEditModal(p)}
                              className="p-1.5 text-[#0C5528] hover:bg-emerald-50 rounded-lg transition-ui cursor-pointer"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            {p.id !== currentUser?.id &&
                              (confirmDeleteId === p.id ? (
                                <div className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2 py-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      eliminarUsuario(p.id);
                                      setConfirmDeleteId(null);
                                    }}
                                    className="text-[11px] font-bold text-red-700 hover:underline cursor-pointer"
                                  >
                                    Confirmar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="text-[11px] font-medium text-[#5A6760] hover:text-[#141E19] cursor-pointer"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  aria-label={`Eliminar a ${p.nombre} ${p.apellido}`}
                                  onClick={() => setConfirmDeleteId(p.id)}
                                  className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg transition-ui cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Modal: Cambiar / Asignar Contraseña */}
      {passwordModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4 animate-backdrop-fade">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-[#E2E6E2] animate-modal-pop">
            <div className="bg-[#0A361C] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-300" />
                <span>Gestionar contraseña</span>
              </h3>
              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={() => setPasswordModalUser(null)}
                className="p-1 text-white/80 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePasswordModal} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg">
                <div className="font-semibold text-[#141E19]">
                  {passwordModalUser.nombre} {passwordModalUser.apellido}
                </div>
                <div className="text-[11px] text-[#5A6760] font-mono-tabular">
                  {passwordModalUser.correo}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="modal-pass" className="font-semibold text-[#141E19]">
                    Contraseña
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setModalPassword(generateReadablePassword(passwordModalUser.nombre));
                      setShowModalPassword(true);
                    }}
                    className="text-[11px] font-semibold text-[#0C5528] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Generar aleatoria</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="modal-pass"
                    type={showModalPassword ? 'text' : 'password'}
                    value={modalPassword}
                    onChange={e => setModalPassword(e.target.value)}
                    placeholder="Mínimo 4 caracteres"
                    minLength={4}
                    required
                    className="w-full p-2.5 pr-10 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular text-sm focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  />
                  <button
                    type="button"
                    aria-label={showModalPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    onClick={() => setShowModalPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A6760] hover:text-[#141E19] cursor-pointer"
                  >
                    {showModalPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E6E2] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalUser(null)}
                  className="px-4 py-2 border border-[#E2E6E2] text-[#5A6760] rounded-lg font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0C5528] hover:bg-[#08381B] text-white rounded-lg font-semibold cursor-pointer"
                >
                  Guardar contraseña
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Editar Funcionario */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4 animate-backdrop-fade">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-[#E2E6E2] animate-modal-pop">
            <div className="bg-[#0A361C] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <Edit className="w-4 h-4 text-amber-300" />
                <span>Editar funcionario</span>
              </h3>
              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={() => setEditingUser(null)}
                className="p-1 text-white/80 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-nombre" className="block font-semibold text-[#141E19] mb-1">
                    Nombre
                  </label>
                  <input
                    id="edit-nombre"
                    type="text"
                    value={editForm.nombre}
                    onChange={e => setEditForm(prev => ({ ...prev, nombre: e.target.value }))}
                    required
                    className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  />
                </div>
                <div>
                  <label htmlFor="edit-apellido" className="block font-semibold text-[#141E19] mb-1">
                    Apellido
                  </label>
                  <input
                    id="edit-apellido"
                    type="text"
                    value={editForm.apellido}
                    onChange={e => setEditForm(prev => ({ ...prev, apellido: e.target.value }))}
                    required
                    className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="edit-tel" className="block font-semibold text-[#141E19] mb-1">
                  Teléfono
                </label>
                <input
                  id="edit-tel"
                  type="text"
                  value={editForm.telefono}
                  onChange={e => setEditForm(prev => ({ ...prev, telefono: e.target.value }))}
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>

              <div>
                <label htmlFor="edit-rol" className="block font-semibold text-[#141E19] mb-1">
                  Rol estructural
                </label>
                <select
                  id="edit-rol"
                  value={editForm.rol}
                  onChange={e =>
                    setEditForm(prev => ({ ...prev, rol: e.target.value as RolUsuario }))
                  }
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-medium focus:outline-none focus:bg-white focus:border-[#0C5528]"
                >
                  <option value="personal">Profesor / personal docente</option>
                  <option value="administrativo">Personal administrativo</option>
                  <option value="obrero">Personal obrero / operativo</option>
                  <option value="directivo">Dirección / directivo</option>
                </select>
              </div>

              <div>
                <label htmlFor="edit-dept" className="block font-semibold text-[#141E19] mb-1">
                  Departamento
                </label>
                <input
                  id="edit-dept"
                  type="text"
                  value={editForm.departamento}
                  onChange={e => setEditForm(prev => ({ ...prev, departamento: e.target.value }))}
                  className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg focus:outline-none focus:bg-white focus:border-[#0C5528]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-entrada" className="block font-semibold text-[#141E19] mb-1">
                    Hora entrada
                  </label>
                  <input
                    id="edit-entrada"
                    type="time"
                    value={editForm.hora_entrada}
                    onChange={e =>
                      setEditForm(prev => ({ ...prev, hora_entrada: e.target.value }))
                    }
                    className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  />
                </div>
                <div>
                  <label htmlFor="edit-salida" className="block font-semibold text-[#141E19] mb-1">
                    Hora salida
                  </label>
                  <input
                    id="edit-salida"
                    type="time"
                    value={editForm.hora_salida}
                    onChange={e => setEditForm(prev => ({ ...prev, hora_salida: e.target.value }))}
                    className="w-full p-2.5 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="edit-pass" className="font-semibold text-[#141E19]">
                    Contraseña
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setEditForm(prev => ({
                        ...prev,
                        password: generateReadablePassword(editForm.nombre),
                      }));
                      setShowEditPassword(true);
                    }}
                    className="text-[11px] font-semibold text-[#0C5528] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Generar</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="edit-pass"
                    type={showEditPassword ? 'text' : 'password'}
                    value={editForm.password}
                    onChange={e => setEditForm(prev => ({ ...prev, password: e.target.value }))}
                    placeholder="Asignar o cambiar contraseña"
                    minLength={4}
                    className="w-full p-2.5 pr-9 bg-[#F6F7F5] border border-[#E2E6E2] rounded-lg font-mono-tabular focus:outline-none focus:bg-white focus:border-[#0C5528]"
                  />
                  <button
                    type="button"
                    aria-label={showEditPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    onClick={() => setShowEditPassword(v => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5A6760] hover:text-[#141E19] cursor-pointer"
                  >
                    {showEditPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E2E6E2] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 border border-[#E2E6E2] text-[#5A6760] rounded-lg font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0C5528] hover:bg-[#08381B] text-white rounded-lg font-semibold cursor-pointer"
                >
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
