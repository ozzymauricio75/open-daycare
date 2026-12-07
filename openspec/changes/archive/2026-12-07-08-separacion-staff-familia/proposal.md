# Proposal

## Why

La app tiene un único sidebar y navegación orientados a **staff** que se muestran sin importar quién esté logueado. Las familias necesitan su propia experiencia de usuario separada del panel de personal: rutas distintas, navegación propia, feed centrado en sus hijos y sin acceso a gestión de niños ni creación de publicaciones. La tabla `users` ya distingue roles (`staff`, `parent`, `admin`) pero a nivel de UI no se usa esa distinción.

## What Changes

- **Login único** sin selector de rol: al autenticarse, se redirige automáticamente según el `role` del perfil en `users` (`/staff/...` o `/familia/...`).
- **Rutas separadas**: grupo `/staff/...` para personal (feed, niños, avisos, cuenta) y grupo `/familia/...` para familias (feed, detalle de publicación, foto, resumen del día, cuenta).
- **Sidebar, feed y cuenta distintos por rol**: navegación diferente para staff y familia.
- **Ocultado para familias**: panel de niños (`/staff/kids`) y botón "Nueva publicación" no están disponibles para rol `parent`.
- **Todas las pantallas de familia** incluidas en esta separación: familia-feed, detalle-publicación, foto a pantalla completa, resumen del día, familia-cuenta.

## Capabilities

### New Capabilities

- `staff-familia-separacion`: separa navegación, rutas y pantallas entre rol `staff` y rol `parent`, con login único y redirección automática según el rol resuelto en `users`.

### Modified Capabilities

- (ninguno: no hay capacidades OpenSpec registradas aún; los specs existentes en `specs/` son locales del proyecto y no están como capacidades OpenSpec)

## Impact

- `app/layout.tsx`: posible ajuste para soportar grupos de rutas `(staff)` y `(familia)`.
- `app/_components/sidebar.tsx`: variantes de navegación por rol o componentes `StaffSidebar` / `FamiliaSidebar`.
- `app/page.tsx` y nuevas rutas bajo `app/staff/` y `app/familia/` (feed, kids, cuenta, avisos, detalle, foto, resumen-dia).
- `proxy.ts`: protección de rutas por rol (no solo autenticado vs no autenticado; bloquear `/staff/...` a `parent` y viceversa cuando aplique).
- `app/_lib/current-user.ts`: ya devuelve `role` (`staff` | `parent` | `admin` | null), se reutiliza para la redirección post-login.
