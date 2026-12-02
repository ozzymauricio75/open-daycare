# SPEC 06 — Autenticación real con Supabase y protección de rutas

> **Estado:** Implementado
> **Depende de:** SPEC 02 (pantallas `/login` y `/activar-cuenta`), SPEC 07 (tabla `users`)
> **Fecha:** 2026-11-30
> **Objetivo:** Implementar inicio de sesión y cierre de sesión reales de email y contraseña contra Supabase Auth y proteger las rutas de la aplicación con Proxy de Next.js 16, redirigiendo a no autenticados a `/login` y a autenticados al home `/`.

## Por qué existe esta spec

Las pantallas de `/login` y `/activar-cuenta` (spec 02) ya existen pero son estáticas con datos mock: no hay sesión real, ni login, ni logout, ni protección de rutas. La tabla `users` (spec 07) ya modela perfiles vinculados a `auth.users`. Esta spec conecta el frontend con Supabase Auth de verdad y cierra el acceso a las rutas internas.

## Alcance

**In:**

- Conexión real de `/login` a Supabase Auth (`signInWithPassword`, email + contraseña).
- Cierre de sesión (`signOut`) funcional con botón de logout.
- Protección de rutas en `proxy.ts` de Next.js 16: las rutas que no sean públicas requieren sesión.
- Rutas públicas: `/login` y `/activar-cuenta`.
- Rutas protegidas: el resto, incluido `/` (home), `/kids`, feed y cualquier otra ruta de la app.
- Redirecciones: no autenticado que entra a una ruta protegida → `/login`; autenticado que entra a `/login` o `/activar-cuenta` → `/`.
- Estados de UI: indicador de carga mientras se resuelve la sesión y mensaje de error en español si las credenciales fallan.
- Copy visible al usuario en español; identificadores de código en inglés.
- Verificación: `npm run lint`, `npx tsc --noEmit`, `npm run build` limpios; verificación visual opcional con Playwright a 924×540 en `.playwright-mcp/`.

**Fuera de alcance (para specs futuras):**

- Registro de nuevas cuentas (signup) y el trigger `AFTER INSERT` en `auth.users` para autocrear perfiles en `users` (queda para un spec de onboarding).
- Restablecimiento de contraseña ("¿Olvidaste tu contraseña?").
- OAuth / proveedores sociales.
- MFA.
- Responsive móvil, dark mode, tests automatizados.

## Modelo de datos

Esta spec **no introduce nuevas tablas ni columnas**. Reusa:

- `auth.users` de Supabase Auth (email, password_hash, sesión).
- Tabla `users` (spec 07) como perfil de aplicación, con `id` FK → `auth.users(id)`.

Dependencia abierta: el staff de prueba `ozzymauricio75@gmail.com` (spec 07) está en la tabla `users` pero **no se confirma que exista en `auth.users`**, por lo que hoy no podría hacer login real. Se documenta como riesgo (ver más abajo).

## Plan de implementación

Cada paso deja el sistema funcional y commitable por separado.

1. **Acción de servidor de login.** Crear `app/_actions/login.ts` (Server Action) que reciba `email` y `password`, use `createClient` del servidor (`utils/supabase/server.ts`) y llame `supabase.auth.signInWithPassword({ email, password })`. Devuelve `{ error }` para mostrar mensaje en español. Prueba: `npx tsc --noEmit` limpio.
2. **Acción de servidor de logout.** Crear `app/_actions/logout.ts` (Server Action) que use el cliente de servidor y llame `supabase.auth.signOut()`, limpiando cookies de sesión. Prueba: `npx tsc --noEmit` limpio.
3. **Conectar `/login` al login real.** Modificar `app/login/page.tsx` (o un Client Component del form) para llamar a la acción de login al enviar el form, mostrar estado de carga y mensaje de error en español ("Credenciales inválidas. Intentá de nuevo."). Mantener copy literal del prototipo y enlace a `/activar-cuenta`. Prueba: renderiza en `npm run dev`.
4. **Agregar logout en la app.** Agregar un botón/enlace "Cerrar sesión" accesible desde el layout o sidebar que llame a la acción de logout y redirija a `/login`. Prueba: hace logout y redirige.
5. **Proteger rutas en `proxy.ts` (Next.js 16).** Crear `proxy.ts` en la raíz del proyecto (o migrar `middleware.ts` a `proxy.ts` con el codemod `npx @next/codemod@canary middleware-to-proxy .`). Importar `createClient` desde `@/utils/supabase/middleware`, crear el cliente de servidor con `createClient(request)`, resolver la sesión con `supabase.auth.getUser()`, y aplicar redirects:
   - No autenticado + ruta protegida → redirect a `/login`
   - Autenticado + ruta pública (`/login`, `/activar-cuenta`) → redirect a `/`
   Prueba: `npx tsc --noEmit` limpio; navegación manual confirma los redirects.
