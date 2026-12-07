# SPEC 09 — Posts: staff publica entradas con y sin imágenes

> **Estado:** Aprobado
> **Depende de:** SPEC 06 (tabla `daycares`), SPEC 07 (tabla `users`)
> **Fecha:** 2026-12-05
> **Objetivo:** Que los miembros del staff publiquen nuevas entradas en el feed, con o sin imágenes (hasta N por post, con tamaño y formato restringidos), persistidas en Supabase (tabla `posts`, bucket `post-images`), visibles en el feed `/` con carrusel de múltiples imágenes (swipe en móvil) y tiempo relativo ("hace 2 horas", "hace 3 días").

---

## Por qué existe esta spec

El modal "Nueva publicación" (SPEC 05) ya existe como interfaz estática sin persistencia: al pulsar Publicar solo cierra el modal, no guarda nada. Esta spec lo conecta a Supabase de verdad: se crea la tabla `posts`, el bucket de Storage para imágenes, un Server Action que solo staff/admin puede ejecutar, y el feed lee publicaciones reales de la base de datos en lugar del mock de `feed.ts`.

---

## Alcance

**Dentro de alcance:**

- Migración imperativa en `supabase/migrations/`:
  - enum `post_kind` (meal, nap, activity, achievement, mood, photo, announcement)
  - tabla `posts`: id, daycare_id, author_id, kind, body, image_urls text[], audience_kids text[], audience_all_room boolean, created_at, updated_at
  - RLS habilitado en `posts`
  - políticas RLS: staff/admin insertan posts de su guardería; usuarios autenticados leen posts de su guardería
  - bucket de Storage `post-images` (público para lectura, autenticado para escritura)
- Server Action `createPost` en `app/_actions/create-post.ts`:
  - verifica sesión y que el usuario sea staff o admin
  - valida formato de imagen (jpg, png, webp), cantidad máxima y tamaño máximo por imagen
  - sube imágenes a Storage `post-images`
  - inserta fila en `posts`
  - retorna `{ error: string | null }`
- Tipos de DB: agregar tabla `posts` a `utils/supabase/database.types.ts`
- Conectar `CrearPublicacionModal` al Server Action vía `home-shell.tsx`:
  - al publicar, subir imágenes y crear el post
  - mostrar errores de acción en el modal (estilo `kids-add-modal.tsx`)
  - cerrar modal tras éxito, revalidar feed
- Feed lee posts reales de Supabase (reemplaza `feedPosts` mock) en la página de inicio
- Carrusel de múltiples imágenes en `PostCard` para posts con `image_urls` con más de una imagen
- Swipe táctil del carrusel en móvil
- Tiempo relativo en `PostCard` ("hace 2 horas", "hace 3 días", "hace 1 mes") en vez de hora absoluta
- `npm run lint`, `npx tsc --noEmit`, `npm run build` sin errores nuevos
- Captura Playwright 924×540 en `.playwright-mcp/`

**Fuera de alcance (para specs futuras):**

- Página de detalle de publicación (`/posts/[id]`)
- Editar o eliminar publicaciones
- Comentarios y me gusta
- Notificaciones al publicar
- Dark mode, tests automatizados
- Trigger de `auth.users` ni flujo de signup/login real
- Asociación de posts a niños específicos en el feed de padres (queda para `parent_children`)

---

## Modelo de datos

SQL de la migración:

```sql
-- Enum
CREATE TYPE post_kind AS ENUM (
  'meal',
  'nap',
  'activity',
  'achievement',
  'mood',
  'photo',
  'announcement'
);

-- Tabla posts
CREATE TABLE posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  daycare_id uuid NOT NULL REFERENCES daycares(id),
  author_id uuid NOT NULL REFERENCES users(id),
  kind post_kind NOT NULL,
  body text NOT NULL,
  image_urls text[] NOT NULL DEFAULT '{}',
  audience_kids text[] NOT NULL DEFAULT '{}',
  audience_all_room boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Índices
CREATE INDEX idx_posts_daycare_id ON posts(daycare_id);
CREATE INDEX idx_posts_author_id ON posts(author_id);
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);

-- RLS
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

-- Política: staff/admin insertan posts de su propia guardería
CREATE POLICY posts_insert_staff_daycare
  ON posts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
        AND users.role IN ('staff', 'admin')
        AND users.daycare_id = posts.daycare_id
    )
  );

-- Política: usuarios autenticados leen posts de su guardería
CREATE POLICY posts_read_same_daycare
  ON posts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
        AND users.daycare_id = posts.daycare_id
    )
  );

-- Bucket de Storage para imágenes de posts
INSERT INTO storage.buckets (id, name, public)
VALUES ('post-images', 'post-images', true)
ON CONFLICT (id) DO NOTHING;

-- Políticas de Storage
CREATE POLICY "post-images_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'post-images');

CREATE POLICY "post-images_auth_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'post-images');
```

