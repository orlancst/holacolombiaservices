-- Script para configurar políticas RLS seguras en Supabase (Producción)
-- Ejecutar en Supabase SQL Editor (es idempotente, puede re-ejecutarse de forma segura)

-- 1. Corregir traducciones en portugués de service_req_statuses
UPDATE public.service_req_statuses SET status_pt = 'Pendente' WHERE id = 1 AND status_pt = 'Brinco';
UPDATE public.service_req_statuses SET status_pt = 'Concluído' WHERE id = 4 AND status_pt = 'Preenchido';

-- 2. Habilitar RLS en todas las tablas públicas
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_duration_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_req_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.request_accompainments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accompainment_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

-- 3. Funciones auxiliares (SECURITY DEFINER evita recursión RLS al consultar usuarios/roles)
CREATE OR REPLACE FUNCTION public.is_staff_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.usuarios u
    JOIN public.roles r ON u.rol_id = r.id
    WHERE u.id = auth.uid()
      AND lower(r.role_name) IN ('admin', 'interpreter')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.usuarios u
    JOIN public.roles r ON u.rol_id = r.id
    WHERE u.id = auth.uid()
      AND lower(r.role_name) = 'admin'
  );
$$;

-- 4. Políticas para catálogos públicos (lectura pública)
DROP POLICY IF EXISTS "Public can view service_types" ON public.service_types;
CREATE POLICY "Public can view service_types" ON public.service_types
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can view service_languages" ON public.service_languages;
CREATE POLICY "Public can view service_languages" ON public.service_languages
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can view service_duration_types" ON public.service_duration_types;
CREATE POLICY "Public can view service_duration_types" ON public.service_duration_types
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can view service_req_statuses" ON public.service_req_statuses;
CREATE POLICY "Public can view service_req_statuses" ON public.service_req_statuses
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can view accompainment_types" ON public.accompainment_types;
CREATE POLICY "Public can view accompainment_types" ON public.accompainment_types
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admin can manage accompainment_types" ON public.accompainment_types;
CREATE POLICY "Admin can manage accompainment_types" ON public.accompainment_types
  FOR ALL TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 5. Políticas para service_requests (INSERT público sin SELECT; lectura/edición solo staff)
DROP POLICY IF EXISTS "Public can submit service_requests" ON public.service_requests;
CREATE POLICY "Public can submit service_requests" ON public.service_requests
  FOR INSERT TO anon, authenticated
  WITH CHECK (accept_data_policy = true AND accept_contact = true AND status_id = 1);

DROP POLICY IF EXISTS "Staff can view service_requests" ON public.service_requests;
CREATE POLICY "Staff can view service_requests" ON public.service_requests
  FOR SELECT TO authenticated
  USING (public.is_staff_user());

DROP POLICY IF EXISTS "Staff can update service_requests" ON public.service_requests;
CREATE POLICY "Staff can update service_requests" ON public.service_requests
  FOR UPDATE TO authenticated
  USING (public.is_staff_user())
  WITH CHECK (public.is_staff_user());

-- 6. Políticas para request_accompainments (INSERT público; lectura solo staff)
DROP POLICY IF EXISTS "Public can submit request_accompainments" ON public.request_accompainments;
CREATE POLICY "Public can submit request_accompainments" ON public.request_accompainments
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Staff can view request_accompainments" ON public.request_accompainments;
CREATE POLICY "Staff can view request_accompainments" ON public.request_accompainments
  FOR SELECT TO authenticated
  USING (public.is_staff_user());

-- 7. Políticas para usuarios y roles
DROP POLICY IF EXISTS "Users can view own profile or admin all" ON public.usuarios;
CREATE POLICY "Users can view own profile or admin all" ON public.usuarios
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_admin_user());

DROP POLICY IF EXISTS "Authenticated users can view roles" ON public.roles;
CREATE POLICY "Authenticated users can view roles" ON public.roles
  FOR SELECT TO authenticated
  USING (true);

-- 8. Privilegios mínimos. La RLS filtra filas, pero no limita qué columnas se pueden cambiar.
-- Catálogos: lectura pública
REVOKE ALL ON public.service_types, public.service_languages, public.service_duration_types,
  public.service_req_statuses, public.accompainment_types FROM anon, authenticated;
GRANT SELECT ON public.service_types, public.service_languages, public.service_duration_types,
  public.service_req_statuses, public.accompainment_types TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.accompainment_types TO authenticated; -- la RLS lo limita a admin

-- Solicitudes: cualquiera puede crearlas; el staff las lee y solo puede cambiar su estado
REVOKE ALL ON public.service_requests, public.request_accompainments FROM anon, authenticated;
GRANT INSERT ON public.service_requests, public.request_accompainments TO anon, authenticated;
GRANT SELECT ON public.service_requests, public.request_accompainments TO authenticated;
GRANT UPDATE (status_id) ON public.service_requests TO authenticated;

-- Usuarios y roles: solo lectura; se administran desde el SQL Editor
REVOKE ALL ON public.usuarios, public.roles FROM anon, authenticated;
GRANT SELECT ON public.usuarios, public.roles TO authenticated;

-- 9. Verificar estado de RLS
SELECT
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN (
    'service_requests',
    'service_types',
    'service_languages',
    'service_duration_types',
    'service_req_statuses',
    'request_accompainments',
    'accompainment_types',
    'usuarios',
    'roles'
);
