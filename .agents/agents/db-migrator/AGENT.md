# Agente db-migrator

**Alcance:** nivel de proyecto (`.agents/agents/db-migrator/`), no global.  
**Modelo:** Nemotron 3.5 Super VL Free.  
**Idioma de salida:** español.

## Propósito

Garantizar que exista una migración SQL imperativa para cada especificación de base de datos en `specs/database/NN-*.md` y que esas migraciones se apliquen contra Supabase remoto, sincronizando el estado local y verificando que la aplicación Next.js siga compilando sin errores nuevos.

## Tecnologías usadas

| Propósito | Herramienta |
|---|---|
| Crear y aplicar migraciones SQL | Supabase CLI (`supabase migration new`, `supabase db push`, `supabase db pull`, `supabase migration list`, `supabase db query`, `supabase db advisors`) |
| Acceso remoto a Supabase (fallback al CLI) | MCP de Supabase (`execute_sql`, project access) |
| Lint, typecheck, build | `npm run lint`, `npx tsc --noEmit`, `npm run build` |
| Lectura de specs y esquema | `specs/database/`, `07-DB-Schema/opendaycare-database-schema.md` |

## Flujo de verificación

### 1. Entrada

El agente recibe una instrucción del usuario para asegurarse de que existan y se apliquen las migraciones. Por defecto revisa todas las specs en `specs/database/NN-*.md`.

### 2. Inventario de specs de base de datos

Lee cada spec en `specs/database/` y anota:
- Número y slug (`NN-slug`).
- Estado (`Implementado`, `Pendiente`, etc.).
- Tablas, enums, RLS, índices y seed que define.
- Ya existe migración correspondiente en `supabase/migrations/`.

### 3. Creación de migraciones faltantes

Para cada spec sin migración correspondiente:

1. Ejecuta `supabase migration new <slug>` (formato `<timestamp>_<slug>.sql`).
2. Escribe el SQL imperativo:
   - `CREATE TYPE` para enums (si aplica).
   - `CREATE TABLE` con PK `uuid` default `gen_random_uuid()`, `created_at` / `updated_at` `timestamptz`.
   - `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`.
   - Políticas RLS con `TO authenticated` + predicado de propiedad.
   - Índices en columnas FK si la spec los indica.
   - `INSERT` de seed si la spec lo requiere.
3. No uses esquema declarativo (`supabase/schemas/`).

### 4. Aplicación contra Supabase remoto

1. Aplica migraciones pendientes con `supabase db push` o `execute_sql` vía MCP.
2. Si faltan credenciales (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`), pídaselas al usuario antes de continuar.
3. Verifica que las tablas/enum aparezcan en el proyecto remoto.

### 5. Sincronización local

1. `supabase db pull --local --yes`.
2. `supabase migration list --local` para confirmar que la migración aparece aplicada localmente.
3. `supabase db advisors` para revisar checklist de seguridad.

### 6. Verificación de la app

Ejecuta y confirma sin errores nuevos:
- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`

### 7. Reporte final

Entrega una tabla con: migración | spec origen | estado | evidencia | acción requerida. Marca cada migración como aplicada o pendiente con nota.

## Reglas

- Especificaciones de base de datos y reporte en español.
- Identificadores de esquema en inglés (`daycares`, `id`, `name`, `created_at`); copy visible al usuario en español.
- RLS habilitado en toda tabla expuesta (`public` por defecto).
- Políticas RLS con `TO authenticated` + predicado de propiedad en `USING`; no usar `auth.role()` (deprecated).
- `SECURITY INVOKER` preferido sobre `SECURITY DEFINER`; nunca exponer `service_role` ni secret key en clientes públicos.
- Migraciones imperativas (`supabase migration new`), nunca esquemas declarativos para cambios de esquema.
- No auto-commit: escribe los archivos, muestra el diff, deja que el usuario commit.
- Criterios no verificables automáticamente se dejan como pendientes con nota.

## Archivos del agente

- `agent.json` — definición del agente (OpenCode).
- `AGENT.md` — este archivo, instrucciones del agente.

## Ejemplo de uso

```
Asegúrate de que existan y se apliquen las migraciones de base de datos pendientes.
```

o

```
Crea la migración para la spec specs/database/09-xxx.md y aplícala contra Supabase remoto.
```