# SPEC 08 — Salas y niños: tablas `rooms` y `children`, 3 salas por defecto y pantalla `/kids` con datos reales

> **Estado:** Implementado
> **Depende de:** SPEC 06 (tabla `daycares` — debe existir la fila "Sala Soles")
> **Fecha:** 2026-12-01
> **Objetivo:** Crear en Supabase las tablas `rooms` y `children` con RLS, insertar 3 salas por defecto (Soles, Luna, Mar) vinculadas a la guardería "Sala Soles", dejar la tabla `children` vacía, y conectar la pantalla `/kids` a datos reales de Supabase requiriendo sesión de usuario.

**Copy visible:** español | **Identificadores, rutas, nombres de archivo y componentes:** inglés  
**Referencias:** `07-DB-Schema/opendaycare-database-schema.md` (tablas `rooms` y `children`), `specs/database/06-tabla-daycares.md`

---

## 1. Por qué existe esta spec

El esquema de referencia define `rooms` (salas) y `children` (niños) pero aún no se han creado en la base de datos. Hoy `/kids` y el modal "Agregar niño" funcionan con datos mock en `app/_data/kids.ts`; esta spec los conecta a Supabase de verdad: se crean las tablas con RLS, se semillan 3 salas (una de ellas obligatoriamente **Soles**), `children` empieza vacía, y `/kids` lee y escribe datos reales requiriendo sesión activa.

---

## 2. Alcance

**Dentro de alcance:**

- Carpeta `supabase/migrations/` (ya existe).
- Migración imperativa que crea:
  - enum `child_status` (`active`, `archived`),
  - tabla `rooms`: `id` uuid PK, `daycare_id` uuid FK → `daycares`, `name` text, `created_at` timestamptz,
  - tabla `children`: `id` uuid PK, `room_id` uuid FK → `rooms` nullable, `full_name` text, `birth_date` date, `enrolled_at` date, `medical_notes` text, `allergy_tags` text[], `photo_consent` boolean default true, `status` child_status, `created_at`/`updated_at` timestamptz,
  - RLS habilitado en ambas tablas y políticas de lectura/escritura por guardería del usuario,
  - Índices en `rooms(daycare_id)` y `children(room_id)`.
- Seed SQL: 3 salas — **Soles**, **Luna**, **Mar** — con `daycare_id` apuntando a la fila "Sala Soles" de `daycares` (spec 06). Tabla `children`: **sin filas** (vacía).
- `app/kids/page.tsx`: requiere sesión activa (si no hay, redirige a `/login`); lee `rooms` y `children` de Supabase filtrados por la guardería del usuario autenticado; staff ve los niños de sus salas; muestra estado vacío cuando no hay niños. Incluye buscador por nombre (`KidsSearch` controlado) que filtra la lista y el contador en tiempo real.
- `app/kids/[slug]`: consulta datos reales de Supabase por `id` del niño en vez del mock de `kids.ts`; renderiza por petición (`instant = false`) porque requiere sesión; muestra nombre, edad, sala, fecha de nacimiento, ingreso, nota médica (`medical_notes`) y etiquetas de alergia (`allergy_tags`) traducidas al español.
- `app/_components/kids-add-modal.tsx`: al pulsar Guardar, inserta de verdad en `children` (`room_id`, `full_name`, `birth_date`, `enrolled_at`, `medical_notes`, `allergy_tags`); el select de sala usa las salas reales de la guardería.
- `app/utils/supabase/server.ts` y `app/utils/supabase/client.ts` (`createServerClient` / `createBrowserClient` de `@supabase/ssr`) si aún no existen.
- Tipos de base de datos para supabase-js (tipo `Database` con `rooms`, `children`, `daycares`, `users`).
- `npm run lint`, `npx tsc --noEmit`, `npm run build` sin errores nuevos; captura Playwright 924×540 en `.playwright-mcp/`.

**Fuera de alcance (para specs futuras):**

- Tabla `parent_children` (vinculación padre ↔ niño): no existe todavía; la lectura de "solo sus hijos" para padres vía `parent_children` queda para una spec futura de vinculación real. Mientras tanto, un padre entra a `/kids` y ve estado vacío.
- Trigger `AFTER INSERT` en `auth.users`, flujo de signup y login real (corresponde a SPEC 07 / auth).
- Responsive móvil, dark mode, tests automatizados.

---

## 3. Modelo de datos

SQL de la migración:

