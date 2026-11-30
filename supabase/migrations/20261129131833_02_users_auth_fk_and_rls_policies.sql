-- Migration: add auth FK and specific RLS policies to users table
-- Spec 07: Tabla users y enumeraciones de usuario en Supabase
-- Depends on: SPEC 06 (Tabla daycares), SPEC 07 migración 20261125202355

-- Eliminar seed de staff existente (UUID no existe aún en auth.users;
-- se reinsertará cuando exista el trigger de auth.users)
delete from users where id = '00000000-0000-0000-0000-000000000001';

-- FK: users.id -> auth.users(id) ON DELETE CASCADE
alter table users
  add constraint users_id_auth_users_fk
  foreign key (id) references auth.users(id)
  on delete cascade;

-- Índice para consultas por daycare (si no existe)
create index if not exists idx_users_daycare_id on users(daycare_id);

-- Reemplazar política genérica por políticas específicas del spec
drop policy if exists users_read_authenticated on users;

-- Política RLS: staff lee y escribe usuarios de su propio daycare
create policy users_staff_own_daycare
  on users for all
  to authenticated
  using (
    daycare_id = (
      select u2.daycare_id
      from users u2
      where u2.id = auth.uid()
        and u2.role = 'staff'
    )
  );

-- Política RLS: padre lee solo su propio perfil
create policy users_parent_own_profile
  on users for select
  to authenticated
  using (auth.uid() = id);
