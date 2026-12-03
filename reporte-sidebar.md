# Reporte de revisión — `app/_components/sidebar.tsx`

**Proyecto:** open-daycare (Next.js 16.4.3, App Router, React 19, Tailwind v4)
**Archivo revisado:** `app/_components/sidebar.tsx` (151 líneas)
**Habilidad aplicada:** `react-best-practices` (7 categorías con prefijos)
**Idioma:** copy de UI en español; identificadores de código en inglés (convención del proyecto)

---

## Metodología

Se revisó el componente línea por línea contra cada una de las 7 categorías de reglas definidas en `.agents/skills/react-best-practices/references/`. Para cada categoría se indica:
- `✅ CUMPLE`, `❌ NO CUMPLE` o `⚠️ PARCIAL / N/A`
- Observación concreta con números de línea
- Si no cumple: ejemplo INCORRECTO (código actual del componente) y ejemplo CORRECTO (adaptado a este componente)
- Regla/categoría específica

---

## 1. directive-app-router — Directivas de App Router (`'use client'` / `'use server'` / PPR)

**Impacto: CRÍTICO**  
**Veredicto: ⚠️ PARCIAL**

### Observación

La directiva `'use client'` en la línea 1 **sí está justificada**: el componente usa `usePathname` (línea 42, solo navegador), `useState`/`useEffect` (líneas 45-66), y un cliente de Supabase de navegador (`createBrowserClient`, importado en la línea 8). No es un caso de `'use client'` puesto "demasiado arriba" en el árbol (ver ejemplo incorrecto de la regla): el Sidebar es un componente de hoja con interactividad real (logout, botón de publicación, navegación activa), por lo que ubicar la frontera aquí es correcto.

**El problema crítico no es la directiva en sí, sino el cliente de Supabase creado a nivel de módulo (línea 35):**

```ts
// app/_components/sidebar.tsx, línea 35
const supabase = createClient();
```

`createClient()` de `@/utils/supabase/client` invoca `createBrowserClient` de `@supabase/ssr`. Este módulo se evalúa tanto en el servidor (durante el SSR del HTML inicial) como en el cliente (durante la hidratación). Crear el cliente fuera del componente, a nivel de módulo, provoca:

1. **Estado compartido entre requests/usuarios en el servidor:** una misma instancia del cliente puede vivir en el módulo compartido entre sesiones, lo que mezcla cookies y sesiones de distintos usuarios.
2. **Violación de la frontera cliente/servidor:** `createBrowserClient` está diseñado para el navegador; instanciarlo durante el SSR del servidor es incorrecto y puede lanzar errores o leer cookies del servidor en lugar del cliente.
3. **Falta de reactividad a cookies del request:** el patrón del proyecto (`utils/supabase/server.ts`) pasa `cookies()` por request para Server Components; el cliente de navegador debe crearse por instancia de componente/hook, no como singleton de módulo.

La convención del proyecto (ver notas del proyecto) establece:

> Uso en Client Component: `import { createClient } from '@/utils/supabase/client'` → `const supabase = createClient()`

…lo que implica crear el cliente **dentro** del componente o de un hook, no a nivel de módulo.

### Ejemplo INCORRECTO (actual, líneas 34-36)

```tsx
// app/_components/sidebar.tsx
// Cliente de Supabase para el navegador: se usa para leer la sesión real.
const supabase = createClient();  // ❌ nivel de módulo: estado compartido, SSR problemático
```

### Ejemplo CORRECTO (adaptado a este componente)

```tsx
// app/_components/sidebar.tsx  (refactorizado)
// El cliente se crea dentro del hook personalizado, nunca a nivel de módulo.
// Véase la sección "Versión refactorizada completa" más abajo.
```

**Regla/categoría:** `directive-app-router` — `'use client'` solo donde se necesita; no filtrar estado/cliente de cliente a módulo compartido ni al servidor.

---

## 2. comp-one-responsibility — Un componente, una responsabilidad

**Impacto: CRÍTICO**  
**Veredicto: ❌ NO CUMPLE**

