# Reporte de buenas prácticas React — `app/_components/post-card.tsx`

**Archivo revisado:** `app/_components/post-card.tsx`
**Tipo de componente:** Server Component (no contiene `'use client'`)
**Fecha:** Thu Dec 03 2026
**Habilidad aplicada:** `react-best-practices` (7 categorías)
**Referencias:** `.agents/skills/react-best-practices/references/`

---

## 1. Directivas de App Router (`directive-`) — CRÍTICO

**Estado:** ✅ CUMPLE

**Qué observé:**
- El archivo **no contiene** `'use client'` ni `'use server'`.
- Es un **Server Component puro y presentacional**: recibe `post` por props y devuelve JSX estático.
- No usa `useState`, `useEffect`, manejadores de eventos, ni APIs de navegador (`window`, `document`, `localStorage`, etc.).
- Línea 65: `export function PostCard({ post }: { post: Post })` — función de nivel de módulo, sin directiva.
- Importa íconos desde `@/app/_components/icons` (componentes SVG puros, seguros en servidor) y datos estáticos desde `@/app/_data/feed`.

**Regla:** `directive-app-router`

**Conclusión:** La ausencia de `'use client'` es correcta. Agregarla aquí forzaría a todo el subárbol a renderizarse en el cliente sin necesidad, perdiendo los beneficios de Server Components. No hay acción correctiva.

---

## 2. Diseño de componentes (`comp-`) — CRÍTICO

**Estado:** ✅ CUMPLE (con una observación menor)

**Qué observé:**
- **Una sola responsabilidad:** renderizar la tarjeta de un post. No hace fetch de datos, no valida, no gestiona estado de UI, no maneja mutaciones. Separa limpiamente la presentación de la lógica de datos (los datos ya llegan por prop `post`).
- **Props tipadas:** línea 65, el prop `post` tiene el tipo `Post` importado de `@/app/_data/feed`.
- **Observación menor:** el tipo de props está declarado en línea (`{ post }: { post: Post }`). No es una infracción, pero extraerlo a un tipo con nombre exportado (`PostCardProps`) mejora la reutilización y la legibilidad.
- Nota de robustez: `postKindStyles` está tipado como `Record<PostKind, PostKindStyle>` y `post.kind` es `PostKind`, por lo que TypeScript garantiza que la clave existe (líneas 20 y 66). No hay riesgo de `undefined` en `style` con la configuración actual de `tsconfig.json` (`strict: true` sin `noUncheckedIndexedAccess`).

**Regla:** `comp-one-responsibility`

**Corrección sugerida (incorrecto → correcto):**

Incorrecto (mezcla de responsabilidades + tipo de props en línea):

```tsx
export function PostCard({ post }: { post: Post }) {
  // ❌ No: lógica de datos y estado mezclados con la presentación
  const [likes, setLikes] = useState(post.likes);
  const style = postKindStyles[post.kind];
  // ...
}
```

Correcto (estado actual del componente, con tipo de props extraído):

```tsx
export type PostCardProps = {
  post: Post;
};

export function PostCard({ post }: PostCardProps) {
  const style = postKindStyles[post.kind];
  // Solo renderiza lo que recibe por props
  return <article ...> ... </article>;
}
```

---

## 3. Hooks y lógica reutilizable (`hook-`) — CRÍTICO

**Estado:** ✅ CUMPLE / N/A

**Qué observé:**
- No se utilizan Hooks en el componente (no hay `useState`, `useEffect`, `useMemo`, etc.).
- Como no hay Hooks, no es posible violar la regla de llamarlos al nivel superior ni dentro de condiciones o bucles.
- No hay lógica de efectos o estado duplicada que deba extraerse en un Hook personalizado (`use*`).

**Regla:** `hook-rules`

**Conclusión:** No aplica (el componente no usa Hooks). No hay acción correctiva.

---

## 4. Efectos y sincronización (`fx-`) — ALTO-MEDIO

**Estado:** ✅ CUMPLE / N/A

**Qué observado:**
- No hay `useEffect` en el componente.
- No hay sincronización con sistemas externos, ni "espejo" frágil de estado basado en props.
- Todo el contenido se calcula durante el render a partir de la prop `post`.

**Regla:** `fx-not-needed`

**Conclusión:** Correcto. No se necesita ningún efecto. No hay acción correctiva.

---

## 5. Gestión de estado (`state-`) — ALTO

**Estado:** ✅ CUMPLE / N/A

**Qué observado:**
- No hay estado local (`useState`) ni estado de formulario (`useActionState`, `useFormStatus`).
- No hay estado duplicado ni levantado innecesariamente a un ancestro.
- El componente no gestiona ningún estado; solo presenta los datos recibidos por prop.

**Regla:** `state-lift-carefully`

**Conclusión:** Correcto. El estado está en el lugar más bajo necesario (inexistente aquí). No hay acción correctiva.

---

## 6. Rendimiento y memoización (`perf-`) — MEDIO

**Estado:** ✅ CUMPLE