Convenciones:

- Identificadores de esquema en inglés; copy visible en español.
- `image_urls` almacena URLs públicas del bucket `post-images`.
- `audience_kids` almacena IDs de `children` (texto, sin FK real para evitar dependencia de orden de migraciones).
- `kind` usa enum `post_kind` con los mismos valores que `PostKind` en TypeScript (`app/_data/feed.ts`).
- El bucket es `public = true` para que las imágenes sean legibles sin token (padres las ven sin necesidad de auth adicional).
- **Límites de imagen:**
  - Formatos permitidos: `image/jpeg`, `image/png`, `image/webp` (validar en cliente y servidor).
  - Cantidad máxima por post: 5 imágenes.
  - Tamaño máximo por imagen: 5 MB.
  - Rechazar archivos que no cumplan con formato/tamaño/cantidad con mensaje de error en español.

---

## Plan de implementación

1. **Crear la migración:** `supabase migration new 09_posts_staff_crear` y escribir el DDL + RLS + bucket de Storage. Prueba: el archivo SQL es válido.
2. **Aplicar a Supabase remoto** (`supabase db push` o `execute_sql` vía MCP). Prueba: la tabla `posts`, el enum `post_kind`, RLS y el bucket `post-images` existen en el remoto.
3. **Sincronizar local:** `supabase db pull --local --yes` (si hay Docker disponible) y revisar `supabase migration list --local`.
4. **Tipos de DB:** agregar tabla `posts` a `utils/supabase/database.types.ts` (o regenerar con `supabase gen types` tras el pull local). Prueba: `npx tsc --noEmit` limpio.
5. **Server Action `createPost`:** crear `app/_actions/create-post.ts` con verificación de sesión, rol staff/admin, subida de imágenes a Storage e inserción en `posts`. Prueba: `npx tsc --noEmit` limpio.
6. **Conectar el modal:** modificar `app/_components/home-shell.tsx` para que `handlePublishNuevaPublicacion` llame a `createPost` con `FormData` (incluyendo archivos de imagen), muestre errores, cierre el modal tras éxito y revalide el feed. Prueba: clic en Publicar crea el post en Supabase.
7. **Feed desde Supabase:** modificar `app/page.tsx` (o el componente que renderiza el feed) para leer posts reales de Supabase en vez de `feedPosts` mock, mapeando a `Post` para `PostCard`. Prueba: el feed muestra posts de la BD tras publicar.
8. **Carrusel de imágenes en el feed:** `PostCard` renderiza un carrusel cuando `post.image_urls` tiene más de una imagen; con una sola imagen se muestra como hoy. Swipe táctil en móvil. Prueba: se puede navegar entre imágenes del carrusel con swipe y con controles.
9. **Tiempo relativo:** `PostCard` muestra el `created_at` del post como tiempo relativo ("hace 2 horas", "hace 3 días", "hace 1 mes") en vez de la hora absoluta. Prueba: se ve texto relativo en el feed.
8. `npx next typegen`, `npm run lint`, `npx tsc --noEmit`, `npm run build`.
9. Captura Playwright 924×540 en `.playwright-mcp/` y revisión manual contra el diseño de referencia.

Cada paso deja el sistema en estado commitable y funcional.

---

## Criterios de aceptación

- [ ] Existe `supabase/migrations/<timestamp>_create_posts_table.sql` y aplica limpiamente contra Supabase remoto.
- [ ] El enum `post_kind` existe con los valores `meal`, `nap`, `activity`, `achievement`, `mood`, `photo`, `announcement`.
- [ ] La tabla `posts` existe con todas las columnas del modelo de datos.
- [ ] RLS está habilitado en `posts`.
- [ ] Existe política RLS de inserción para staff/admin de la misma guardería.
- [ ] Existe política RLS de lectura para usuarios autenticados de la misma guardería.
- [ ] Existe el bucket de Storage `post-images` con políticas de lectura pública e inserción autenticada.
- [ ] Existe `app/_actions/create-post.ts` con Server Action `createPost`.
- [ ] `createPost` rechaza la publicación si el usuario no es staff ni admin.
- [ ] `createPost` valida formato de imagen (jpg, png, webp), cantidad máxima y tamaño máximo por imagen; rechaza con error en español si no cumplen.
- [ ] `createPost` sube imágenes a Storage `post-images` y guarda sus URLs en `image_urls`.
- [ ] Al publicar desde el modal con imágenes, las imágenes se suben y el post se crea en Supabase.
- [ ] Al publicar desde el modal sin imágenes, el post se crea con `image_urls` vacío.
- [ ] El modal muestra errores de acción (estilo `kids-add-modal.tsx`) y no se cierra si hay error.
- [ ] El feed lee posts reales de Supabase (no solo `feedPosts` mock).
- [ ] `PostCard` muestra carrusel de imágenes cuando el post tiene más de una imagen.
- [ ] El carrusel funciona con swipe táctil en móvil.
- [ ] `PostCard` muestra tiempo relativo ("hace 2 horas", "hace 3 días", "hace 1 mes") en vez de hora absoluta.
- [x] `npm run lint` — sin errores nuevos, consola limpia.
- [x] `npx tsc --noEmit` — tipos limpios.
- [x] `npm run build` — build de producción exitoso.
- [ ] Visual: captura Playwright 924×540 en `.playwright-mcp/` (revisión manual).