### Observación

El `Sidebar` es un componente "cajón de sastre" que asume al menos cinco responsabilidades distintas (líneas 37-151):

1. **Branding / logo** (líneas 80-92): renderiza el nombre "OpenDayCare" y el nombre de la sala (`room.name`).
2. **Navegación** (líneas 103-126): renderiza `navItems` y calcula el estado `active` según `pathname`.
3. **Acción de publicación** (líneas 94-101): botón "Nueva publicación" que llama a `onNuevaPublicacion`.
4. **Autenticación / sesión** (líneas 45-66, 68-72): lee la sesión de Supabase, deriva `displayName`, `displayInitial`, `displayRole`.
5. **Logout** (líneas 74-76, 139-146): llama a la Server Action `logout()`.

Según la regla, un componente debe hacer una sola cosa y tener una sola razón para cambiar. Separar la lógica de presentación de la lógica de datos (auth) permite probar el sidebar sin depender de Supabase y reutilizar las piezas de navegación y perfil por separado.

### Ejemplo INCORRECTO (actual, líneas 37-151)

```tsx
export function Sidebar({ onNuevaPublicacion }: { onNuevaPublicacion?: () => void }) {
  const pathname = usePathname();
  const isKids = pathname.startsWith("/kids");

  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [sessionRole, setSessionRole] = useState<string | null>(null);

  useEffect(() => {   // lógica de auth mezclada con presentación
    const cargarSesion = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const email = session?.user?.email ?? null;
      setSessionEmail(email);
      setSessionRole(email ? "Staff" : null);
    };
    cargarSesion();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const email = session?.user?.email ?? null;
        setSessionEmail(email);
        setSessionRole(email ? "Staff" : null);
      },
    );
    return () => subscription.unsubscribe();
  }, []);

  const displayName = sessionEmail ?? currentUser.name;
  const displayInitial = sessionEmail
    ? sessionEmail.charAt(0).toUpperCase()
    : currentUser.initial;
  const displayRole = sessionRole ?? currentUser.role;

  async function handleLogout() { await logout(); }

  return (
    <aside>  // branding + nav + botón publicar + perfil + logout todo junto
      ...
    </aside>
  );
}
```

### Ejemplo CORRECTO (adaptado a este componente)

El `Sidebar` se reduce a un componente de presentación que recibe `user` y los callbacks como props. La navegación y el perfil se extraen en subcomponentes propios (`SidebarNav`, `SidebarUser`). La lógica de auth vive en un hook personalizado (`useAuthSession`), no dentro del componente de presentación.

Véase la **Versión refactorizada completa** al final de este reporte para el código completo.

**Regla/categoría:** `comp-one-responsibility` — separar presentación de datos; un componente, una razón para cambiar.

---

## 3. hook-rules — Reglas de los Hooks y lógica reutilizable

**Impacto: CRÍTICO**  
**Veredicto: ✅ CUMPLE**

### Observación

No se violan las reglas de los Hooks: `usePathname`, `useState` y `useEffect` se invocan siempre al **nivel superior** del componente `Sidebar` (líneas 42, 45, 46, 48), nunca dentro de bucles, condiciones ni funciones anidadas. El orden de llamada es estable entre renders.

**Recomendación (no es incumplimiento):** la lógica de sesión (líneas 45-66) es candidata a extraerse en un hook personalizado `useAuthSession()` para evitar duplicarla si otro componente necesita la sesión, tal como sugiere la regla ("Extrae lógica repetida en Hooks personalizados"). Esto se aplica en la versión refactorizada.

**Regla/categoría:** `hook-rules` — se respetan las reglas de los Hooks.

---

## 4. fx-not-needed — `useEffect` solo para sincronización externa

**Impacto: ALTO-MEDIO**  
**Veredicto: ⚠️ PARCIAL**

### Observación

El `useEffect` (líneas 48-66) hace dos cosas:

