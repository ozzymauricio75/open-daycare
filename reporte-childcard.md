# Reporte de revisión — `app/_components/child-card.tsx`

**Autor:** revisión experta React 19 / Next.js 16 App Router  
**Habilidad aplicada:** `react-best-practices` (7 categorías con prefijos `directive-`, `comp-`, `hook-`, `fx-`, `state-`, `perf-`, `jsx-`)  
**Archivo revisado:** `/Users/mauriciooidor/Documents/OpenCode/06-open-daycare/app/_components/child-card.tsx` (41 líneas)  
**Referencias leídas:** todos los `.md` de `.agents/skills/react-best-practices/references/`  
**Idioma del reporte:** español (identificadores de código en inglés; copy de UI en español, según convención del proyecto)

---

## 1. Componente bajo revisión

`ChildCard` es un **Server Component** (no tiene `'use client'`). Renderiza una tarjeta de niño con avatar, nombre, edad, texto de padres vinculados y un badge o ícono de chevron. Está tipado con `Kid` y recibe `href` para el enlace.

```tsx
import Link from "next/link";
import type { Kid } from "@/app/_data/kids";
import { padresSubtitle } from "@/app/_data/kids";
import { ProfileAvatar } from "@/app/_components/profile-avatar";
import { ChevronIcon } from "@/app/_components/icons";

export function ChildCard({ kid, href }: { kid: Kid; href: string }) {
  const padresText = padresSubtitle(kid.padresVinculados); // (línea 8)

  return (
    <Link
      href={href}
      className="kid flex items-center gap-[14px] min-w-0 rounded-[18px] border border-line bg-surface p-4 shadow-[0_4px_14px_-12px_rgba(120,90,60,0.5)] transition-all duration-150 hover:border-[#F2A78E] hover:-translate-y-[2px]"
    >
      <ProfileAvatar kid={kid} size={48} />
      <div className="flex-1 min-w-0">
        <div className="font-display text-[16px] font-semibold text-ink">
          {kid.nombre}
        </div>
        <div className="text-[13px] text-muted-2">
          {kid.edad} años · {padresText}
        </div>
      </div>
      {kid.badge ? (
        <span
          className="flex-none text-[11px] font-extrabold"
          style={{
            padding: "5px 9px",
            borderRadius: "999px",
            backgroundColor: kid.badge.bg,
            color: kid.badge.textColor,
          }}
        >
          {kid.badge.text}
        </span>
      ) : (
        <ChevronIcon className="text-[#cbb89f]" />
      )}
    </Link>
  );
>
```

Contexto relevante:
- `padresSubtitle` (línea 248 de `app/_data/kids.ts`) es una función pura que devuelve copy en español ("sin padres vinculados", "1 padre vinculado", "2 padres vinculados").
- `ChildCard` se usa en `app/kids/page.tsx:325` con `key={kid.id}` (clave estable ✅).
- `ProfileAvatar` y `ChevronIcon` no tienen `'use client'`, por lo que son seguros de importar desde un Server Component.

---

## 2. Evaluación por categoría

### 1. `directive-` — Directivas de App Router (CRÍTICO)

**Veredicto: ✅ CUMPLE**

**Qué observé:**
- No tiene `'use client'`: es un Server Component por defecto, lo cual es correcto porque solo renderiza props y no usa estado ni interactividad de cliente.
- Usa `<Link>` de `next/link`, válido en Server Components (Next.js 16).
- No usa `'use server'` ni `use cache`; no los necesita.
- Todas las importaciones (`kids.ts`, `profile-avatar.tsx`, `icons.tsx`) son módulos seguros en servidor (ninguno tiene `'use client'`).

No se requiere corrección. El componente respeta la frontera servidor/cliente: se renderiza en el servidor y no fuga estado al cliente.

---

### 2. `comp-` — Diseño de componentes (CRÍTICO)

**Veredicto: ⚠️ PARCIAL**

**Qué Observé:**
- **Cumple en lo principal:** una sola responsabilidad visual (tarjeta de niño). No hace fetch, validación ni maneja estado de UI.
- **No cumple parcialmente — derivación de datos dentro del render (línea 8):**
  ```tsx
  const padresText = padresSubtitle(kid.padresVinculados);
  ```
  El componente de presentación calcula un dato derivado (`padresSubtitle`) en el cuerpo del componente. Según la regla: *"Separa la lógica de presentación de la lógica de datos"*. Esta derivación debería vivir en el llamador (página) y recibirse como prop.
