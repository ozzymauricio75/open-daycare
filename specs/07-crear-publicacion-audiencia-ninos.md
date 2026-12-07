# SPEC 07 — Crear publicación: audiencia por niño elegido y usuario logueado

> **Estado:** Aprobado
> **Depende de:** SPEC 05 (Modal: Crear publicación), SPEC 09 (Posts: staff publica entradas)
> **Fecha:** 2026-12-06
> **Objetivo:** Que al crear una publicación la sección "PARA" liste todos los niños ya creados (de `app/_data/kids.ts`) para poder elegir a quién va dirigida la publicación, sin quedarse limitada a "Toda la sala"; y confirmar que el header muestre al usuario logueado (`Buenas, <usuario>`) tal como ya lo resuelve `CurrentUserWrapper`.

---

## Por qué existe esta spec

SPEC 05 implementó el modal "Nueva publicación" con una audiencia PARA hardcodeada de solo 3 niños mock (Mateo, Sofía, Benjamín) más el botón "Toda la sala". El usuario necesita poder elegir entre **todos los niños que ya tiene creados**, no solo esos tres, y no quedar obligado a publicar para "toda la sala". Además quiere ver al usuario logueado como quien publica (ya resuelto por `CurrentUserWrapper` → `HomeShell` header: `Buenas, {firstName}`).

SPEC 09 ya preparó la persistencia (`audience_kids text[]` + `audience_all_room boolean` en `posts`), por lo que la selección de niños se guarda en BD sin cambios adicionales en el Server Action.

---

## Alcance

**In:**

- `app/_components/crear-publicacion-modal.tsx`: la sección PARA se construye a partir de `kids` de `app/_data/kids.ts` (todos los niños creados: id, nombre, inicial, colores de avatar), en vez de la lista hardcodeada de 3. Se conserva el botón "Toda la sala" como opción adicional.
- Mantener el comportamiento actual: al elegir un niño se desactiva "Toda la sala" y viceversa; al publicar se envían `audience_kids` y `audience_all_room` al Server Action `createPost`.
- Confirmar/documentar que el header `Buenas, {firstName}` muestra al usuario logueado (viene de `user?.name` resuelto por `CurrentUserWrapper`/`getCurrentUser`; fallback a mock `currentUser.name` solo si no hay sesión).
- Copy visible en español; identificadores de código en inglés.
- `npm run lint`, `npx tsc --noEmit`, `npm run build` sin errores nuevos.

**Fuera de alcance:**

- Traer los niños de Supabase (tabla `children`, spec 08 en Draft / no aplicada); se sigue usando el mock de `kids.ts` hasta que exista un `getKids` real.
- Persistencia, subir fotos, navegar tras publicar, editar/eliminar, comentarios, likes (SPEC 09 y futuras).
- Validación de que al menos se elija un niño o "toda la sala" (queda para spec futura).

---

## Rutas y páginas

| Ruta | Archivo | Descripción |
|------|---------|-------------|
| `/` | `app/page.tsx` | Feed; renderiza `HomeShell` con el usuario logueado y los posts |

## Componentes

| Componente | Cambio |
|------------|--------|
| `crear-publicacion-modal.tsx` | PARA se construye desde `kids` (`app/_data/kids.ts`) en vez de `AUDIENCE` hardcodeado; se conserva "Toda la sala" y la lógica de toggle actual. |

---

## Datos

Se importa `kids` desde `app/_data/kids.ts` y se mapea cada niño a `AudienceMember`:

```ts
import { kids } from "@/app/_data/kids";

const AUDIENCE: AudienceMember[] = kids.map((kid) => ({
  id: kid.id,
  name: kid.nombre,
  initial: kid.inicial,
  avatarBg: kid.colorAvatar.bg,
  avatarFg: kid.colorAvatar.text,
}));
```

Esto expone los 8 niños creados: Mateo, Sofía, Benjamín, Valentina, Tomás, Emma, Lucas y Olivia.

---

## Plan de implementación

1. Modificar `app/_components/crear-publicacion-modal.tsx`:
   - Eliminar el array `AUDIENCE` hardcodeado de 3 niños.
   - Importar `kids` desde `@/app/_data/kids` y construir `AUDIENCE` por `map` sobre `kids`.
   - Mantener `toggleKid`, `toggleAllRoom`, `FormState` (`selectedKids`, `allRoom`) y el envío al Server Action sin cambios.
2. Verificar que el header `Buenas, {firstName}` en `home-shell.tsx` use `user?.name` (usuario logueado) — ya lo hace vía `CurrentUserWrapper`; no requiere cambio de código.
3. `npm run lint`, `npx tsc --noEmit`, `npm run build`.
4. Captura Playwright 924×540 en `.playwright-mcp/` (revisión manual).

---

## Criterios de aceptación

- [ ] La sección PARA del modal lista todos los niños de `kids.ts` (Mateo, Sofía, Benjamín, Valentina, Tomás, Emma, Lucas, Olivia), no solo 3.
- [ ] Al elegir un niño específico se desmarca "Toda la sala"; al elegir "Toda la sala" se limpia la selección individual (comportamiento actual preservado).
- [ ] Al publicar se envían `audience_kids` (IDs de niños elegidos) y `audience_all_room` al Server Action `createPost`.
- [ ] El header del feed muestra `Buenas, <usuario logueado>` (viene de `CurrentUserWrapper` → `user?.name`).
- [ ] Copy en español; identificadores en inglés.
- [ ] `npm run lint`, `npx tsc --noEmit`, `npm run build` sin errores nuevos.

---

## Decisiones tomadas

- **Sí:** usar `kids` de `app/_data/kids.ts` para la audiencia PARA, como ya planteaba SPEC 05 ("botones de selección a partir de kids de app/_data/kids.ts") pero la implementación solo traía 3 hardcodeados.
- **Sí:** conservar "Toda la sala" como botón adicional junto a los niños individuales.
- **Sí:** no tocar `create-post.ts` ni `get-posts.ts`; ya soportan `audience_kids`/`audience_all_room` y `author_name` del usuario logueado.
- **Sí:** el usuario logueado ya se muestra en el header vía `CurrentUserWrapper`; no hay código que cambiar para eso.
- **No:** traer niños de Supabase (no hay `getKids` ni tabla `children` aplicada); se queda con `kids.ts` mock.

---

## Riesgos

| Riesgo | Mitigación |
|--------|------------|
| `kids.ts` es mock; cuando exista `getKids` real habrá que cambiar la fuente de datos | Documentado como fuera de alcance; cambio localizado en el componente |
| Publicar sin elegir ningún niño ni "toda la sala" crea un post sin audiencia efectiva | Queda para spec futura de validación; no bloquea esta entrega |