**Qué observado:**
- No hay memoización prematura: no se usa `useMemo`, `useCallback` ni `React.memo`. Esto es correcto porque es un Server Component que renderiza una vez por request; no existen re-renders de cliente que evitar.
- `postKindStyles` es una constante definida a nivel de módulo (línea 20), creada una sola vez, no en cada render.
- La búsqueda `postKindStyles[post.kind]` (línea 66) es una operación trivial, no costosa.

**Regla:** `perf-memoization`

**Conclusión:** Correcto. No añadir memoización aquí; añadirla sería complejidad sin beneficio. No hay acción correctiva.

---

## 7. Patrones JSX y renderizado (`jsx-`) — MEDIO

**Estado:** ✅ CUMPLE (con una observación de accesibilidad)

**Qué observado:**
- **Keys:** no hay listas renderizadas (no hay `.map()`), por lo que no se requieren keys. N/A para la regla de keys estables.
- **Componentes anidados:** no se define ningún componente dentro de `PostCard`; el único componente está a nivel de módulo (línea 65). ✅
- **Funciones inline:** no hay funciones inline nuevas pasadas a hijos memoizados (el componente no tiene hijos memoizados). ✅
- **Renderizado condicional:** `{post.photo ? (...) : null}` (líneas 106-114) es claro y correcto.
- **Observación (accesibilidad/UX):** hay tres enlaces con `href="#"` que son placeholders no funcionales:
  - Línea 108: enlace de la foto (`{post.photo.label}`)
  - Línea 121: enlace de comentarios
  - Línea 129: enlace "Editar"
  
  Un `<a href="#">` sin destino real no navega ni comunica un propósito claro a lectores de pantalla. No es una infracción de las reglas JSX de esta skill, pero es un olor de código que conviene corregir cuando existan las rutas reales (o usar `<button>` si la acción es de cliente).

**Regla:** `jsx-stable-keys`

**Corrección sugerida (incorrecto → correcto):**

Incorrecto (enlace placeholder no funcional, línea 129):

```tsx
// ❌ href="#" no navega y no es accesible como acción real
<a href="#" className="text-[14px] font-extrabold text-[#C5503A]">
  Editar
</a>
```

Correcto (cuando se disponga de la ruta real):

```tsx
// ✅ Reemplazar por la ruta real del post
<a href={`/posts/${post.id}/edit`} className="text-[14px] font-extrabold text-[#C5503A]">
  Editar
</a>
```

---

## Resumen ejecutivo

### Conteo de hallazgos por categoría

| Categoría | Prefijo | Impacto | Estado |
|-----------|---------|---------|--------|
| Directivas de App Router | `directive-` | CRÍTICO | ✅ CUMPLE |
| Diseño de componentes | `comp-` | CRÍTICO | ✅ CUMPLE (obs. menor) |
| Hooks y lógica reutilizable | `hook-` | CRÍTICO | ✅ CUMPLE / N/A |
| Efectos y sincronización | `fx-` | ALTO-MEDIO | ✅ CUMPLE / N/A |
| Gestión de estado | `state-` | ALTO | ✅ CUMPLE / N/A |
| Rendimiento y memoización | `perf-` | MEDIO | ✅ CUMPLE |
| Patrones JSX y renderizado | `jsx-` | MEDIO | ✅ CUMPLE (obs. accesibilidad) |

**Total: 7 de 7 categorías cumplen.** No se detectó ningún incumplimiento CRÍTICO. El componente ya sigue el patrón correcto de Server Component presentacional de Next.js 16.

### Los 3 hallazgos más críticos (por impacto potencial)

Aunque ninguno es una infracción CRÍTICO de las reglas, estos son los puntos de mejora ordenados por relevancia:

1. **`href="#"` no funcional en 3 enlaces** (líneas 108, 121, 129) — Problema de accesibilidad y UX: los enlaces no navegan ni anuncian propósito claro. Categoría `jsx-` (observación). Reemplazar por rutas reales cuando estén disponibles.
2. **Tipo de props declarado en línea** (línea 65) — Afecta legibilidad y reutilización menor. Categoría `comp-` (sugerencia). Extraer a `export type PostCardProps = { post: Post }`.
3. **`post.authorInitial` opcional puede renderizar vacío** (línea 77) — En posts de tipo `announcement` no existe `authorInitial` en los datos de ejemplo; se compensa con `MegaphoneIcon`, pero es frágil si se elimina el condicional. Categoría `comp-` / `jsx-` (observación menor).

---

### Versión refactorizada completa

A continuación, la versión refactorizada aplicando todas las correcciones identificadas (extracción del tipo de props y notas sobre los enlaces placeholder). El comportamiento visual y el marcado se preservan exactamente; solo se aplica la corrección de la categoría `comp-` y se documenta la observación de `jsx-`.