1. **`supabase.auth.getSession()`** para obtener la sesión inicial (línea 51). Esto **no necesita** `useEffect`: es una lectura de datos que debería venir del servidor (Server Component) pasada como prop, o al menos no disparar un segundo render con estado nulo → lleno. Provoca un "flash" de sesión vacía en el primer render.
2. **`supabase.auth.onAuthStateChange(...)`** (línea 58). Esto **sí es un uso válido** de `useEffect`: suscribirse a un sistema externo (cambio de estado de auth) con función de limpieza `subscription.unsubscribe()` (línea 65), que es exactamente el caso que la regla menciona como correcto ("Suscribirse a un sistema externo… devuelve una función de limpieza").

El problema es mezclar la carga inicial (`getSession`, derivación de estado) con la suscripción legítima. El array de dependencias `[]` es correcto para una suscripción de por vida, pero la función async `cargarSesion` definida dentro del efecto es frágil si el componente se desmonta antes de que resuelva (aunque aquí no hay race condition grave porque solo hace `setState`).

### Ejemplo INCORRECTO (actual, líneas 48-66)

```tsx
useEffect(() => {
  const cargarSesion = async () => {  // ❌ lectura inicial que no necesita useEffect
    const { data: { session } } = await supabase.auth.getSession();
    const email = session?.user?.email ?? null;
    setSessionEmail(email);
    setSessionRole(email ? "Staff" : null);
  };
  cargarSesion();

  const { data: { subscription } } = supabase.auth.onAuthStateChange(
    (_event, session) => {  // ✅ suscripción válida, pero mezclada con lo anterior
      const email = session?.user?.email ?? null;
      setSessionEmail(email);
      setSessionRole(email ? "Staff" : null);
    },
  );
  return () => subscription.unsubscribe();
}, []);
```

### Ejemplo CORRECTO (adaptado a este componente)

La sesión inicial viene del servidor como prop (`user`). El `useEffect` solo se conserva para la suscripción a cambios de auth, y vive en un hook dedicado:

```tsx
// app/_hooks/use-auth-session.ts  (nuevo hook, ver versión refactorizada)
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';

export function useAuthSession() {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();  // creado dentro del hook, no a nivel de módulo

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setEmail(session?.user?.email ?? null);
      },
    );
    return () => subscription.unsubscribe();
  }, []);

  return email;
}
```

**Regla/categoría:** `fx-not-needed` — `getSession()` como carga inicial no necesita `useEffect`; `onAuthStateChange` sí es válido, pero debe aislarse en un hook.

---

## 5. state-lift-carefully — Estado en el lugar más bajo, evitar estado duplicado

**Impacto: ALTO**  
**Veredicto: ❌ NO CUMPLE**

### Observación (dos problemas)

**Problema A — Estado duplicado / dos fuentes de verdad (líneas 45-46, 68-72):**

```tsx
const [sessionEmail, setSessionEmail] = useState<string | null>(null);   // línea 45
const [sessionRole, setSessionRole] = useState<string | null>(null);     // línea 46
```

Ya existe `currentUser` importado de `@/app/_data/feed` (línea 7) con `name`, `initial` y `role`. El componente ignora `currentUser` cuando hay sesión de Supabase y usa `sessionEmail`/`sessionRole` en su lugar:

```tsx
const displayName = sessionEmail ?? currentUser.name;         // línea 68
const displayInitial = sessionEmail                            // líneas 69-71
  ? sessionEmail.charAt(0).toUpperCase()
  : currentUser.initial;
const displayRole = sessionRole ?? currentUser.role;           // línea 72
```

Esto crea **dos fuentes de verdad** para el mismo dato (sesión de Supabase vs. `currentUser` estático), lo que la regla `state-` prohíbe explícitamente ("evitar estado duplicado/sincronizado"). Además, `sessionRole` se hardcodea al string `"Staff"` (líneas 54 y 62) sin que venga de Supabase, por lo que el rol mostrado es inventado, no real.

**Problema B — Estado de sesión no pertenece a un componente de presentación.** La sesión es datos del usuario autenticado; debería obtenerse una vez (servidor o hook global) y pasarse hacia abajo, no gestionarse como estado local del Sidebar.