---

## Decisiones tomadas y descartadas

- **Sí:** tabla `posts` con `image_urls text[]` (una fila por publicación, array de URLs). Más simple que tabla separada `post_images`.
- **Sí:** bucket `post-images` público para lectura, autenticado para escritura. Las imágenes son públicas (padres las ven sin token adicional).
- **Sí:** solo staff y admin pueden publicar (RLS `WITH CHECK` con `role IN ('staff', 'admin')`).
- **Sí:** audiencia guardada en BD (`audience_kids text[]` + `audience_all_room boolean`) para filtrar el feed por niño en el futuro.
- **Sí:** `kind` como enum `post_kind`, consistente con el patrón de enums del proyecto (`user_role`, `user_status`, `child_status`).
- **Sí:** Server Action recibe `FormData` con archivos `File` para subida a Storage.
- **No:** tabla separada `post_images` (más compleja, no necesaria por ahora).
- **No:** página de detalle, editar/eliminar, comentarios, likes, notificaciones (especs futuras).
- **No:** `parent_children` ni filtro del feed por niño vinculado (queda para spec de vinculación real).

---

## Riesgos identificados

| Riesgo | Mitigación |
|--------|------------|
| La tabla `users` (spec 07) debe existir antes que `posts` (FK a `users.id`). Las políticas RLS de `posts` hacen JOIN con `users`. | Verificar que spec 07 esté aplicada antes de crear la migración de `posts`. |
| Subida de imágenes a Storage desde Server Action: los archivos `File` viajan en `FormData`. | Probar con archivos reales; validar tipo `image/*` y tamaño máximo. |
| El bucket `post-images` puede ya existir si se aplica la migración dos veces. | Usar `ON CONFLICT (id) DO NOTHING` en el `INSERT` del bucket. |
| `audience_kids` usa IDs de texto sin FK real a `children`. | Documentado; si se necesita integridad referencial, agregar FK en spec futura. |
| Leer posts del feed requiere sesión; sin sesión el feed muestra vacío. | El `CurrentUserWrapper` ya maneja la sesión; el feed puede mostrar estado vacío sin sesión activa. |
| Carrusel con swipe en móvil: implementar sin librerías externas (no hay dependencias nuevas). | Usar eventos tactiles nativos (`touchstart`, `touchmove`, `touchend`) y CSS para el desplazamiento horizontal. |
| Tiempo relativo: calcular "hace X tiempo" correctamente en distintos idiomas/zonas. | Usar `Intl.RelativeTimeFormat` con locale `es` o helper propio simple en español. |
| Límites de imagen definidos: 5 imágenes máximo por post, 5 MB máximo por imagen, formatos jpg/png/webp. Validar tanto en cliente como en servidor para evitar saltarse el límite. | Validar en el Server Action antes de subir a Storage; rechazar con mensaje en español si se excede. |

---

**Estado actual:** Implementado en rama `spec-09-posts-staff-crear` (desviada de `main` por convención de trabajo; no se toca `main` directamente).
- Listo y verificado local: migración SQL, tipos de DB, Server Action `createPost`, modal conectado, feed desde Supabase, carrusel con swipe, tiempo relativo.
- Verificaciones pasadas: `npx tsc --noEmit` limpio, `npm run lint` 0 errores, `npm run build` exitoso, `npx next typegen` OK.
- Pendiente (bloqueado por entorno): aplicar migración a Supabase remoto con `supabase db push` (requiere `SUPABASE_ACCESS_TOKEN`, no configurado acá) y `supabase db pull --local --yes` (requiere Docker daemon levantado).
- Pendiente: captura Playwright 924×540 en `.playwright-mcp/` una vez la tabla `posts` exista en remoto y se levante `npm run dev`.