# SPEC 01 — Tabla `users` y sus enumeraciones, con usuario staff de prueba

> **Status:** Implementado
> **Depends on:** Ninguna (la tabla `daycares` ya existe)
> **Date:** 2026-11-28
> **Objective:** Crear la tabla `users` vinculada a Supabase Auth con sus enumeraciones `user_role` y `user_status`, RLS, y un usuario staff de prueba (ozzymauricio75@gmail.com / Abc123456.+) para poder probar la app.

---

## Section 1 — Why this spec exists

La tabla `users` es el perfil de aplicación vinculado a Supabase Auth. Padres y staff comparten la misma tabla, diferenciados por `role`. Es la base sobre la que se asientan los demás módulos (posts, niños, invitaciones, feed). Sin ella no se puede modelar la relación `daycares 1──< users` ni probar flujos de staff.

---

## Section 2 — Scope

**In:**

- Crear el tipo enum `user_role` con valores `staff`, `parent`, `admin`.
- Crear el tipo enum `user_status` con valores `pending`, `active`.
- Crear la tabla `users` con las columnas del esquema de referencia: `id`, `daycare_id`, `role`, `status`, `full_name`, `avatar_url`, `notify_on_post`, `daily_summary_enabled`, `created_at`, `updated_at`.
- FK `users.id` → `auth.users(id)` ON DELETE CASCADE (mismo UUID de Supabase Auth).
- FK `users.daycare_id` → `daycares(id)` (tabla ya existente).
- Habilitar RLS en `users` con las políticas sugeridas: staff lee/escribe usuarios de su propio daycare; padre solo lee su propio perfil.
- Seed de un usuario staff de prueba con email `ozzymauricio75@gmail.com`, contraseña `Abc123456.+`, rol `staff`, vinculado a un daycare existente.
- Migración imperativa (`supabase migration new`) y aplicación al proyecto Supabase remoto.

**Out of scope (for future specs):**

- Trigger `AFTER INSERT` en `auth.users` para autocrear el perfil en el signup (se deja para un spec posterior de auth/onboarding).
- Creación del registro en `auth.users` mediante signup; el seed se inserta directamente en `users` mientras no exista el trigger.
- Políticas RLS para otras tablas (`daycares`, `children`, `posts`, etc.).
- Vistas, funciones, triggers o colas más allá de lo listado arriba.

---

## Section 3 — Data model

Enumeraciones (todo en inglés en DB; la UI traduce al español):

```sql
CREATE TYPE user_role AS ENUM ('staff', 'parent', 'admin');
CREATE TYPE user_status AS ENUM ('pending', 'active');
```

Tabla `users`:

```sql
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  daycare_id uuid REFERENCES daycares(id),
  role user_role NOT NULL,
  status user_status NOT NULL DEFAULT 'active',
  full_name text NOT NULL,
  avatar_url text,
  notify_on_post boolean NOT NULL DEFAULT true,
  daily_summary_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

Notas del esquema:

- `users.id` es FK → `auth.users(id)` ON DELETE CASCADE (mismo UUID que Supabase Auth).
- No se duplica `email` ni `password_hash`: viven en `auth.users`.
- La relación `daycares 1──< users`: un usuario pertenece a un daycare; un daycare tiene muchos usuarios.
- Etiquetas UI (español, no se guardan en DB): `staff` → Staff, `parent` → Padre/Madre, `admin` → Administrador; `pending` → Pendiente, `active` → Activo.

---

## Section 4 — Implementation plan

1. Crear la migración imperativa: `supabase migration new 01_usuarios_enums_staff`.
2. Escribir el SQL de la migración: `CREATE TYPE` para ambos enums, `CREATE TABLE users`, FKs, defaults, índice en `daycare_id` y `enable RLS` + políticas (staff: leer/escribir usuarios de su propio daycare; parent: leer solo su propio perfil).
3. Agregar el seed del usuario staff de prueba (UUID fijo, `role = 'staff'`, `status = 'active'`, vinculado a un `daycare_id` existente, `full_name` y `avatar_url` a definir).
4. Aplicar la migración al proyecto Supabase remoto (vía MCP / `execute_sql` o `supabase db push`).
5. Verificar que los enums, la tabla, las FKs, RLS y el seed existen en la base de datos remota.

Cada paso deja el sistema funcional y commitable por separado. El último paso no es "testear todo" — eso corresponde a los acceptance criteria.

---

## Section 5 — Acceptance criteria

- [ ] El enum `user_role` existe con los valores `staff`, `parent`, `admin`.
- [ ] El enum `user_status` existe con los valores `pending`, `active`.
- [ ] La tabla `users` existe con todas las columnas del esquema de referencia.
- [ ] `users.id` es FK → `auth.users(id)` ON DELETE CASCADE.
- [ ] `users.daycare_id` es FK → `daycares(id)`.
- [ ] RLS está habilitado en la tabla `users`.
- [ ] Existe una política RLS que permite a staff leer/escribir usuarios de su propio daycare.
- [ ] Existe una política RLS que permite a un padre leer solo su propio perfil.
- [ ] Existe un usuario staff de prueba con email `ozzymauricio75@gmail.com`, rol `staff`, vinculado a un daycare existente.
- [ ] La migración se aplicó correctamente al proyecto Supabase remoto sin errores.

---

## Section 6 — Decisions taken and discarded

- **Sí:** migración imperativa (`supabase migration new`). Es la regla del proyecto; nunca esquemas declarativos para cambios de esquema.
- **Sí:** enums en inglés en la base de datos; etiquetas en español solo en la capa de UI. Convención del esquema de referencia.
- **Sí:** `users.id` como FK a `auth.users(id)` con ON DELETE CASCADE, sin duplicar `email` ni `password_hash`. Supabase gestiona la autenticación en `auth.users`.
- **No:** trigger `AFTER INSERT` en `auth.users` en este spec. Se deja para un spec posterior de auth/onboarding; mientras tanto el staff de prueba se inserta directamente en `users`.
- **No:** crear el registro en `auth.users` vía signup ahora. El usuario staff se prueba primero a nivel de datos de dominio; el login se habilita cuando exista el trigger y el registro de auth.

---

## Section 7 — Identified risks

| Risk | Mitigation |
|------|------------|
| El staff de prueba se inserta en `users` pero no existe en `auth.users` (aún no hay trigger), por lo que no puede hacer login. | Se documenta que el login se habilita tras el spec de auth/trigger; por ahora el seed valida que la tabla y RLS funcionan. |
| El `daycare_id` del seed debe apuntar a un daycare existente; si no hay ninguno, el insert falla. | Verificar que exista al menos un día en `daycares` antes de aplicar el seed; usar un UUID real de un daycare existente. |
| Contraseña `Abc123456.+` expuesta en el spec. | Es credencial de prueba de entorno local/de desarrollo; rotar antes de llevar a producción. |

---

## What is **not** in this spec

- Trigger `AFTER INSERT` en `auth.users` (va en un spec posterior de auth/onboarding).
- Registro en `auth.users` mediante signup con las credenciales del staff.
- RLS de otras tablas (`daycares`, `children`, `posts`, etc.).
- Vistas, funciones, triggers o colas adicionales.

Cada uno de esos, si llega, va en su propio spec.

---

**Estado actual:** `Draft`. Una vez revisado, cámbialo a `Aprobado` y ejecuta `/spec-impl 01-usuarios-enums-staff` para implementarlo en la rama `spec-01-usuarios-enums-staff`.