### Ejemplo INCORRECTO (actual, líneas 45-46 y 68-72)

```tsx
const [sessionEmail, setSessionEmail] = useState<string | null>(null);
const [sessionRole, setSessionRole] = useState<string | null>(null);
// ...
setSessionRole(email ? "Staff" : null);   // ❌ rol hardcodeado, no es el rol real

const displayName = sessionEmail ?? currentUser.name;
const displayRole = sessionRole ?? currentUser.role;   // ❌ dos fuentes de verdad
```

### Ejemplo CORRECTO (adaptado a este componente)

```tsx
// El Sidebar recibe el usuario ya resuelto; no duplica estado.
interface SidebarProps {
  user: { email: string | null; name: string; initial: string; role: string };
  onNuevaPublicacion?: () => void;
  onLogout?: () => void;
}

export function Sidebar({ user, onNuevaPublicacion, onLogout }: SidebarProps) {
  const displayName = user.name ?? currentUser.name;
  const displayInitial = user.initial ?? currentUser.initial;
  const displayRole = user.role ?? currentUser.role;
  // ...
}
```

**Regla/categoría:** `state-lift-carefully` — no mantener estado duplicado (`sessionEmail/sessionRole` vs `currentUser`); rol hardcodeado `"Staff"`.

---

## 6. perf-memoization — Rendimiento y memoización

**Impacto: MEDIO**  
**Veredicto: ✅ CUMPLE (N/A en la práctica)**

### Observación

No hay memoización prematura innecesaria:

- `navItems` (líneas 19-24) es un array constante a nivel de módulo; no cambia, no necesita `useMemo`.
- `navItemStyles` (línea 26) es una string constante.
- `navStateStyles` (líneas 29-32) es un objeto constante a nivel de módulo.
- `handleLogout` (líneas 74-76) es una función estable dentro del componente y no se pasa a hijos memoizados, por lo que no necesita `useCallback`.
- `onNuevaPublicacion` se consume directamente en el mismo componente (`onClick={onNuevaPublicacion}`, línea 96), no se pasa a un hijo memoizado.

No hay componentes definidos dentro del render (evitando la trampa de `jsx-stable-keys`), ni cálculos costosos que justifiquen `useMemo`. Aplicar `useMemo`/`useCallback`/`React.memo` aquí sería memoización prematura sin beneficio, que la regla desaconseja.

**Regla/categoría:** `perf-memoization` — no se aplica memoización innecesaria; se cumple por omisión correcta.

---

## 7. jsx-stable-keys — Keys estables y patrones JSX

**Impacto: MEDIO**  
**Veredicto: ⚠️ PARCIAL**

### Observación

**Key de lista:** En la línea 114 se usa `key={label}` sobre `navItems`:

```tsx
{navItems.map(({ label, href, icon: Icon }) => {
  // ...
  return (
    <Link key={label} href={href} ...>  // ⚠️ key acoplada al texto visible
```

`label` es único y estable dentro de esta lista estática de 4 ítems que nunca se reordena ni filtra, por lo que no se activa el problema clásico del índice como key. **Sin embargo**, acoplar la key al texto visible es frágil: si el label cambia (ej. internacionalización), React trata al ítem como distinto y puede perder estado o animaciones. La clave más estable sería `href` (que es la identidad real de la ruta) o un `id` dedicado.

**Funciones inline en JSX:** No hay funciones arrow definidas inline en el JSX (como `onClick={() => ...}`); se pasan referencias directas (`onClick={onNuevaPublicacion}`, `onClick={handleLogout}`), lo cual está bien. La clase dinámica `className={\`${navItemStyles} ${active ? ... : ...}\`}` es una expresión, no una función nueva por render.

### Ejemplo INCORRECTO (actual, línea 114)

```tsx
<Link key={label} href={href} ...>   // ⚠️ key acoplada al texto visible "label"
```

### Ejemplo CORRECTO (adaptado a este componente)

