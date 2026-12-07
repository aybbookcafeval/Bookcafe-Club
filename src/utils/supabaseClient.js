/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createClient } from '@supabase/supabase-js';

export const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://gockqlhwszxlocrprmlv.supabase.co';
export const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_IcPdUiji1qGZnLXECECC-Q_j9Vx6qoS';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Faltan las credenciales de Supabase en las variables de entorno.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Cliente efímero sin persistencia de sesión para que un Admin pueda registrar
 * nuevos usuarios sin cerrar o sobrescribir su propia sesión activa.
 */
export const createEphemeralSupabaseClient = () =>
  createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });
