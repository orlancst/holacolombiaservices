-- Refuerza el acceso a los datos. Es idempotente.
-- Mantener igual que configure_rls.sql.

BEGIN;

-- Las solicitudes públicas siempre entran como pendientes (status_id = 1)
DROP POLICY IF EXISTS "Public can submit service_requests" ON public.service_requests;
CREATE POLICY "Public can submit service_requests" ON public.service_requests
  FOR INSERT TO anon, authenticated
  WITH CHECK (accept_data_policy = true AND accept_contact = true AND status_id = 1);

-- Privilegios mínimos. La RLS filtra filas, pero no limita qué columnas se pueden cambiar.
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

COMMIT;