```tsx
<Link key={href} href={href} ...>   // ✅ href es la identidad estable de la ruta
```

**Regla/categoría:** `jsx-stable-keys` — key estable y predecible (`href` en lugar de `label`); sin funciones anidadas ni componentes definidos dentro del render.

---

## Conteo de hallazgos por categoría

| # | Categoría | Impacto | Veredicto | Hallazgos |
|---|-----------|---------|-----------|-----------|
| 1 | `directive-app-router` | CRÍTICO | ⚠️ PARCIAL | 1 (cliente Supabase a nivel de módulo) |
| 2 | `comp-one-responsibility` | CRÍTICO | ❌ NO CUMPLE | 1 (componente cajón de sastre) |
| 3 | `hook-rules` | CRÍTICO | ✅ CUMPLE | 0 |
| 4 | `fx-not-needed` | ALTO-MEDIO | ⚠️ PARCIAL | 1 (`getSession()` en `useEffect` innecesario) |
| 5 | `state-lift-carefully` | ALTO | ❌ NO CUMPLE | 2 (estado duplicado + rol hardcodeado) |
| 6 | `perf-memoization` | MEDIO | ✅ CUMPLE / N/A | 0 |
| 7 | `jsx-stable-keys` | MEDIO | ⚠️ PARCIAL | 1 (`key={label}` acoplado al texto) |

**Total: 6 hallazgos** (2 críticos sin cumplir, 2 parciales críticos/alto-medio, 1 parcial medio).

---

## Los 3 hallazgos más críticos (prioridad CRÍTICO primero)

### 1. `directive-app-router` — Cliente de Supabase a nivel de módulo (línea 35)

**Por qué es el más crítico:** `const supabase = createClient()` fuera del componente crea una instancia compartida en el módulo que se evalúa tanto en el servidor (SSR) como en el cliente. Puede filtrar cookies/sesiones entre distintos usuarios en el servidor y viola la frontera cliente/servidor de Next.js 16.

**Corrección:** Crear el cliente dentro de un hook personalizado (`useAuthSession`) o dentro del componente, nunca a nivel de módulo. Véase la versión refactorizada.

---

### 2. `comp-one-responsibility` — Componente "cajón de sastre" (líneas 37-151)

**Por qué es crítico:** El `Sidebar` mezcla branding, navegación, botón de publicación, lectura de sesión de Supabase, derivación de perfil y logout en un solo componente. Es difícil de probar, reutilizar y mantener; cualquier cambio en auth obliga a tocar el componente de presentación.

**Corrección:** Separar en `Sidebar` (presentación), `SidebarNav` (navegación), `SidebarUser` (perfil) y mover la lógica de auth a `useAuthSession`. El `Sidebar` recibe `user` y callbacks como props.

---

### 3. `state-lift-carefully` — Estado duplicado y rol hardcodeado (líneas 45-46, 54, 62, 68-72)

**Por qué es crítico:** `sessionEmail`/`sessionRole` duplican la información de `currentUser` (dos fuentes de verdad), y `sessionRole` se asigna al literal `"Staff"` sin leer el rol real de Supabase, mostrando datos incorrectos al usuario.

**Corrección:** Eliminar el estado local de sesión; recibir el usuario resuelto como prop (`user`) y usar `currentUser` solo como fallback.

---

## Versión refactorizada completa del componente

A continuación se entrega el código refactorizado aplicando **todas** las correcciones anteriores. Se compone de tres partes:

1. `app/_hooks/use-auth-session.ts` (nuevo) — hook de auth, cliente de Supabase dentro del hook, sin `getSession()` en efecto.
2. `app/_components/sidebar.tsx` (refactorizado) — `Sidebar` puro de presentación + `SidebarNav` + `SidebarUser`.
3. Ejemplo de uso desde una página/layout (Server Component) que resuelve la sesión y la pasa al cliente.

### 1. Nuevo hook: `app/_hooks/use-auth-session.ts`

