/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ShieldCheck,
  UserPlus,
  Users,
  Trash2,
  RefreshCw,
  Copy,
  Check,
  Database,
  AlertTriangle,
  Lock,
  Code2,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { SUPABASE_AUTH_RLS_SQL } from '../utils/authSqlScript.js';

export default function UserRolesManager({
  usersList = [],
  currentUserProfile,
  perfilesTableMissing = false,
  onCreateOrAuthorizeUser,
  onUpdateUserRole,
  onToggleUserActive,
  onDeleteUserProfile,
  onRefreshUsers
}) {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState('user');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showSql, setShowSql] = useState(perfilesTableMissing);
  const [copiedSql, setCopiedSql] = useState(false);
  const [formFeedback, setFormFeedback] = useState(null);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_AUTH_RLS_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      setShowSql(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormFeedback(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setFormFeedback({ type: 'error', text: 'Ingresa un correo electrónico válido.' });
      return;
    }

    if (password && password.length < 6) {
      setFormFeedback({
        type: 'error',
        text: 'Si asignas contraseña inicial, debe tener al menos 6 caracteres.'
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onCreateOrAuthorizeUser({
        email: cleanEmail,
        nombre: nombre.trim() || cleanEmail.split('@')[0],
        password: password.trim(),
        rol
      });

      if (res?.ok) {
        setFormFeedback({ type: 'success', text: res.message });
        setNombre('');
        setEmail('');
        setPassword('');
        setRol('user');
      } else {
        setFormFeedback({
          type: 'error',
          text: res?.message || 'No se pudo registrar el usuario.'
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRefresh = async () => {
    if (!onRefreshUsers) return;
    setIsRefreshing(true);
    await onRefreshUsers();
    setIsRefreshing(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-2xs space-y-5">
      {/* Encabezado de Sección */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-corporate-50 text-corporate-700 border border-corporate-200 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-neutral-900">
              Usuarios y Roles del Sistema (Supabase Auth)
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Admin tiene privilegios totales · User solo lectura en Validar con Código y ver Miembros sin editar.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowSql((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5 text-neutral-700" />
            <span>Script SQL y RLS</span>
            {showSql ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* Aviso si la tabla perfiles_usuarios aún no existe en Supabase */}
      {perfilesTableMissing && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 text-xs text-amber-950 space-y-2.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="font-bold text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Falta ejecutar el Script SQL de Roles y RLS en Supabase</span>
            </div>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-900 hover:bg-amber-950 text-white font-bold rounded-lg text-xs transition-colors cursor-pointer"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSql ? 'Script Copiado' : 'Copiar Script SQL'}</span>
            </button>
          </div>
          <p className="leading-relaxed text-amber-900">
            Para habilitar la tabla <code className="font-mono bg-amber-100 px-1 rounded">public.perfiles_usuarios</code>, el trigger automático de nuevos usuarios y el bloqueo RLS contra escrituras del rol <strong>User</strong>, copia el script SQL y ejecútalo una sola vez en el <strong>SQL Editor</strong> de tu proyecto Supabase.
          </p>
        </div>
      )}

      {/* Visor colapsable del Script SQL de RLS */}
      {showSql && (
        <div className="rounded-xl border border-neutral-200 bg-neutral-900 text-neutral-100 overflow-hidden">
          <div className="px-4 py-2.5 bg-neutral-800 border-b border-neutral-700 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-200">
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span>SQL Editor de Supabase: Tabla perfiles_usuarios, Trigger y Políticas RLS</span>
            </div>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSql ? 'Copiado' : 'Copiar SQL'}</span>
            </button>
          </div>
          <pre className="p-4 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-72 overflow-y-auto leading-relaxed select-all">
            {SUPABASE_AUTH_RLS_SQL}
          </pre>
        </div>
      )}

      {/* Formulario para Crear / Pre-autorizar Usuario */}
      <form
        onSubmit={handleSubmit}
        className="p-4 rounded-xl border border-neutral-200 bg-neutral-50 space-y-3"
      >
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
            <UserPlus className="w-4 h-4 text-corporate-600" />
            <span>Agregar o Pre-autorizar Usuario</span>
          </div>
          <span className="text-[11px] text-neutral-500">
            Si ingresas contraseña se crea la cuenta al instante; si la dejas vacía queda pre-autorizado por correo.
          </span>
        </div>

        {formFeedback && (
          <div
            className={`p-3 rounded-lg border text-xs font-medium ${
              formFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {formFeedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Nombre
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Mesero Turno A"
              className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-2 focus:ring-corporate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Correo electrónico *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="personal@restaurante.com"
              className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-2 focus:ring-corporate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Contraseña inicial (opcional)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              placeholder="Mín. 6 caracteres"
              className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-2 focus:ring-corporate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Rol asignado *
            </label>
            <select
              value={rol}
              onChange={(e) => setRol(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-xs font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-corporate-500 cursor-pointer"
            >
              <option value="user">User · Solo lectura</option>
              <option value="admin">Admin · Todos los privilegios</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || perfilesTableMissing}
            className="w-full py-2 px-4 bg-corporate-600 hover:bg-corporate-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{isSubmitting ? 'Guardando...' : 'Asignar Acceso'}</span>
          </button>
        </div>
      </form>

      {/* Tabla de Usuarios y Roles */}
      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 font-bold">
            <tr>
              <th className="py-3 px-4">Usuario / Correo</th>
              <th className="py-3 px-4">Vinculación Auth</th>
              <th className="py-3 px-4">Rol</th>
              <th className="py-3 px-4">Estado</th>
              <th className="py-3 px-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {usersList.length > 0 ? (
              usersList.map((u) => {
                const isSelf =
                  (currentUserProfile?.id && u.id === currentUserProfile.id) ||
                  (currentUserProfile?.email &&
                    u.email?.toLowerCase() === currentUserProfile.email.toLowerCase());

                return (
                  <tr key={u.id || u.email} className="hover:bg-neutral-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-neutral-900">
                        {u.nombre || u.email?.split('@')[0]}
                        {isSelf && (
                          <span className="text-corporate-700 font-semibold ml-1.5">
                            · Tú
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-neutral-500 mt-0.5">
                        {u.email}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-xs text-neutral-600 whitespace-nowrap">
                      {u.auth_user_id ? (
                        <span className="text-emerald-700 font-semibold">Cuenta activa en Auth</span>
                      ) : (
                        <span className="text-amber-700 font-medium">Pre-autorizado (esperando registro)</span>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        value={u.rol}
                        disabled={isSelf}
                        onChange={(e) => onUpdateUserRole && onUpdateUserRole(u.id, e.target.value)}
                        title={
                          isSelf
                            ? 'No puedes cambiar tu propio rol activo'
                            : 'Cambiar rol del usuario'
                        }
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-corporate-500 ${
                          isSelf
                            ? 'bg-neutral-100 border-neutral-200 text-neutral-500 cursor-not-allowed'
                            : u.rol === 'admin'
                            ? 'bg-corporate-50 border-corporate-200 text-corporate-900 cursor-pointer'
                            : 'bg-white border-neutral-300 text-neutral-800 cursor-pointer'
                        }`}
                      >
                        <option value="admin">Admin (Total)</option>
                        <option value="user">User (Solo Lectura)</option>
                      </select>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => onToggleUserActive && onToggleUserActive(u.id, !u.activo)}
                        title={isSelf ? 'No puedes desactivar tu propia sesión' : 'Activar o suspender acceso'}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                          isSelf
                            ? 'bg-neutral-100 border-neutral-200 text-neutral-500 cursor-not-allowed'
                            : u.activo
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100 cursor-pointer'
                            : 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100 cursor-pointer'
                        }`}
                      >
                        {u.activo ? 'Activo' : 'Suspendido'}
                      </button>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {isSelf ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-neutral-400">
                          <Lock className="w-3 h-3" />
                          <span>Sesión actual</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onDeleteUserProfile && onDeleteUserProfile(u.id, u.email)}
                          className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Eliminar permiso de usuario"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5} className="py-8 text-center text-neutral-500 text-xs">
                  {perfilesTableMissing
                    ? 'Ejecuta el Script SQL de arriba para activar la tabla de usuarios y roles.'
                    : 'No hay usuarios registrados todavía en public.perfiles_usuarios.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="text-[11px] text-neutral-500 flex items-center gap-2 pt-1">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>
          Los usuarios con rol <strong>User</strong> únicamente visualizan <strong>Validar con Código</strong> y <strong>Miembros (solo lectura)</strong>; tanto la interfaz como PostgreSQL RLS bloquean pagos y modificaciones.
        </span>
      </div>
    </div>
  );
}
