-- Script para configurar usuario admin en Hola Colombia Services
-- Ejecutar en Supabase SQL Editor

-- 1. Insertar roles si no existen
INSERT INTO public.roles (role_name) 
VALUES ('admin'), ('interpreter'), ('client')
ON CONFLICT DO NOTHING;

-- 2. Después de crear un usuario en Authentication > Users en Supabase Dashboard,
--    copiar el UUID del usuario y ejecutar:

-- EJEMPLO (reemplazar con el UUID real):
INSERT INTO public.usuarios (id, email, username, rol_id) 
VALUES (
  'PEGAR-UUID-AQUI',  -- UUID del usuario de auth.users
  'admin@example.com',  -- Email del usuario
  'Admin User',  -- Nombre de usuario
  (SELECT id FROM public.roles WHERE role_name = 'admin')  -- Rol admin
);

-- 3. Verificar que el usuario fue creado correctamente:
SELECT u.*, r.role_name 
FROM public.usuarios u
LEFT JOIN public.roles r ON u.rol_id = r.id;

-- 4. Si necesitas cambiar el rol de un usuario existente:
UPDATE public.usuarios 
SET rol_id = (SELECT id FROM public.roles WHERE role_name = 'admin')
WHERE email = 'admin@example.com';