```ts
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';

export type AuthSession = {
  email: string | null;
} | null;

/**
 * Hook dedicado a la sesión de Supabase.
 * - El cliente se crea DENTRO del hook (nunca a nivel de módulo),
 *   evitando estado compartido entre requests en el servidor.
 * - useEffect solo se usa para la suscripción a onAuthStateChange
 *   (sincronización externa válida), con limpieza unsubscribe().
 * - La sesión inicial debe venir del servidor como prop; este hook
 *   solo reacciona a cambios de auth en el cliente.
 */
export function useAuthSession(): AuthSession {
  const [session, setSession] = useState<AuthSession>(null);

  useEffect(() => {
    const supabase = createClient();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession({ email: session?.user?.email ?? null });
      },
    );

    return () => subscription.unsubscribe();
  }, []);

  return session;
}
```

### 2. Componente refactorizado: `app/_components/sidebar.tsx`

```tsx
'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/_actions/logout";
import { currentUser, room } from "@/app/_data/feed";
import {
  BellIcon,
  ChildrenIcon,
  HomeIcon,
  LogoutIcon,
  PlusIcon,
  SunIcon,
  UserIcon,
} from "@/app/_components/icons";

/** Usuario ya resuelto (viene del servidor o del hook de auth). */
export type SidebarUser = {
  email: string | null;
  name: string;
  initial: string;
  role: string;
};

export interface SidebarProps {
  user: SidebarUser;
  onNuevaPublicacion?: () => void;
  onLogout?: () => void;
}

/* ------------------------------------------------------------------ */
/*  Datos estáticos de navegación (nivel de módulo, inmutables)        */
/* ------------------------------------------------------------------ */

const navItems = [
  { label: "Feed", href: "/", icon: HomeIcon },
  { label: "Niños", href: "/kids", icon: ChildrenIcon },
  { label: "Avisos", href: "#", icon: BellIcon },
  { label: "Mi cuenta", href: "#", icon: UserIcon },
] as const;

const navItemStyles =
  "flex items-center gap-3 rounded-xl px-3 py-[11px] text-[14.5px]";

const navStateStyles = {
  active: "bg-coral-soft text-coral-deep font-extrabold",
  inactive: "bg-transparent text-[#6e6359] font-semibold",
};

/* ------------------------------------------------------------------ */
/*  SidebarNav — responsabilidad: navegación activa                   */
/* ------------------------------------------------------------------ */

function SidebarNav({ pathname }: { pathname: string }) {
  const isKids = pathname.startsWith("/kids");

  return (
    <nav className="flex flex-1 flex-col gap-1">
      {navItems.map(({ label, href, icon: Icon }) => {
        let active = false;
        if (label === "Feed") {
          active = pathname === "/";
        } else if (label === "Niños") {
          active = isKids;
        }

        return (
          <Link
            key={href}                              // ✅ key estable (href, no label)
            href={href}
            aria-current={active ? "page" : undefined}
            className={`${navItemStyles} ${
              active ? navStateStyles.active : navStateStyles.inactive
            }`}
          >
            <Icon />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/*  SidebarUser — responsabilidad: perfil y logout                    */
/* ------------------------------------------------------------------ */

function SidebarUser({
  user,
  onLogout,
}: {
  user: SidebarUser;
  onLogout?: () => void;
}) {
  const displayName = user.name ?? currentUser.name;
  const displayInitial = user.initial ?? currentUser.initial;
  const displayRole = user.role ?? currentUser.role;

  async function handleLogout() {
    if (onLogout) {
      await onLogout();
    } else {
      await logout();
    }
  }

  return (
    <div className="mt-[10px] border-t border-line pt-[14px]">
      <div className="flex items-center gap-[11px] px-2 py-1.5">
        <span
          className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full bg-[#F2937A] font-display text-[16px] font-semibold text-white"
        >
          {displayInitial}
        </span>
        <div className="min-w-0 flex-1">
          <div
            className="text-[14px] font-extrabold text-ink truncate"
            title={displayName}
          >
            {displayName}
          </div>
          <div className="text-[12px] text-muted-2">{displayRole}</div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title="Cerrar sesión"
          className="flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-cream text-muted"
        >
          <LogoutIcon />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sidebar — presentación (una sola responsabilidad)                 */
/* ------------------------------------------------------------------ */

export function Sidebar({
  user,
  onNuevaPublicacion,
  onLogout,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 flex h-screen w-[248px] flex-none flex-col border-r border-line bg-surface px-4 py-6">
      {/* Branding / logo */}
      <Link href="#" className="flex items-center gap-[11px] px-2 pt-1 pb-[22px]">
        <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-xl bg-[linear-gradient(155deg,#F8C3A8,#F2937A)] text-white">
          <SunIcon />
        </span>
        <span>
          <span className="block font-display text-[17px] font-semibold leading-none text-ink">
            OpenDayCare
          </span>
          <span className="mt-0.5 block text-[11.5px] text-muted-2">
            {room.name}
          </span>
        </span>
      </Link>

      {/* Acción: nueva publicación */}
      <button
        type="button"
        onClick={onNuevaPublicacion}
        className="mb-[18px] flex w-full items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] p-3 text-[14.5px] font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(238,129,100,0.75)] disabled:opacity-60 disabled:pointer-events-none"
      >
        <PlusIcon />
        Nueva publicación
      </button>

      {/* Navegación */}
      <SidebarNav pathname={pathname} />

      {/* Perfil de usuario */}
      <SidebarUser user={user} onLogout={onLogout} />
    </aside>
  );
}
```

