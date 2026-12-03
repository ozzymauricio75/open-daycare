-- Migration: create invitations and parent_children tables with RLS
-- Spec 01: Vinculación de padre a niño mediante invitación por correo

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

-- Tabla de vínculos entre un niño y su padre/tutor
create table public.parent_children (
  id uuid primary key default gen_random_uuid(),
  child_name text not null,
  parent_user_id uuid references auth.users not null,
  relationship text not null check (relationship in ('mama', 'papa', 'tutor')),
  invitation_id uuid references public.invitations,
  created_at timestamptz not null default now(),
  unique (child_name, parent_user_id)
);

-- Índices
create index idx_invitations_code on public.invitations(code);
create index idx_invitations_email on public.invitations(email);
create index idx_invitations_inviter on public.invitations(inviter_user_id);
create index idx_parent_children_parent on public.parent_children(parent_user_id);
create index idx_parent_children_invitation on public.parent_children(invitation_id);

-- RLS
alter table public.invitations enable row level security;
alter table public.parent_children enable row level security;

-- Políticas invitations: solo el creador puede leer y actualizar sus propias invitaciones
create policy invitations_read_owner
  on public.invitations for select
  to authenticated
  using (auth.uid() = inviter_user_id);

create policy invitations_update_owner
  on public.invitations for update
  to authenticated
  using (auth.uid() = inviter_user_id)
  with check (auth.uid() = inviter_user_id);

-- Políticas parent_children: lectura para el padre vinculado, inserción para el creador del vínculo
create policy parent_children_read_owner
  on public.parent_children for select
  to authenticated
  using (auth.uid() = parent_user_id);

create policy parent_children_insert_owner
  on public.parent_children for insert
  to authenticated
  with check (auth.uid() = parent_user_id);