# Design

## Context

La app tiene un único sidebar orientado a staff que se muestra sin importar quién esté logueado. La tabla `users` ya define el enum `user_role` (`staff`, `parent`, `admin`) con políticas RLS distintas por rol, y `app/_lib/current-user.ts` ya devuelve `role`. Lo que falta es usar ese rol para separar la experiencia de usuario: navegación, rutas y pantallas distintas para staff y familia.

## Goals / Non-Goals

**Goals:**

- Login único: tras autenticarse, redirigir automáticamente según `role` (`/staff/...` o `/familia/...`).
- Rutas separadas: grupo `(staff)` y grupo `(familia)` con sidebar, feed y cuenta propios.
- Familia no accede a gestión de niños ni a creación de publicaciones.
- Todas las pantallas de familia incluidas: feed, detalle de publicación, foto, resumen del día, cuenta.

**Non-Goals:**

- Cambios en la base de datos (roles y RLS ya existen).
- Registro de nuevas cuentas / signup (queda para spec de onboarding).
- OAuth, MFA, restablecimiento de contraseña.
- Responsive móvil, sidebar colapsable, dark mode.
- Dark mode.

## Decisions

### 1. Login único con redirección automática por rol (no selector)

**Alternativa considerada:** selector "Ingresar como Staff / Familia" en el login.  
**Decisión:** login único. El rol ya está en `users`; tras `signInWithPassword`, leer `users.role` y redirigir al grupo correspondiente. Menos fricción para el usuario y evita pantallas de elección innecesarias.

### 2. Grupos de rutas separados: `/staff/` y `/familia/`

**Alternativa considerada:** mismas rutas (`/`, `/kids`) que se adaptan al rol.  
**Decisión:** rutas separadas por grupo. Cada grupo tiene su propio layout/sidebar y sus propias páginas. Más simple de proteger con `proxy.ts` y evita condicionales de rol en cada componente.

### 3. Sidebar variantes por rol

**Alternativa considerada:** un solo `Sidebar` con `navItems` condicionados por `role`.  
**Decisión:** componentes separados `StaffSidebar` y `FamiliaSidebar` (o un `Sidebar` que recibe `role` y renderiza distinto). La navegación de familia no tiene "Nueva publicación" ni "Niños", así que componentes separados son más claros.

### 4. Protección de rutas en `proxy.ts` por rol

`proxy.ts` ya protege autenticado vs no autenticado. Se agrega: bloquear `/staff/...` a usuarios con rol `parent` (y viceversa si aplica), redirigiendo al grupo correcto. Las rutas públicas siguen siendo `/login` y `/activar-cuenta`.

### 5. Reutilizar `app/_lib/current-user.ts` para resolver el rol

La función `getCurrentUser()` ya devuelve `role`. Se usa en el servidor para decidir la redirección post-login y en el cliente para renderizar el sidebar correcto.

## Risks / Trade-offs

| Riesgo / Trade-off | Mitigación |
|---|---|
| Duplicación de componentes (feed, cuenta) entre staff y familia | Compartir componentes puros (PostCard, icons, tokens) y solo separar lo que difiere (sidebar, encabezado, acciones) |
| Complejidad de RLS al filtrar posts por audiencia (niño vs toda la sala) | Ya existe `audience_kids` / `audience_all_room` en `posts` (spec 09); filtrar en servidor según rol |
| Usuario con rol inesperado o null | Redirigir a `/login` o mostrar error; tratar `null` como no autenticado |