### 3. Ejemplo de uso (Server Component que resuelve la sesión)

Como la sesión inicial ahora viene del servidor, el componente que renderiza `<Sidebar />` resuelve el usuario una vez y lo pasa como prop:

```tsx
// Ejemplo: app/layout.tsx o una página (Server Component)
import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";
import { Sidebar } from "@/app/_components/sidebar";
import { currentUser } from "@/app/_data/feed";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: { session } } = await supabase.auth.getSession();

  const user = session?.user
    ? {
        email: session.user.email ?? null,
        name: session.user.user_metadata?.name ?? currentUser.name,
        initial: (session.user.email ?? "").charAt(0).toUpperCase() ?? currentUser.initial,
        role: session.user.user_metadata?.role ?? currentUser.role,
      }
    : {
        email: null,
        name: currentUser.name,
        initial: currentUser.initial,
        role: currentUser.role,
      };

  return (
    <html lang="es">
      <body>
        <Sidebar
          user={user}
          onNuevaPublicacion={() => { /* … */ }}
          onLogout={() => { /* redirect /login manejado por la action logout */ }}
        />
        {children}
      </body>
    </html>
  );
}
```

*(El `onLogout` puede omitirse; `SidebarUser` llama a la Server Action `logout()` por defecto, que ya hace `redirect("/login").`)*

---

## Resumen ejecutivo

| Métrica | Valor |
|---|---|
| Hallazgos totales | 6 |
| ✅ CUMPLE | 2 (`hook-rules`, `perf-memoization`) |
| ⚠️ PARCIAL | 3 (`directive-app-router`, `fx-not-needed`, `jsx-stable-keys`) |
| ❌ NO CUMPLE | 2 (`comp-one-responsibility`, `state-lift-carefully`) |
| Hallazgos CRÍTICO sin cumplir | 2 |
| Archivo generado | `reporte-sidebar.md` |

Los 3 problemas a corregir con mayor prioridad son:
1. Mover el cliente de Supabase fuera del nivel de módulo (`directive-app-router`).
2. Separar el `Sidebar` en componentes de una sola responsabilidad (`comp-one-responsibility`).
3. Eliminar el estado duplicado de sesión y el rol hardcodeado `"Staff"` (`state-lift-carefully`).

La versión refactorizada incluida arriba aplica estas tres correcciones además de usar `key={href}`, confinar `useEffect` a la suscripción de auth válida, y recibir el usuario resuelto como prop en lugar de leerlo dentro del componente.