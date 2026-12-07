/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ChefHat,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  Users,
  CreditCard,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { supabase } from '../utils/supabaseClient.js';

const translateAuthError = (msg = '') => {
  const lower = msg.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos. Verifica tus credenciales o crea el usuario en Supabase Authentication.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Tu cuenta aún requiere confirmación por correo electrónico. Activa "Auto Confirm User" al crear el usuario en Supabase Auth.';
  }
  if (lower.includes('unable to validate email')) {
    return 'Ingresa un correo electrónico válido.';
  }
  return msg || 'No se pudo iniciar sesión. Intenta nuevamente.';
};

export default function LoginScreen({ onAuthSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMsg('Ingresa tu correo electrónico y contraseña.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password
      });

      if (error) {
        setErrorMsg(translateAuthError(error.message));
        return;
      }

      if (data?.session && onAuthSuccess) {
        onAuthSuccess(data.session);
      }
    } catch (err) {
      setErrorMsg(translateAuthError(err?.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-4 sm:p-6 lg:p-10 text-neutral-900">
      <div className="w-full max-w-5xl bg-white border border-neutral-200 rounded-2xl shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Columna izquierda: Contexto Operativo y Niveles de Acceso */}
        <div className="lg:col-span-5 bg-neutral-900 text-white p-8 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-corporate-600 text-white flex items-center justify-center shrink-0">
                <ChefHat className="w-5 h-5" />
              </div>
              <div>
                <div className="text-lg font-extrabold tracking-tight leading-none">
                  Club Infantil
                </div>
                <div className="text-xs text-neutral-400 mt-1">
                  Panel Operativo Restaurante
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-white">
                Acceso exclusivo para personal autorizado
              </h1>
              <p className="text-sm text-neutral-300 leading-relaxed">
                Inicia sesión con las credenciales asignadas por la administración en Supabase para operar el sistema según tu rol.
              </p>
            </div>
          </div>

          <div className="space-y-4 pt-6 border-t border-neutral-800 text-xs">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-white">Rol Admin · Control Total</div>
                <p className="text-neutral-400 mt-0.5 leading-relaxed">
                  Gestión completa de miembros, cobros en caja, tasas de cambio, planes y asignación de roles.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Users className="w-4 h-4 text-corporate-300 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-white">Rol User · Solo Lectura</div>
                <p className="text-neutral-400 mt-0.5 leading-relaxed">
                  Acceso exclusivo a Validar con Código y consulta de Miembros sin edición ni acceso a pagos.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CreditCard className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-neutral-200">Respaldo Supabase Auth & RLS</div>
                <p className="text-neutral-400 mt-0.5 leading-relaxed">
                  Aplicación privada sin registro público; las cuentas se gestionan únicamente desde administración.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Columna derecha: Formulario de Inicio de Sesión */}
        <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 tracking-tight">
                Iniciar sesión
              </h2>
              <p className="text-sm text-neutral-500">
                Ingresa tu correo electrónico y contraseña autorizada para acceder al panel.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-900 text-xs flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed font-medium">{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-semibold text-neutral-700 mb-1.5"
                >
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="usuario@restaurante.com"
                    autoComplete="email"
                    className="w-full pl-10 pr-4 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-corporate-500 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-neutral-700 mb-1.5"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full pl-10 pr-11 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-corporate-500 focus:bg-white transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-neutral-700 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 bg-corporate-600 hover:bg-corporate-700 active:bg-corporate-800 disabled:opacity-60 text-white font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <span>{isSubmitting ? 'Verificando acceso...' : 'Entrar al Panel'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <p className="text-xs text-neutral-500 pt-2 border-t border-neutral-100">
              Sistema de uso interno. Solicita tus credenciales al administrador del restaurante.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