```sql
-- Enum
CREATE TYPE child_status AS ENUM ('active', 'archived');

-- Tabla rooms
CREATE TABLE rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  daycare_id uuid NOT NULL REFERENCES daycares(id),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Tabla children
CREATE TABLE children (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES rooms(id),
  full_name text NOT NULL,
  birth_date date NOT NULL,
  enrolled_at date NOT NULL,
  medical_notes text,
  allergy_tags text[],
  photo_consent boolean NOT NULL DEFAULT true,
  status child_status NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Índices
CREATE INDEX idx_rooms_daycare_id ON rooms(daycare_id);
CREATE INDEX idx_children_room_id ON children(room_id);

-- RLS
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE children ENABLE ROW LEVEL SECURITY;

-- Políticas rooms: lectura para usuarios autenticados de la misma guardería
CREATE POLICY rooms_read_same_daycare
  ON rooms FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
        AND users.daycare_id = rooms.daycare_id
    )
  );

-- Políticas children: lectura e inserción para staff/admin de la guardería del niño
CREATE POLICY children_read_staff_daycare
  ON children FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u
      JOIN rooms r ON r.id = children.room_id
      WHERE u.id = auth.uid()
        AND u.role IN ('staff', 'admin')
        AND r.daycare_id = u.daycare_id
    )
  );

CREATE POLICY children_insert_staff_daycare
  ON children FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users u
      JOIN rooms r ON r.id = children.room_id
      WHERE u.id = auth.uid()
        AND u.role IN ('staff', 'admin')
        AND r.daycare_id = u.daycare_id
    )
  );
```

Seed (se ejecuta tras la migración):

```sql
INSERT INTO rooms (daycare_id, name)
SELECT id, 'Soles' FROM daycares WHERE name = 'Sala Soles' LIMIT 1;
INSERT INTO rooms (daycare_id, name)
SELECT id, 'Luna' FROM daycares WHERE name = 'Sala Soles' LIMIT 1;
INSERT INTO rooms (daycare_id, name)
SELECT id, 'Mar' FROM daycares WHERE name = 'Sala Soles' LIMIT 1;
-- children: sin filas (intencionalmente vacío)
```

Convenciones:
- Identificadores de esquema en inglés; copy visible en español.
- `daycare_id` resuelto por subquery sobre `daycares(name = 'Sala Soles')`, no UUID hardcodeado.
- Etiquetas UI (no se guardan en DB): `active` → Activo, `archived` → Archivado.

---

## 4. Plan de implementación

1. **Crear la migración:** `supabase migration new 08_salas_y_ninos` y escribir el DDL + RLS + seed de la sección 3. Prueba: el archivo SQL es válido.
2. **Aplicar a Supabase remoto** (`supabase db push` o `execute_sql` vía MCP). Prueba: las tablas `rooms` y `children` existen en el remoto, con RLS habilitado.
3. **Verificar seed:** `rooms` tiene exactamente 3 filas (`Soles`, `Luna`, `Mar`) todas con `daycare_id` de "Sala Soles"; `children` tiene 0 filas.
4. **Sincronizar local:** `supabase db pull --local --yes` (si hay Docker disponible) y revisar `supabase migration list --local`.
5. **Crear clientes de Supabase:** `app/utils/supabase/server.ts` y `app/utils/supabase/client.ts` siguiendo `@supabase/ssr` (`cookies()` / `createBrowserClient`).
6. **Tipos de DB:** agregar el tipo `Database` (`rooms`, `children`, `daycares`, `users`) para supabase-js, generado tras el pull local o escrito a mano.
7. **Reescribir `app/kids/page.tsx`:** requiere sesión (redirige a `/login` si no la hay), lee `rooms` y `children` de Supabase filtrado por guardería del usuario, renderiza lista de niños con nombre de sala, estado vacío cuando no hay niños, y el botón "Agregar niño" abre el modal.
8. **Buscador en `/kids`:** `KidsSearch` se convierte en componente controlado (`value`/`onChange`); `KidsPage` agrega estado `search` y filtra la lista renderizada y el contador por nombre del niño.
9. **Reescribir `app/kids/[slug]/page.tsx`:** deja de usar el mock de `kids.ts` y consulta `children` (con `rooms`) de Supabase por `id = slug`; renderiza por petición (`instant = false`) porque requiere sesión; mapea a `Kid` con fechas en español y `allergyTags`.
10. **`app/_components/kid-profile-client.tsx`:** muestra `medical_notes` y `allergy_tags` traducidas al español en el bloque "Alergias y notas".
11. **Conectar `app/_components/kids-add-modal.tsx`:** el select de sala se llena con `rooms` de la guardería; al guardar se inserta en `children` y se refresca la lista; copy en español literal del prototipo.
12. `npx next typegen`, `npm run lint`, `npx tsc --noEmit`, `npm run build`.
13. Captura Playwright 924×540 de `/kids` en `.playwright-mcp/` y revisión manual contra el diseño de referencia.

