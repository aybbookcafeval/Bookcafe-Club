/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const OWNER_BOOTSTRAP_EMAIL = 'aybbookcafeval@gmail.com';

export const SUPABASE_AUTH_RLS_SQL = `-- ============================================================================
-- CLUB INFANTIL: AUTENTICACIÓN, ROLES (admin / user) Y POLÍTICAS RLS
-- Ejecuta este script una sola vez en el SQL Editor de tu proyecto Supabase.
-- ============================================================================

-- 1. Tabla de perfiles y roles vinculados a Supabase Auth
CREATE TABLE IF NOT EXISTS public.perfiles_usuarios (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    auth_user_id UUID NULL,
    email TEXT NOT NULL,
    nombre TEXT NOT NULL DEFAULT '',
    rol TEXT NOT NULL DEFAULT 'user' CHECK (rol IN ('admin', 'user')),
    activo BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT perfiles_usuarios_pkey PRIMARY KEY (id),
    CONSTRAINT perfiles_usuarios_email_key UNIQUE (email),
    CONSTRAINT perfiles_usuarios_auth_uid_key UNIQUE (auth_user_id),
    CONSTRAINT perfiles_usuarios_auth_fk FOREIGN KEY (auth_user_id)
        REFERENCES auth.users (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_perfiles_email ON public.perfiles_usuarios (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_perfiles_auth_uid ON public.perfiles_usuarios (auth_user_id);

-- 2. Funciones auxiliares SECURITY DEFINER (evitan recursión en RLS)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.perfiles_usuarios
    WHERE (
      auth_user_id = auth.uid()
      OR LOWER(email) = LOWER(COALESCE(auth.jwt()->>'email', ''))
    )
      AND rol = 'admin'
      AND activo = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.perfiles_usuarios
    WHERE (
      auth_user_id = auth.uid()
      OR LOWER(email) = LOWER(COALESCE(auth.jwt()->>'email', ''))
    )
      AND activo = true
  );
$$;

-- 3. Trigger para asignar rol automáticamente al registrarse un usuario en Auth
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT;
  v_nombre TEXT;
  v_assigned_role TEXT;
BEGIN
  v_email := LOWER(TRIM(NEW.email));
  v_nombre := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'nombre'), ''), SPLIT_PART(v_email, '@', 1));

  -- Si el administrador ya pre-autorizó el correo en perfiles_usuarios, vincular auth_user_id
  IF EXISTS (SELECT 1 FROM public.perfiles_usuarios WHERE LOWER(email) = v_email) THEN
    UPDATE public.perfiles_usuarios
    SET auth_user_id = NEW.id,
        nombre = CASE WHEN COALESCE(TRIM(nombre), '') = '' THEN v_nombre ELSE nombre END,
        updated_at = timezone('utc'::text, now())
    WHERE LOWER(email) = v_email;
    RETURN NEW;
  END IF;

  -- Primer usuario del sistema o correo propietario recibe rol 'admin'; el resto 'user'
  IF v_email = '${OWNER_BOOTSTRAP_EMAIL}' OR NOT EXISTS (SELECT 1 FROM public.perfiles_usuarios WHERE rol = 'admin') THEN
    v_assigned_role := 'admin';
  ELSE
    v_assigned_role := 'user';
  END IF;

  INSERT INTO public.perfiles_usuarios (auth_user_id, email, nombre, rol, activo)
  VALUES (NEW.id, v_email, v_nombre, v_assigned_role, true);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Vincular usuarios existentes en auth.users que aún no tengan fila en perfiles_usuarios
INSERT INTO public.perfiles_usuarios (auth_user_id, email, nombre, rol, activo)
SELECT
  u.id,
  LOWER(TRIM(u.email)),
  COALESCE(NULLIF(TRIM(u.raw_user_meta_data->>'nombre'), ''), SPLIT_PART(LOWER(TRIM(u.email)), '@', 1)),
  CASE
    WHEN LOWER(TRIM(u.email)) = '${OWNER_BOOTSTRAP_EMAIL}' THEN 'admin'
    ELSE 'user'
  END,
  true
FROM auth.users u
WHERE u.email IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.perfiles_usuarios p
    WHERE p.auth_user_id = u.id OR LOWER(p.email) = LOWER(TRIM(u.email))
  );

-- 4. Habilitar RLS en todas las tablas operativas
ALTER TABLE public.perfiles_usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.socios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pagos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membresias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasas_cambio ENABLE ROW LEVEL SECURITY;

-- 5. Políticas para public.perfiles_usuarios
DROP POLICY IF EXISTS "perfiles_select_own_or_admin" ON public.perfiles_usuarios;
CREATE POLICY "perfiles_select_own_or_admin"
ON public.perfiles_usuarios FOR SELECT TO authenticated
USING (
  auth_user_id = auth.uid()
  OR LOWER(email) = LOWER(COALESCE(auth.jwt()->>'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "perfiles_insert_admin_only" ON public.perfiles_usuarios;
CREATE POLICY "perfiles_insert_admin_only"
ON public.perfiles_usuarios FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "perfiles_update_admin_only" ON public.perfiles_usuarios;
CREATE POLICY "perfiles_update_admin_only"
ON public.perfiles_usuarios FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "perfiles_delete_admin_only" ON public.perfiles_usuarios;
CREATE POLICY "perfiles_delete_admin_only"
ON public.perfiles_usuarios FOR DELETE TO authenticated
USING (public.is_admin());

-- 6. Políticas para public.socios (User: solo lectura | Admin: control total)
DROP POLICY IF EXISTS "socios_select_authenticated" ON public.socios;
CREATE POLICY "socios_select_authenticated"
ON public.socios FOR SELECT TO authenticated
USING (public.is_active_user());

DROP POLICY IF EXISTS "socios_insert_admin" ON public.socios;
CREATE POLICY "socios_insert_admin"
ON public.socios FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "socios_update_admin" ON public.socios;
CREATE POLICY "socios_update_admin"
ON public.socios FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "socios_delete_admin" ON public.socios;
CREATE POLICY "socios_delete_admin"
ON public.socios FOR DELETE TO authenticated
USING (public.is_admin());

-- 7. Políticas para public.pagos (User: sin escritura | Admin: control total)
DROP POLICY IF EXISTS "pagos_select_admin_only" ON public.pagos;
CREATE POLICY "pagos_select_admin_only"
ON public.pagos FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "pagos_insert_admin" ON public.pagos;
CREATE POLICY "pagos_insert_admin"
ON public.pagos FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "pagos_update_admin" ON public.pagos;
CREATE POLICY "pagos_update_admin"
ON public.pagos FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "pagos_delete_admin" ON public.pagos;
CREATE POLICY "pagos_delete_admin"
ON public.pagos FOR DELETE TO authenticated
USING (public.is_admin());

-- 8. Políticas para public.membresias (Lectura autenticados | Escritura Admin)
DROP POLICY IF EXISTS "membresias_select_authenticated" ON public.membresias;
CREATE POLICY "membresias_select_authenticated"
ON public.membresias FOR SELECT TO authenticated
USING (public.is_active_user());

DROP POLICY IF EXISTS "membresias_write_admin" ON public.membresias;
CREATE POLICY "membresias_write_admin"
ON public.membresias FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 9. Políticas para public.tasas_cambio (Lectura autenticados | Escritura Admin)
DROP POLICY IF EXISTS "tasas_select_authenticated" ON public.tasas_cambio;
CREATE POLICY "tasas_select_authenticated"
ON public.tasas_cambio FOR SELECT TO authenticated
USING (public.is_active_user());

DROP POLICY IF EXISTS "tasas_write_admin" ON public.tasas_cambio;
CREATE POLICY "tasas_write_admin"
ON public.tasas_cambio FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 10. Habilitar sincronización en tiempo real para perfiles_usuarios
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.perfiles_usuarios;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
`;