- **No cumple parcialmente — estilos en línea acoplados a la estructura (líneas 27-32):**
  ```tsx
  style={{
    padding: "5px 9px",
    borderRadius: "999px",
    backgroundColor: kid.badge.bg,
    color: kid.badge.textColor,
  }}
  ```
  El objeto `style` en línea mezcla datos dinámicos (`kid.badge.bg`, `kid.badge.textColor`) con la estructura JSX. La responsabilidad de "etiqueta/badge" no está separada del resto de la tarjeta.

**Ejemplo INCORRECTO (actual, líneas 7-38):**

```tsx
export function ChildCard({ kid, href }: { kid: Kid; href: string }) {
  const padresText = padresSubtitle(kid.padresVinculados); // lógica de datos en presentación

  return (
    <Link href={href} className="...">
      <ProfileAvatar kid={kid} size={48} />
      <div className="flex-1 min-w-0">
        <div className="font-display text-[16px] font-semibold text-ink">
          {kid.nombre}
        </div>
        <div className="text-[13px] text-muted-2">
          {kid.edad} años · {padresText}
        </div>
      </div>
      {kid.badge ? (
        <span className="flex-none text-[11px] font-extrabold" style={{ ... }}> // estilos acoplados
          {kid.badge.text}
        </span>
      ) : (
        <ChevronIcon className="text-[#cbb89f]" />
      )}
    </Link>
  );
}
```

**Ejemplo CORRECTO (adaptado a este componente):**

```tsx
import Link from "next/link";
import type { Kid } from "@/app/_data/kids";
import { padresSubtitle } from "@/app/_data/kids";
import { ProfileAvatar } from "@/app/_components/profile-avatar";
import { ChevronIcon } from "@/app/_components/icons";

/**
 * ChildBadge — una sola responsabilidad: renderizar la etiqueta de estado del niño.
 * Los colores vienen de datos, por eso solo aquí se usan estilos en línea dinámicos,
 * aislados del resto de la tarjeta.
 */
function ChildBadge({ badge }: { badge: NonNullable<Kid["badge"]> }) {
  return (
    <span
      className="flex-none text-[11px] font-extrabold"
      style={{
        padding: "5px 9px",
        borderRadius: "999px",
        backgroundColor: badge.bg,
        color: badge.textColor,
      }}
    >
      {badge.text}
    </span>
  );
}

export function ChildCard({
  kid,
  href,
  padresText,
}: {
  kid: Kid;
  href: string;
  /**
   * Texto de padres vinculados (ej. "2 padres vinculados").
   * Se recibe como prop para separar la lógica de datos de la presentación.
   * El llamador (página) lo computa con padresSubtitle(kid.padresVinculados).
   */
  padresText: string;
}) {
  return (
    <Link
      href={href}
      className="kid flex items-center gap-[14px] min-w-0 rounded-[18px] border border-line bg-surface p-4 shadow-[0_4px_14px_-12px_rgba(120,90,60,0.5)] transition-all duration-150 hover:border-[#F2A78E] hover:-translate-y-[2px]"
    >
      <ProfileAvatar kid={kid} size={48} />
      <div className="flex-1 min-w-0">
        <div className="font-display text-[16px] font-semibold text-ink">
          {kid.nombre}
        </div>
        <div className="text-[13px] text-muted-2">
          {kid.edad} años · {padresText}
        </div>
      </div>
      {kid.badge ? (
        <ChildBadge badge={kid.badge} />
      ) : (
        <ChevronIcon className="text-[#cbb89f]" />
      )}
    </Link>
  );
}
```

**Llamador actualizado (`app/kids/page.tsx`):**

```tsx
import { padresSubtitle } from "@/app/_data/kids";
// ...
{kids.map((kid) => (
  <ChildCard
    key={kid.id}
    kid={kid}
    href={`/kids/${kid.slug}`}
    padresText={padresSubtitle(kid.padresVinculados)}
  />
))}
```