6. **Ajuste final y limpieza.** Revisar que no quede lógica mock en `/login`, que el copy sea en español y los identificadores en inglés. Prueba: `npm run lint`, `npx tsc --noEmit`, `npm run build` sin errores nuevos.
7. **Verificación visual.** Con `npm run dev`, capturar con Playwright a 924×540 en `.playwright-mcp/` y revisar `/login` con estado de carga/error. Prueba: layout y mensajes coinciden con el diseño.

## Criterios de aceptación

- [ ] `/login` permite iniciar sesión con email y contraseña reales contra Supabase Auth.
- [ ] Credenciales inválidas muestran un mensaje de error en español y no abren sesión.
- [ ] Existe un botón/acción de "Cerrar sesión" que cierra la sesión y redirige a `/login`.
- [ ] Un usuario no autenticado que acceda a `/` (o cualquier ruta protegida) es redirigido a `/login` mediante `proxy.ts`.
- [ ] Un usuario autenticado que acceda a `/login` o `/activar-cuenta` es redirigido a `/`.
- [ ] `/login` y `/activar-cuenta` siguen siendo públicas (no requieren sesión).
- [ ] Mientras se resuelve la sesión se muestra un indicador de carga.
- [ ] `npm run lint` — sin errores nuevos, consola limpia.
- [ ] `npx tsc --noEmit` — tipos limpios.
- [ ] `npm run build` — build de producción exitoso.
- [ ] No se agrega ninguna dependencia nueva a `package.json`.

## Decisiones tomadas y descartadas

- **Sí:** protección de rutas en `proxy.ts` (Next.js 16), no en `middleware.ts`. Context7 confirma que desde Next.js 16 Middleware se renombró a Proxy y la funcionalidad es la misma.
- **Sí:** `proxy.ts` usa `createClient(request)` de `@/utils/supabase/middleware` y `supabase.auth.getUser()` para resolver la sesión, siguiendo el patrón oficial de `@supabase/ssr` (el proxy es el sitio obligado para refrescar la sesión y hacer redirects).
- **Sí:** rutas públicas solo `/login` y `/activar-cuenta`; el resto protegido.
- **Sí:** post-login y post-logout redirigen a `/` y `/login` respectivamente.
- **Sí:** Server Actions para login y logout, usando los clientes existentes en `utils/supabase/` (`server.ts` para servidor).
- **Sí:** no se crea carpeta de rutas `(auth)`; las pantallas se quedan bajo `app/` (consistencia con spec 02).
- **No:** signup / registro de nuevas cuentas en este spec (va en spec de onboarding con trigger de `auth.users`).
- **No:** "¿Olvidaste tu contraseña?", OAuth, MFA, responsive, dark mode, tests.

## Riesgos

| Riesgo | Mitigación |
|--------|------------|
| El staff de prueba `ozzymauricio75@gmail.com` (spec 07) está en `users` pero quizás no exista en `auth.users`, por lo que no puede hacer login real aún. | Verificar que exista un registro en `auth.users` para probar; si no, crear el registro de prueba o dejar el login real para usuarios que sí estén en `auth.users`. Se documenta como dependencia abierta. |
| `proxy.ts` es nuevo en Next.js 16; si el proyecto ya tiene `middleware.ts`, migrar con el codemod oficial o crear `proxy.ts` y quitar `middleware.ts` para evitar conflictos. | Usar `npx @next/codemod@canary middleware-to-proxy .` o crear `proxy.ts` como archivo canónico. |
| PPR / `cacheComponents` + rutas dinámicas requieren Suspense para lecturas async de sesión. | La protección se resuelve en el proxy (servidor, antes del render), por lo no afecta al render de páginas. |

## Qué **no** entra en este spec

- Registro de nuevas cuentas (signup) y trigger `AFTER INSERT` en `auth.users`.
- Restablecimiento de contraseña, OAuth, MFA.
- Responsive móvil, dark mode, tests automatizados.
- Cualquier otra funcionalidad que no sea login real, logout y protección de rutas.

Cada uno de esos puntos, si llega, va en su propia spec.
