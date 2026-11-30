-- Migration: create users table and user enums
-- Spec 07: Tabla users y enumeraciones de usuario en Supabase
-- Depends on: SPEC 06 (Tabla daycares)

-- Tipos enumerados (inglés en DB, traducción en UI)
create type user_role as enum ('staff', 'parent', 'admin');
create type user_status as enum ('pending', 'active');

-- Tabla users vinculada a Supabase Auth
create table users (
  id uuid primary key default gen_random_uuid(),
  daycare_id uuid references daycares(id),
  role user_role not null,
  status user_status not null default 'active',
  full_name text not null,
  avatar_url text,
  notify_on_post boolean not null default true,
  daily_summary_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table users enable row level security;

create policy "users_read_authenticated"
  on users for select
  to authenticated
  using (true);

-- Trigger de creación de perfil tras el signup en auth.users
-- Pasa daycare_id, role y full_name vía raw_user_meta_data
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, daycare_id, role, full_name)
  values (
    new.id,
    (new.raw_user_meta_data->>'daycare_id')::uuid,
    (new.raw_user_meta_data->>'role')::user_role,
    new.raw_user_meta_data->>'full_name'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Seed: usuario staff vinculado a "Sala Soles" para pruebas
insert into users (id, daycare_id, role, status, full_name)
select
  '00000000-0000-0000-0000-000000000001',
  id,
  'staff',
  'active',
  'Staff Sala Soles'
from daycares where name = 'Sala Soles';