**Regla/categoría:** `comp-one-responsibility` (CRÍTICO).

---

### 3. `hook-` — Hooks y lógica reutilizable (CRÍTICO)

**Veredicto: ✅ CUMPLE**

**Qué Observé:**
- No se usa ningún Hook (`useState`, `useEffect`, etc.), por lo que no hay riesgo de violar las reglas de los Hooks (llamadas dentro de condiciones, bucles o funciones anidadas).
- No hay lógica repetida que justifique extraer un Hook personalizado (`use*`).

No se requiere corrección.

**Regla/categoría:** `hook-rules` (CRÍTICO).

---

### 4. `fx-` — Efectos y sincronización (ALTO-MEDIO)

**Veredicto: ✅ CUMPLE / N/A**

**Qué Observé:**
- No hay `useEffect` en el componente.
- No hay sincronización con sistemas externos (WebSocket, `addEventListener`, `setInterval`, analytics), por lo que no aplica *"You Might Not Need an Effect"*.
- No hay "espejo" frágil de estado con props.

No se requiere corrección.

**Regla/categoría:** `fx-not-needed` (ALTO-MEDIO).

---

### 5. `state-` — Gestión de estado (ALTO)

**Veredicto: ✅ CUMPLE / N/A**

**Qué Observé:**
- No hay `useState` ni estado levantado a un ancestro.
- No hay formulario, por lo que no aplica `useActionState` / `useFormStatus` de React 19.
- El estado de UI (abierto/cerrado, pending, error) no está presente ni necesario.

No se requiere corrección.

**Regla/categoría:** `state-lift-carefully` (ALTO).

---

### 6. `perf-` — Rendimiento y memoización (MEDIO)

**Veredicto: ✅ CUMPLE**

**Qué Observé:**
- No hay `useMemo`, `useCallback` ni `React.memo` prematuros. Esto es **correcto**: es un Server Component que renderiza una vez por request; envolverlo en memoización añadiría complejidad sin beneficio, tal como advierte la regla (*"No envuelvas todo en useMemo/useCallback/React.memo por defecto"*).
- Nota menor: el objeto `style` en línea se recrea en cada render, pero es insignificante en un Server Component y desaparece al extraer `ChildBadge` (ver `comp-`).

No se requiere corrección.

**Regla/categoría:** `perf-memoization` (MEDIO).

---

### 7. `jsx-` — Patrones JSX y renderizado (MEDIO)

**Veredicto: ✅ CUMPLE / N/A**

**Qué Observé:**
- No hay listas renderizadas dentro del componente, por lo que no aplica la regla de keys. En el llamador (`page.tsx:326`) la clave es estable: `key={kid.id}` ✅.
- No hay componentes definidos dentro de otros componentes (evita recrear subcomponentes en cada render).
- El condicional `{kid.badge ? <Badge /> : <ChevronIcon />}` es claro y predecible.

No se requiere corrección.

**Regla/categoría:** `jsx-stable-keys` (MEDIO).

---

## 3. Resumen ejecutivo

### Conteo de hallazgos por categoría

| Categoría | Prefijo | Impacto | Veredicto | Acción requerida |
|---|---|---|---|---|
| Directivas de App Router | `directive-` | CRÍTICO | ✅ CUMPLE | No |
| Diseño de componentes | `comp-` | CRÍTICO | ⚠️ PARCIAL | **Sí** |
| Hooks y lógica reutilizable | `hook-` | CRÍTICO | ✅ CUMPLE | No |
| Efectos y sincronización | `fx-` | ALTO-MEDIO | ✅ CUMPLE / N/A | No |
| Gestión de estado | `state-` | ALTO | ✅ CUMPLE / N/A | No |
| Rendimiento y memoización | `perf-` | MEDIO | ✅ CUMPLE | No |
| Patrones JSX y renderizado | `jsx-` | MEDIO | ✅ CUMPLE / N/A | No |

**Totales:** 7 categorías evaluadas · 6 cumplen (4 de ellas son N/A por no aplicar) · 1 parcial que requiere corrección (`comp-one-responsibility`) con dos manifestaciones: derivación de datos en el render (línea 8) y estilos en línea acoplados (líneas 27-32).

### Los 3 hallazgos más críticos (prioridad CRÍTICO primero)

