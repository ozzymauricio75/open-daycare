# SPEC 01 — Vinculación de padre a niño mediante invitación por correo

> **Status:** Implemented
> **Depends on:** Ninguna
> **Date:** 2026-12-02
> **Objective:** Permitir que un padre vincule a un niño enviando una invitación por correo con un código de activación que el invitado use para registrarse y activar su cuenta.

---

## Section 2 — Scope

**In:**

- Modal "Vincular padre" con campos: nombre del padre/madre, email, parentesco (Mamá / Papá / Tutor/a).
- Generación de código de invitación alfanumérico (ej. `7K4P9`) por el servidor al hacer clic en "Enviar invitación".
- Envío del correo de invitación con Resend desde una Server Action de Next.js, usando `RESEND_API_KEY` en variables de entorno.
- Registro del invitado con Supabase Auth (`auth.signUp`) validando el código de invitación.
- Creación del vínculo padre-niño en la base de datos tras el registro exitoso.
- Tabla `invitations` con código, email, expiración a 7 días y uso único.
- Manejo de errores específicos: código expirado, código ya usado, email no coincide, invitación no encontrada.
- RLS habilitada en todas las tablas nuevas.

**Out of scope (for future specs):**

- El feed de PACA OIDOR (solo se menciona en el copy informativo).
- Reenvío de invitación expirada (queda para otro spec).
- Edición o eliminación de vínculos padre-niño ya creados.
- Invitar a varios niños a la vez.

---

## Section 3 — Data model

```sql
-- Tabla de invitaciones de vinculación padre-niño
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code text not null unique,
  child_name text not null,
  relationship text not null check (relationship in ('mama', 'papa', 'tutor')),
  inviter_user_id uuid references auth.users not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- Vínculo entre un niño y su padre/tutor
create table public.parent_children (
  id uuid primary key default gen_random_uuid(),
  child_name text not null,
  parent_user_id uuid references auth.users not null,
  relationship text not null check (relationship in ('mama', 'papa', 'tutor')),
  invitation_id uuid references public.invitations,
  created_at timestamptz not null default now(),
  unique (child_name, parent_user_id)
);
```

Convenciones:
- Los códigos son alfanuméricos mayúsculos de 6 caracteres (ej. `7K4P9`).
- `expires_at` = `created_at + interval '7 days'`.
- Un código solo puede usarse una vez (`used_at` se rellena al canjearlo).

---

## Section 4 — Implementation plan

1. Crear migración imperativa con `supabase migration new vincular-padre-nino-invitacion` en `supabase/migrations/` con las tablas `invitations` y `parent_children`, índices y políticas RLS. Verificar con `supabase db advisors`. Paso commitable por sí solo. Nunca usar esquemas declarativos (`supabase/schemas/`).
2. Instalar el paquete `resend` y agregar la variable de entorno `RESEND_API_KEY` (`.env.local`). Paso commitable por sí solo.
3. Crear Server Action `sendInvitation` que genere el código, guarde la fila en `invitations` y envíe el correo con Resend. Paso commitable por sí solo.
4. Crear página de registro `/register` que valide el código de invitación, haga `auth.signUp`, canjee el código (marque `used_at`) y cree la fila en `parent_children`. Paso commitable por sí solo.
5. Conectar el modal "Vincular padre" (nombre, email, parentesco) con la Server Action de envío. Paso commitable por sí solo.
6. Añadir mensajes de error específicos por caso (expirado, ya usado, email no coincide, no encontrada). Paso commitable por sí solo.

---

## Section 5 — Acceptance criteria

- [ ] Al crear una invitación se genera un código alfanumérico y se guarda en la tabla `invitations` con expiración a 7 días.
- [ ] El correo de invitación se envía mediante Resend desde una Server Action usando `RESEND_API_KEY`.
- [ ] El código es de un solo uso: tras un registro exitoso se marca `used_at` y no puede reutilizarse.
- [ ] El registro con código válido crea el usuario en Supabase Auth y el vínculo en `parent_children`.
- [ ] Se muestran errores específicos para: código expirado, código ya usado, email no coincide e invitación no encontrada.
- [ ] RLS está habilitada en `invitations` y `parent_children`; solo el creador puede leer/invalidar sus propias invitaciones.
- [ ] `npm run lint`, `npx tsc --noEmit` y `npm run build` no reportan errores nuevos.

---

## Section 6 — Decisions taken and discarded

- **Sí:** Supabase Auth para el registro (`auth.signUp`) + tablas custom para invitaciones y vínculos. Motivo: coincide con la stack del proyecto.
- **No:** Tabla de usuarios completamente custom sin Supabase Auth. Motivo: duplicaría funcionalidad de auth que el proyecto ya provee.
- **Sí:** Server Action de Next.js + paquete `resend` para enviar el correo. Motivo: API key en variables de entorno del servidor, nunca expuesta al cliente.
- **No:** Edge Function de Supabase para el envío de correo. Motivo: una Server Action es suficiente y más simple para este flujo.
- **Sí:** Código de 6 caracteres, expiración a 7 días, uso único. Motivo: coincide con el diseño de la pantalla.
- **No:** Reenvío de invitación expirada en este spec. Motivo: queda para un spec futuro (out of scope).

---

## Section 7 — Identified risks

| Risk | Mitigation |
| ---- | ---------- |
| `RESEND_API_KEY` no configurada | El envío falla con error claro; validar presencia de la variable al arrancar y documentar en `.env.local.example`. |
| Código interceptado en el correo | Expiración corta (7 días) y uso único reducen la ventana de ataque. |
| Condición de carrera al canjear el mismo código dos veces | Actualizar `used_at` dentro de una transacción atomic; verificar que `used_at is null` antes de canjear. |
| Correo marcado como spam | Usar dominio verificado en Resend y plantilla con texto claro. |

---

## What is **not** in this spec

- Feed de PACA OIDOR (otro spec si se necesita).
- Reenvío de invitación expirada (otro spec).
- Edición o eliminación de vínculos padre-niño existentes (otro spec).
- Invitación de varios niños de una vez (otro spec).