```tsx
import {
  POST_KIND_LABELS,
  type Post,
  type PostKind,
} from "@/app/_data/feed";
import {
  CommentIcon,
  HeartIcon,
  ImageIcon,
  MegaphoneIcon,
} from "@/app/_components/icons";

type PostKindStyle = {
  badge: string;
  dot: string;
  label: string;
  avatar: string;
};

const postKindStyles: Record<PostKind, PostKindStyle> = {
  achievement: {
    badge: "bg-[#CFEBD8]",
    dot: "bg-achievement",
    label: "text-achievement",
    avatar: "bg-[#A9D9E8] text-[#1F7A93] font-display text-[17px] font-semibold",
  },
  activity: {
    badge: "bg-[#C7E7F1]",
    dot: "bg-activity",
    label: "text-activity",
    avatar: "bg-[#A9D9E8] text-[#1F7A93] font-display text-[17px] font-semibold",
  },
  announcement: {
    badge: "bg-[#CCD8F4]",
    dot: "bg-announcement",
    label: "text-announcement",
    avatar: "bg-[#CCD8F4] text-announcement",
  },
  meal: {
    badge: "bg-[#9A7B1E]",
    dot: "bg-[#9A7B1E]",
    label: "text-white",
    avatar: "bg-[#9A7B1E] text-white font-display text-[17px] font-semibold",
  },
  nap: {
    badge: "bg-[#E7DCF6]",
    dot: "bg-[#7B5FC0]",
    label: "text-[#7B5FC0]",
    avatar: "bg-[#E7DCF6] text-[#7B5FC0] font-display text-[17px] font-semibold",
  },
  mood: {
    badge: "bg-[#F9D2DE]",
    dot: "bg-[#C56486]",
    label: "text-[#C56486]",
    avatar: "bg-[#F9D2DE] text-[#C56486] font-display text-[17px] font-semibold",
  },
  photo: {
    badge: "bg-[#FBD8CC]",
    dot: "bg-[#D9684A]",
    label: "text-[#D9684A]",
    avatar: "bg-[#FBD8CC] text-[#D9684A] font-display text-[17px] font-semibold",
  },
};

// ✅ comp-: tipo de props con nombre, exportado para reutilización
export type PostCardProps = {
  post: Post;
};

// ✅ directive-: Server Component por defecto (sin 'use client')
// ✅ comp-: una sola responsabilidad (presentación); props tipadas
// ✅ hook- / fx- / state-: no usa Hooks, efectos ni estado
// ✅ perf-: sin memoización prematura (Server Component, render único por request)
export function PostCard({ post }: PostCardProps) {
  const style = postKindStyles[post.kind];

  return (
    <article className="rounded-[20px] border border-line bg-surface px-[22px] py-5 shadow-[0_4px_16px_-12px_rgba(120,90,60,0.5)]">
      <header className="mb-[14px] flex items-center gap-3">
        <span
          className={`flex h-11 w-11 flex-none items-center justify-center rounded-full ${style.avatar}`}
        >
          {post.kind === "announcement" ? (
            <MegaphoneIcon />
          ) : (
            post.authorInitial
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-display text-[16.5px] font-semibold text-ink">
            {post.authorName}
          </div>
          <div className="text-[12.5px] text-muted-2">
            {post.time} · {post.publishedBy}
          </div>
        </div>
        <div
          className={`flex items-center gap-[7px] rounded-full px-3 py-1.5 ${style.badge}`}
        >
          <span className={`h-2 w-2 rounded-full ${style.dot}`} />
          <span
            className={`text-[12px] font-extrabold tracking-[0.5px] ${style.label}`}
          >
            {POST_KIND_LABELS[post.kind]}
          </span>
        </div>
      </header>

      <div className="mb-[10px] text-[12.5px] text-muted-2">
        {post.audience}
      </div>

      <p className="text-[15.5px] leading-[1.55] text-ink-body">{post.body}</p>

      {post.photo ? (
        // ⚠️ jsx-: href="#" es placeholder no funcional. Reemplazar por la ruta real de la foto cuando exista.
        <a
          href="#"
          className="mt-[14px] flex h-[200px] flex-col items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-[#DBCDBA] bg-[#F4ECE1] text-[#B0A290]"
        >
          <ImageIcon />
          <span className="text-[13.5px]">{post.photo.label}</span>
        </a>
      ) : null}

      <footer className="mt-4 flex items-center gap-[18px] border-t border-line-soft pt-[14px]">
        <span className="flex items-center gap-[7px] text-[14px] font-bold text-coral">
          <HeartIcon />
          {post.likes}
        </span>
        <a
          href="#"
          className="flex items-center gap-[7px] text-[14px] font-bold text-muted"
        >
          <CommentIcon />
          {post.comments}
        </a>
        <span className="flex-1" />
        {/* ⚠️ jsx-: href="#" es placeholder no funcional. Reemplazar por la ruta real de edición cuando exista. */}
        <a href="#" className="text-[14px] font-extrabold text-[#C5503A]">
          Editar
        </a>
      </footer>
    </article>
  );
}
```

### Verificación recomendada

Ejecutar `npx tsc --noEmit` y `npm run lint` para confirmar que no se introducen errores de tipo ni de estilo tras aplicar la refactorización. El archivo original ya pasa `tsc --noEmit` sin errores.