1. **`comp-one-responsibility` — CRÍTICO — ⚠️ PARCIAL (requiere corrección).**
   Línea 8: `padresSubtitle(kid.padresVinculados)` calcula datos derivados dentro de un componente de presentación, mezclando lógica de datos con render. Además, líneas 27-32 acoplan estilos dinámicos del badge con la estructura JSX. Separar en `ChildBadge` y recibir `padresText` como prop (computado en la página).

2. **`comp-one-responsibility` — CRÍTICO — ⚠️ PARCIAL (misma categoría, manifestación secundaria).**
   Objeto `style` en línea (líneas 27-32) que incrusta `backgroundColor`/`color` de `kid.badge` directamente en el JSX de la tarjeta. Extraer a subcomponente `ChildBadge` propio.

3. **`directive-` — CRÍTICO — ✅ CUMPLE (verificación positiva, sin acción).**
   Componente Server sin `'use client'`, usa `<Link>` válido en servidor y solo importa módulos seguros en servidor. Correcto; no hay fuga de estado al cliente.

### Versión refactorizada completa (aplicando todas las correcciones)

**`app/_components/child-card.tsx`:**

```tsx
import Link from "next/link";
import type { Kid } from "@/app/_data/kids";
import { padresSubtitle } from "@/app/_data/kids";
import { ProfileAvatar } from "@/app/_components/profile-avatar";
import { ChevronIcon } from "@/app/_components/icons";

/**
 * ChildBadge — una sola responsabilidad: renderizar la etiqueta de estado del niño.
 * Los colores vienen de datos (kid.badge), por eso solo aquí se usan estilos en
 * línea dinámicos, aislados del resto de la tarjeta.
 */
function ChildBadge({ badge }: { badge: NonNullable<Kid["badge"]> }) {
  return (
    <span
      className="flex-none text-[11px] font-extrabold"
      style={{
        padding: "5px 9px",
        borderRadius: "999px",
        backgroundColor: badge.bg,
        color: badge.textColor,
      }}
    >
      {badge.text}
    </span>
  );
}

export function ChildCard({
  kid,
  href,
  padresText,
}: {
  kid: Kid;
  href: string;
  /**
   * Texto de padres vinculados (ej. "2 padres vinculados").
   * Se recibe como prop para separar la lógica de datos de la presentación.
   * El llamador (página) lo computa con padresSubtitle(kid.padresVinculados).
   */
  padresText: string;
}) {
  return (
    <Link
      href={href}
      className="kid flex items-center gap-[14px] min-w-0 rounded-[18px] border border-line bg-surface p-4 shadow-[0_4px_14px_-12px_rgba(120,90,60,0.5)] transition-all duration-150 hover:border-[#F2A78E] hover:-translate-y-[2px]"
    >
      <ProfileAvatar kid={kid} size={48} />
      <div className="flex-1 min-w-0">
        <div className="font-display text-[16px] font-semibold text-ink">
          {kid.nombre}
        </div>
        <div className="text-[13px] text-muted-2">
          {kid.edad} años · {padresText}
        </div>
      </div>
      {kid.badge ? (
        <ChildBadge badge={kid.badge} />
      ) : (
        <ChevronIcon className="text-[#cbb89f]" />
      )}
    </Link>
  );
}
```

**`app/kids/page.tsx` (llamador, ajuste necesario):**

```tsx
import { padresSubtitle } from "@/app/_data/kids";
// ...
{kids.map((kid) => (
  <ChildCard
    key={kid.id}
    kid={kid}
    href={`/kids/${kid.slug}`}
    padresText={padresSubtitle(kid.padresVinculados)}
  />
))}
```

### Notas finales
- El copy visible se mantiene en español ("años", "padres vinculados") vía `padresSubtitle`, respetando la convención del proyecto (identificadores en inglés, copy de UI en español).
- Las categorías `hook-`, `fx-`, `state-`, `perf-` y `jsx-` no requieren cambios: el componente es simple, sin estado, efectos, hooks ni listas, y como Server Component no se beneficia de memoización de cliente.
- Tras aplicar el refactor, se recomienda ejecutar `npm run lint`, `npx tsc --noEmit` y `npm run build` para validar que no hay errores nuevos.
