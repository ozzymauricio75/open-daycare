# Tasks

## 1. Estructura de rutas y grupos

- [x] 1.1 Crear grupos de rutas `(staff)` y `(familia)` bajo `app/` y verificar que resuelven sin errores de tipo (`npx tsc --noEmit` limpio)

## 2. Login con redirección automática por rol

- [x] 2.1 Modificar el flujo post-login en `/login` para leer `users.role` tras `signInWithPassword` y redirigir a `/staff/feed` (rol staff) o `/familia/feed` (rol parent/admin), sin selector de ingreso (verificar: redirección correcta según el rol del usuario logueado)

## 3. Sidebar por rol

- [x] 3.1 Crear `StaffSidebar` con navegación de personal: Feed, Niños, Avisos, Mi cuenta, botón "Nueva publicación" (verificar: renderiza con todos los ítems de staff)
- [x] 3.2 Crear `FamiliaSidebar` con navegación de familia: Feed, Resumen del día, Mi cuenta (verificar: renderiza sin botón "Nueva publicación" ni ítem de Niños)

## 4. Pantallas de staff (grupo `/staff/`)

- [x] 4.1 Adaptar `/staff/feed` como feed de guardería con header de staff, botón Nueva publicación y publicaciones (verificar: se visualiza igual al feed actual de staff)
- [x] 4.2 Mover `/kids` y `/kids/[slug]` bajo `/staff/kids/...` (verificar: rutas accesibles y renderizan)
- [x] 4.3 Crear `/staff/avisos` y `/staff/cuenta` (verificar: ambas renderizan con su contenido respectivo)

## 5. Pantallas de familia (grupo `/familia/`)

- [x] 5.1 Crear `/familia/feed` con selectores de niño, publicaciones dirigidas a sus hijos y sin opciones de edición (verificar: se visualiza como familia-feed.dc.html)
- [x] 5.2 Crear `/familia/detalle-publicacion/[id]` (verificar: renderiza el detalle con reacciones y comentarios)
- [x] 5.3 Crear `/familia/foto` como visor de imagen a pantalla completa (verificar: renderiza el visor)
- [x] 5.4 Crear `/familia/resumen-dia` como cierre del día (verificar: renderiza el resumen)
- [x] 5.5 Crear `/familia/cuenta` con sección "Mis hijos", notificaciones y ajustes (verificar: renderiza cuenta de familia)

## 6. Protección de rutas en proxy.ts por rol

- [x] 6.1 Agregar protección por rol en `proxy.ts`: bloquear `/staff/...` a usuarios con rol `parent` y `/familia/...` a usuarios con rol `staff`, redirigiendo al grupo correcto (verificar: redirección correcta al intentar acceder a rutas del otro rol)

## 7. Verificación final

- [x] 7.1 Ejecutar `npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores nuevos (verificar: los tres comandos terminan limpios)
- [x] 7.2 Capturar con Playwright a 924×540 las pantallas clave de staff y familia y guardar en `.playwright-mcp/` (verificar: screenshots generados sin errores de consola)

## Workflow follow-up

- Revisar los artifacts con el agente verificador de aceptación (`npx tsx .agents/agents/acceptance-verifier/verify.ts`).
- Cuando los criterios estén cubiertos, archivar el cambio con `openspec archive-change`.
