-- Migration: add full_name to invitations
-- Permite mostrar el nombre del padre/madre invitado en el perfil del niño
-- mientras la invitación está pendiente (aún no se registró/vinculó).
alter table public.invitations
  add column if not exists full_name text;
