# SPEC 07 — Tabla users y enumeraciones de usuario en Supabase

> **Estado:** Aprobado
> **Depende de:** SPEC 06 (Tabla daycares)
> **Fecha:** 2026-11-25
> **Objetivo:** Crear los tipos enum `user_role` y `user_status` y la tabla `users` vinculada a Supabase Auth, con FK `daycare_id → daycares`, RLS activado, trigger de creación de perfil tras el signup y seed de un usuario `staff` para pruebas.

## Por qué existe esta spec

SPEC 06 ya creó la entidad raíz `daycares` (4 guarderías, "Sala Soles" como raíz). La tabla `users` es la siguiente en el mapa de relaciones del esquema de referencia (`07-DB-Schema/opendaycare-database-schema.md`): depende de `daycares` mediante `daycare_id` y es referenciada por `rooms`, `children`, `posts`, `invitations`, etc. Definirla ahora —con sus enums, RLS y el trigger que pobla el perfil al registrarse— sienta el patrón para el resto del modelo y permite crear el usuario staff necesario para probar.

## Alcance

**In:**

- Carpeta `supabase/migrations/` (ya existe; se agrega un nuevo archivo).
- Migración imperativa que crea los tipos enum `user_role` (`staff`, `parent`, `admin`) y `user_status` (`pending`, `active`).
- Migración que crea la tabla `users` con todos sus campos del esquema de referencia: `id` (PK, FK → `auth.users(id)` ON DELETE CASCADE), `daycare_id` (FK → `daycares`), `role`, `status`, `full_name`, `avatar_url`, `notify_on_post`, `daily_summary_enabled`, `created_at`, `updated_at`.
- RLS habilitado en `users` con política de lectura para `authenticated`.
- Trigger `AFTER INSERT` en `auth.users` (función `SECURITY DEFINER`) que crea la fila en `users` tras el registro en Supabase Auth, pasando `daycare_id`, `role` y `full_name` vía `raw_user_meta_data` en el signup.
- Seed que inserta un usuario `staff` vinculado a "Sala Soles" para poder probar.
- Aplicar migración contra Supabase remoto y sincronizar estado local (`supabase db pull --local --yes`, `supabase migration list --local`).
- Verificación: `npm run lint`, `npx tsc --noEmit`, `npm run build` sin errores nuevos.

**Fuera de alcance (para specs futuras):**

- Tablas `rooms`, `children`, `parent_children`, `invitations`, `posts` y resto del esquema.
- Políticas RLS granulares por rol (staff lee/escribe todo, padre solo su propio perfil) — llega con la spec de `users` granular.
- Conexión desde Next.js (`supabase-js`, Server Actions, componentes de lectura).
- Autenticación, sesión real, login/logout (solo se declara el trigger de creación de perfil).
- Borrado en cascada real de `auth.users` (solo se declara la FK `ON DELETE CASCADE`).
- Responsive móvil, dark mode y tests automatizados.

## Modelo de datos

Tipos enumerados (inglés en DB, traducción en UI):

```sql
create type user_role as enum ('staff', 'parent', 'admin');
create type user_status as enum ('pending', 'active');
```

Tabla `users`:

```sql
create table users (
  id uuid primary key default gen_random_uuid(),
  daycare_id uuid references daycares(id),
  role user_role not null,
  status user_status not null default 'active',
  full_name text not null,
  avatar_url text,
  notify_on_post boolean not null default true,
  daily_summary_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table users enable row level security;

create policy "users_read_authenticated"
  on users for select
  to authenticated
  using (true);
```

Trigger de creación de perfil (`SECURITY DEFINER`, como indica el esquema de referencia):

```sql
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, daycare_id, role, full_name)
  values (
    new.id,
    (new.raw_user_meta_data->>'daycare_id')::uuid,
    (new.raw_user_meta_data->>'role')::user_role,
    new.raw_user_meta_data->>'full_name'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

Seed de usuario `staff` para pruebas (vinculado a "Sala Soles"):

```sql
insert into users (id, daycare_id, role, status, full_name)
select
  '00000000-0000-0000-0000-000000000001',
  id,
  'staff',
  'active',
  'Staff Sala Soles'