Cada paso deja el sistema en estado commitable y funcional.

---

## 5. Criterios de aceptación

- [ ] Existe `supabase/migrations/<timestamp>_create_rooms_and_children_tables.sql` y aplica limpiamente contra Supabase remoto.
- [ ] El enum `child_status` existe con los valores `active`, `archived`.
- [ ] La tabla `rooms` tiene exactamente 3 filas: `Soles`, `Luna`, `Mar`, todas con `daycare_id` de la guardería "Sala Soles".
- [ ] La tabla `children` existe y tiene 0 filas tras el seed.
- [ ] RLS está habilitado en `rooms` y `children`.
- [ ] Existe política RLS de lectura de `rooms` para usuarios autenticados de la misma guardería.
- [ ] Existe política RLS de lectura e inserción de `children` para staff/admin de la guardería del niño.
- [ ] `/kids` sin sesión activa redirige a `/login`.
- [ ] `/kids` con sesión de staff renderiza las salas y la lista de niños (vacía inicialmente).
- [ ] Guardar en el modal "Agregar niño" inserta un registro en `children` y el niño aparece en `/kids`.
- [ ] `/kids/[slug]` carga el niño real de Supabase por `id` (no usa el mock de `kids.ts`) y muestra nombre, edad, sala, fechas y notas.
- [ ] El buscador de `/kids` filtra la lista y el contador por nombre del niño (ej. escribir "ZEUS" muestra solo ZEUS OIDOR).
- [ ] El detalle de niño muestra tanto `medical_notes` como `allergy_tags` traducidas al español.
- [ ] `npm run lint` — sin errores nuevos, consola limpia.
- [ ] `npx tsc --noEmit` — tipos limpios.
- [ ] `npm run build` — build de producción exitoso.
- [ ] Visual: captura Playwright 924×540 de `/kids` en `.playwright-mcp/` (revisión manual).

**No verificable en este spec (pendiente de tabla `parent_children`):** que un padre vea solo sus hijos vinculados. Queda documentado como dependencia de una spec futura.

---

## 6. Decisiones tomadas y descartadas

- **Sí:** una sola spec que cubre BD y UI; se guarda en `specs/database/` porque la regla del repo obliga a ello para cualquier spec que toque el esquema de Supabase.
- **Sí:** salas Soles, Luna, Mar (Soles obligatoria por requerimiento; Luna y Mar como en el mock existente de `kids-add-modal.tsx`).
- **Sí:** las 3 salas vinculadas a "Sala Soles" (guardería raíz ya creada en spec 06) vía subquery, sin UUID hardcodeado.
- **Sí:** `children` se deja vacío (sin seed de niños), como pidió el usuario.
- **Sí:** RLS desde la primera migración; políticas resueltas a través de `users.daycare_id`.
- **Sí:** `/kids` requiere sesión; sin sesión se redirige a `/login`.
- **Sí:** el modal "Agregar niño" persiste de verdad en `children` (deja de ser mock puro de SPEC 03).
- **No:** tabla `parent_children` en este spec (no existe aún; lectura de padres queda para spec futura).
- **No:** trigger en `auth.users` ni signup/login real (SPEC 07/auth).
- **Sí:** `/kids/[slug]` consulta datos reales de Supabase por ID del niño en vez del mock de `kids.ts`; renderiza por petición (`instant = false`) porque requiere sesión.
- **No:** `input type="date"` para la fecha (se conserva la máscara dd/mm/aaaa del prototipo).

---

## 7. Riesgos identificados

| Riesgo | Mitigación |
|--------|------------|
| La tabla `users` (spec 07) está en estado Draft y quizá no aplicada; las políticas RLS de `rooms`/`children` hacen JOIN con `users`, por lo que la migración fallaría si `users` no existe. | Verificar que `users` exista antes de aplicar; si no está, aplicar primero spec 07 o ajustar el orden de migraciones. |
| Sin `parent_children`, un padre entra a `/kids` y no tiene hijos que mostrar (estado vacío). | Documentado como fuera de alcance; se habilita cuando exista `parent_children`. |
| `daycare_id` del seed hardcodeado podría fallar si el UUID de "Sala Soles" cambia. | Resolver `daycare_id` con subquery sobre `daycares(name = 'Sala Soles')`. |
| Sin tipos de `Database`, supabase-js tipa las filas como `any`. | Agregar el tipo `Database` a mano o con `supabase gen types` tras el pull local. |

---

**Estado actual:** `Draft`. Una vez revisado, cámbialo a `Aprobado` y ejecuta `/spec-impl 08-salas-y-ninos` para implementarlo en la rama `spec-08-salas-y-ninos`.
