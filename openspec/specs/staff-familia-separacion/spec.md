# Staff Familia Separacion Specification

## Purpose

Separa la navegación, las rutas y las pantallas entre el rol staff y el rol familia, con login único y redirección automática según el rol resuelto en la tabla users.

## Requirements

### Requirement: Login redirige según el rol del usuario
El sistema SHALL redirigir al usuario autenticado a /staff/feed cuando su rol es staff, y a /familia/feed cuando su rol es parent o admin, sin mostrar un selector de ingreso como staff/familia.

#### Scenario: Usuario staff inicia sesión y llega al feed de staff
- **WHEN** un usuario con rol staff completa el login exitosamente
- **THEN** el sistema lo redirige a /staff/feed

#### Scenario: Usuario familia inicia sesión y llega al feed de familia
- **WHEN** un usuario con rol parent completa el login exitosamente
- **THEN** el sistema lo redirige a /familia/feed

### Requirement: Rutas separadas para staff y familia
El sistema SHALL exponer grupos de rutas distintos bajo /staff/ para personal y bajo /familia/ para familias, cada uno con su propio sidebar, feed y pantalla de cuenta.

#### Scenario: Staff accede a rutas de su grupo
- **WHEN** un usuario con rol staff navega a /staff/kids
- **THEN** el sistema renderiza la pantalla de gestión de niños

#### Scenario: Familia accede a rutas de su grupo
- **WHEN** un usuario con rol parent navega a /familia/feed
- **THEN** el sistema renderiza el feed centrado en sus hijos

### Requirement: Familia no accede a gestión de niños ni creación de publicaciones
El sistema SHALL ocultar el panel de niños (/staff/kids) y el botón "Nueva publicación" para usuarios con rol parent, y denegar acceso si intentan navegar directamente a esas rutas.

#### Scenario: Familia no ve botón Nueva publicación en su feed
- **WHEN** un usuario con rol parent abre /familia/feed
- **THEN** la pantalla no muestra el botón ni el enlace a creación de publicaciones

#### Scenario: Familia intenta acceder a panel de niños
- **WHEN** un usuario con rol parent intenta navegar a /staff/kids
- **THEN** el sistema le deniega el acceso o lo redirige fuera de esa ruta

### Requirement: Pantallas de familia disponibles
El sistema SHALL proporcionar las pantallas de familia bajo /familia/: feed, detalle de publicación, foto a pantalla completa, resumen del día y cuenta de familia.

#### Scenario: Familia navega a su feed
- **WHEN** un usuario con rol parent abre /familia/feed
- **THEN** el sistema muestra publicaciones dirigidas a sus hijos, con selectores de niño y sin opciones de edición

#### Scenario: Familia ve su cuenta
- **WHEN** un usuario con rol parent abre /familia/cuenta
- **THEN** el sistema muestra ajustes, mis hijos y notificaciones propios de familia