from daycares where name = 'Sala Soles';
```

Convenciones:

- Identificadores de esquema en inglés (`users`, `user_role`, `user_status`, `daycare_id`, `full_name`, etc.).
- Copy visible al usuario en español (no aplica aquí: no hay UI en esta spec).
- Los enums van en inglés en DB (`staff`, `parent`, `admin`, `pending`, `active`); la UI los traduce.
- Migración imperativa (`supabase migration new`), no esquema declarativo.

## Plan de implementación

1. **Crear la migración** `supabase/migrations/<timestamp>_create_users_table.sql` con los tipos enum, la tabla `users`, RLS, política de lectura y el trigger `handle_new_user` en `auth.users`. Prueba: el archivo compila sintácticamente (formato SQL válido).
2. **Crear el seed** con el usuario `staff` vinculado a "Sala Soles" (mismo archivo o `seed_users.sql` separado). Prueba: `insert` de 1 fila, `role = 'staff'`, `daycare_id` = id de "Sala Soles".
3. **Crear el auth user** del staff (vía Supabase Auth signup o dashboard) con el mismo UUID del seed, para que la FK `users.id → auth.users(id)` se respete. Prueba: el usuario existe en `auth.users` y su perfil en `users`.
4. **Aplicar contra Supabase remoto** (`supabase db push` o `execute_sql` vía MCP). Prueba: los tipos `user_role`/`user_status`, la tabla `users`, el trigger y la fila staff aparecen en el proyecto remoto. Requiere `SUPABASE_ACCESS_TOKEN` / `SUPABASE_DB_PASSWORD`.
5. **Sincronizar local:** `supabase db pull --local --yes` y `supabase migration list --local`. Prueba: la migración aparece en el listado local.
6. **Verificación final:** `npm run lint`, `npx tsc --noEmit`, `npm run build` sin errores nuevos.

## Criterios de aceptación

- [ ] Existe `supabase/migrations/<timestamp>_create_users_table.sql`.
- [ ] Los tipos enum `user_role` (`staff`, `parent`, `admin`) y `user_status` (`pending`, `active`) existen en Supabase remoto.
- [ ] La tabla `users` tiene todos los campos del esquema de referencia (`id`, `daycare_id`, `role`, `status`, `full_name`, `avatar_url`, `notify_on_post`, `daily_summary_enabled`, `created_at`, `updated_at`).
- [ ] RLS habilitado en `users` con política de lectura para `authenticated`.
- [ ] Existe el trigger `on_auth_user_created` (`AFTER INSERT` en `auth.users`) con función `SECURITY DEFINER`.
- [ ] Existe exactamente 1 usuario `staff` en `users`, vinculado a "Sala Soles".
- [ ] La migración aplica limpiamente contra Supabase remoto (si hay credenciales disponibles).
- [ ] `supabase migration list --local` muestra la migración aplicada (omitido si no hay Docker/local).
- [ ] `npm run lint` — sin errores nuevos, consola limpia.
- [ ] `npx tsc --noEmit` — tipos limpios.
- [ ] `npm run build` — build de producción exitoso.

## Decisiones tomadas y descartadas

- **Sí:** tipos `enum` reales de PostgreSQL (`user_role`, `user_status`), porque el esquema de referencia los declara como ENUMs y el código los consultará como tales.
- **Sí:** trigger `AFTER INSERT` en `auth.users` (función `SECURITY DEFINER`) en esta misma spec, porque sin él no hay forma de poblar `users` al registrarse y no se podría crear el usuario staff para probar.
- **Sí:** seed del usuario staff con UUID determinista vinculado a "Sala Soles" (primera fila del seed de daycares de SPEC 06).
- **Sí:** política RLS `to authenticated using (true)` como primera política; reglas granulares por rol llegan en una spec futura.
- **Sí:** migración imperativa + `supabase db push` / `execute_sql`, patrón de SPEC 06.
- **No:** `apply_migration` para cambiar esquema local (iterar con `execute_sql` / `supabase db query`).
- **No:** políticas RLS granulares por rol, conexión a Next.js, autenticación de sesión, tablas hijas (`rooms`, `children`, etc.).

## Riesgos

| Riesgo | Mitigación |
|--------|------------|
| Falta `SUPABASE_ACCESS_TOKEN` / `SUPABASE_DB_PASSWORD` para aplicar contra remoto | Pedírselas al usuario antes del paso 4; de lo contrario, la migración queda lista para aplicar cuando se disponga de ellas. |
| FK `users.id → auth.users(id)`: el seed de `users` falla si el auth user no existe | Crear el auth user del staff (mismo UUID) antes o después de aplicar la migración, vía Supabase Auth dashboard o API. |
| `raw_user_meta_data` puede no tener las claves esperadas en el signup | La aplicación del signup debe pasar `daycare_id`, `role` y `full_name` en `raw_user_meta_data`; se documenta para la spec de onboarding. |
| Conflicto local ↔ remoto | `supabase db pull --local --yes` y revisar `supabase db advisors` tras aplicar. |

## Lo que no entra en esta spec

- Políticas RLS granulares por rol (staff vs parent vs admin).
- Tablas `rooms`, `children`, `parent_children`, `invitations`, `posts` y resto del esquema.
- Conexión desde Next.js (`supabase-js`, Server Actions).
- Autenticación, sesión real, login/logout.
- Responsive móvil, dark mode y tests automatizados.

Cada uno de esos puntos, si llega, va en su propia spec.
