# open-daycare

Aplicación de guardería/parental construida con [Next.js](https://nextjs.org) 16 (App Router, React 19, Tailwind v4) y [Supabase](https://supabase.com) como backend (Base de datos, Auth, Storage, Realtime).

> 🚧 El producto real está especificado por los prototipos de diseño en `references/pantallas/*.dc.html` y las capturas en `references/screenshots/*.png`. `app/page.tsx` sigue siendo el starter de `create-next-app`.

---

## Tabla de contenidos

- [Requisitos previos](#requisitos-previos)
- [1. Clonar el repositorio](#1-clonar-el-repositorio)
- [2. Instalar dependencias](#2-instalar-dependencias)
- [3. Configurar variables de entorno](#3-configurar-variables-de-entorno)
- [4. Levantar el proyecto localmente](#4-levantar-el-proyecto-localmente)
- [Autenticación con el CLI de Supabase (login + MCP)](#autenticación-con-el-cli-de-supabase-login--mcp)
- [Comandos útiles de Supabase](#comandos-útiles-de-supabase)
- [Comandos de Next.js](#comandos-de-nextjs)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Convenciones de código](#convenciones-de-código)
- [Desplegar](#desplegar)

---

## Requisitos previos

Antes de empezar, asegúrate de tener instalado:

| Herramienta | Versión mínima | Para qué sirve |
|-------------|----------------|----------------|
| [Node.js](https://nodejs.org/) | 20+ | Runtime de la aplicación |
| [npm](https://www.npmjs.com/) | 10+ | Gestor de paquetes (o yarn/pnpm/bun) |
| [Supabase CLI](https://supabase.com/docs/guides/cli) | última | Login, migraciones, base de datos local, etc. |
| Git | cualquier | Control de versiones |

Instala el CLI de Supabase si aún no lo tienes:

```bash
# macOS (Homebrew)
brew install supabase/tap/supabase

# O con npm
npm install -g supabase
```

---

## 1. Clonar el repositorio

```bash
git clone https://github.com/tu-organizacion/open-daycare.git
cd open-daycare
```

---

## 2. Instalar dependencias

```bash
npm install
```

---

## 3. Configurar variables de entorno

La aplicación lee las variables de entorno desde `.env.local` (gitignorado, no se sube). Copia el ejemplo y rellena los valores:

```bash
cp .env.local.example .env.local
```

Edita `.env.local` con los valores de tu proyecto de Supabase:

```env
# Contraseña de la base de datos local (solo para `supabase db push`, etc.)
SUPABASE_DB_PASSWORD=tu_password_de_la_db_local

# URL y clave pública de tu proyecto de Supabase (obténlas en el Dashboard)
# https://supabase.com/dashboard/project/
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_tu_clave_publica

# URL de la aplicación (desarrollo)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Clave de Resend para envío de correos (opcional en desarrollo local)
# https://resend.com/api-keys
RESEND_API_KEY=re_tu_clave_de_resend
```

> ⚠️ **Nunca subas `.env.local` ni archivos `.env*` con secretos reales a git.** Solo se trackea `.env.template` (con placeholders). Nunca expongas la `service_role` ni la clave secreta en el frontend; usa únicamente claves publicables (`NEXT_PUBLIC_*`).

---

## 4. Levantar el proyecto localmente

Inicia el servidor de desarrollo con Turbopack:

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

La página se recarga automáticamente al editar los archivos. Los scripts disponibles son:

```bash
npm run dev    # servidor de desarrollo (Turbopack, puerto 3000)
npm run build  # build de producción
npm start      # sirve el build de producción
npm run lint   # linter de todo el repositorio (eslint flat config)
npx tsc --noEmit   # typecheck de TypeScript
npx next typegen   # regenera los tipos de rutas de Next.js (.next/types)
```

---

## Autenticación con el CLI de Supabase (login + MCP)

Este equipo usa el **MCP de Supabase** (`https://mcp.supabase.com/mcp`) para que los agentes y los desarrolladores interactúen con el proyecto de Supabase (BD, Auth, Edge Functions, Storage, Realtime, migraciones, logs) desde el editor. El MCP requiere autenticación OAuth 2.1 o un personal access token scoped.

### Paso a paso para autenticar tu equipo

#### 1. Inicia sesión con el CLI de Supabase

Desde la raíz del proyecto, ejecuta:

```bash
supabase login
```

Esto abrirá una ventana del navegador para autorizar el CLI contra tu cuenta de Supabase. Tras iniciar sesión, el CLI guarda un **access token** localmente (en `~/.supabase/credentials/` o similar, según tu SO) que usará para comandos como `supabase db push`, `supabase db pull`, `supabase migration new`, etc.

Verifica que la sesión esté activa:

```bash
supabase projects list
```

#### 2. Configura el personal access token para el MCP de Supabase

El MCP de Supabase se autentica con un **personal access token** scoped (variable de entorno `SUPABASE_ACCESS_TOKEN`). Genera el token en tu panel de Supabase:

1. Ve a [Supabase Dashboard → Settings → Access Tokens](https://app.supabase.com/account/tokens) (o la sección de tokens personales de tu organización).
2. Crea un nuevo token con los alcances necesarios para el proyecto (lectura/escritura de BD, migraciones, logs, etc.).
3. Copia el valor del token.

Agrega la variable de entorno al entorno donde se ejecuta el MCP (por ejemplo, en tu `.env.local` del agente o en la configuración de tu editor/opencode):

```env
SUPABASE_ACCESS_TOKEN=tu_personal_access_token_de_supabase
```

> 🔐 Trata `SUPABASE_ACCESS_TOKEN` como un secreto: no lo subas a git ni lo compartas en canales públicos.

#### 3. Verifica que el MCP puede acceder al proyecto

Una vez configurado el token, autentica el equipo con el MCP de Supabase ejecutando desde la raíz del proyecto:

```bash
opencode mcp auth supabase
```

Este comando valida que el MCP puede operar sobre el proyecto remoto (ejecutar migraciones, consultar logs, inspeccionar tablas, etc.) sin que necesites pasar credenciales en cada comando.

### Flujo típico de trabajo con Supabase en este proyecto

1. **Autenticar CLI:** `supabase login`
2. **Crear una migración** cuando cambies el esquema (tablas, columnas, enums, RLS, triggers, seed):

   ```bash
   supabase migration new nombre_de_la_migracion
   ```

   Esto genera un archivo en `supabase/migrations/`. Escríbelo en SQL imperativo (nunca uses esquemas declarativos en `supabase/schemas/` para cambios de esquema).

3. **Aplicar migraciones localmente** (iterar con `supabase db query`, no `apply_migration` para cambiar esquema local):

   ```bash
   supabase start          # levanta la pila local de Supabase (API, DB, Studio, etc.)
   supabase db reset       # aplica migraciones y seed en la base de datos local
   ```

4. **Subir migraciones al proyecto remoto:**

   ```bash
   supabase db push        # requiere SUPABASE_DB_PASSWORD para la BD remota
   ```

5. **Traer cambios del remoto a local:**

   ```bash
   supabase db pull <nombre> --local --yes
   ```

6. **Revisar salud y seguridad antes de commitear:**

   ```bash
   supabase db advisors            # recomendaciones de la base de datos
   supabase migration list --local # listar migraciones aplicadas localmente
   ```

> 🔒 Reglas clave de Supabase del proyecto:
> - Habilita RLS en toda tabla expuesta (`public` por defecto).
> - Nunca uses `user_metadata` para autorización (usa `app_metadata`).
> - `auth.role()` está deprecado; usa `TO authenticated` + predicado de propiedad en `USING`.
> - `SECURITY DEFINER` salta RLS; prefiere `SECURITY INVOKER`.
> - Nunca expongas `service_role` ni secret key en clientes públicos.

---

## Comandos útiles de Supabase

```bash
supabase login                         # iniciar sesión (OAuth en el navegador)
supabase projects list                 # listar proyectos accesibles
supabase start                         # levantar pila local de Supabase
supabase stop                          # detener pila local
supabase db reset                      # reiniciar DB local con migraciones + seed
supabase db push                       # subir migraciones al proyecto remoto
supabase db pull <nombre> --local --yes # traer esquema del remoto a local
supabase migration new <nombre>        # crear nueva migración imperativa
supabase migration list --local        # listar migraciones locales
supabase db advisors                   # revisar salud y seguridad de la BD
supabase gen keys typescript --local   # generar tipos de TypeScript para la BD local
```

---

## Comandos de Next.js

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Servidor de desarrollo con Turbopack en `:3000`. Reescribe el bloque gestionado de `AGENTS.md`. |
| `npm run build` | Build de producción. |
| `npm start` | Sirve el build de producción. |
| `npm run lint` | ESLint sobre todo el repositorio (flat config, sin `--fix` ni argumentos de archivo). Un solo archivo: `npx eslint app/page.tsx`. |
| `npx tsc --noEmit` | Typecheck de TypeScript. No hay script `typecheck`. |
| `npx next typegen` | Regenera `.next/types` tras añadir/renombrar rutas. |

Particularidades de la configuración (`next.config.ts`):
- `cacheComponents: true` + `partialPrefetching: true`: modelo PPR/`use cache`. La obtención de datos es dinámica por defecto; el shell estático prerenderiza y las partes dinámicas se streaman, así que lecturas async no cacheadas necesitan límites de Suspense o un límite `use cache`.
- Solo runtime Node (sin export de segmento `runtime`).
- Tailwind v4 cableado mediante regla de Turbopack (`@tailwindcss/turbopack`) en `next.config.ts`. No hay `postcss.config.*` ni `tailwind.config.*`; los tokens del tema viven en `app/globals.css` (`@import "tailwindcss"` + `@theme inline`).
- `experimental.agentFeedback: true`: si encuentras bugs o fricción reales de Next.js, ejecuta `npx --no-install next internal agent-feedback-instructions` una vez antes del reporte final.
- `@/*` mapea a la raíz del repositorio (no hay `src/`). `next-env.d.ts` es generado y gitignorado.

---

## Estructura del proyecto

```
open-daycare/
├── app/                  # App Router de Next.js (páginas, layout, globals.css)
├── public/               # Assets estáticos
├── references/           # Prototipos de diseño (.dc.html) y capturas (.png)
├── specs/                # Especificaciones de UI/componentes/flujos (en español)
│   └── database/         # Especificaciones de esquema de Supabase (tablas, enums, RLS, triggers, seed)
├── supabase/             # Configuración y migraciones de Supabase
│   ├── config.toml
│   └── migrations/       # Migraciones imperativas SQL
├── utils/supabase/       # Clientes de Supabase (server, client, middleware)
├── .env.local.example    # Ejemplo de variables de entorno (no commitear secretos)
├── .env.template         # Plantilla con placeholders (trackeada en git)
├── next.config.ts        # Configuración de Next.js
├── opencode.json         # Configuración de OpenCode y MCPs
├── AGENTS.md             # Notas y reglas del proyecto para agentes
└── package.json
```

Clientes de Supabase creados:
- `utils/supabase/server.ts` — `createClient(cookieStore)` para Server Components (`cookies()` de `next/headers`).
- `utils/supabase/client.ts` — `createClient()` para Client Components (`createBrowserClient`).
- `utils/supabase/middleware.ts` — `createClient(request)` para el middleware de sesión.
- `middleware.ts` (raíz) — middleware de Next.js que refresca las cookies de sesión en cada request.

---

## Convenciones de código

- Identificadores de código (nombres de funciones, variables, componentes, etc.) en **inglés**.
- Copy de interfaz, mensajes, specs y commits en **español**.
- No edites dentro del bloque gestionado de `AGENTS.md` (marcadores `<!-- BEGIN:nextjs-agent-rules -->` / `<!-- END:nextjs-agent-rules -->`); `next dev` lo reemplaza con su bloque canónico.
- Los specs y reportes del agente verificador están en español.
- Los screenshots de Playwright se guardan en `.playwright-mcp/` (gitignorado).

---

## Desplegar

La forma más sencilla de desplegar esta app Next.js es mediante [Vercel](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme), los creadores de Next.js.

Consulta la [documentación de despliegue de Next.js](https://nextjs.org/docs/app/building-your-application/deploying) para más detalles.

Recuerda configurar las mismas variables de entorno (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `RESEND_API_KEY`, etc.) en el proveedor de despliegue y nunca subir secretos al repositorio.
