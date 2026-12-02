-- Migration: create rooms and children tables with RLS and seed
-- Spec 08: Salas y niños — tablas rooms y children con 3 salas por defecto
-- Depends on: SPEC 06 (Tabla daycares — debe existir la fila "Sala Soles")

-- Tipos enumerados (inglés en DB, traducción en UI)
create type child_status as enum ('active', 'archived');

-- Tabla rooms (salas de la guardería)
create table rooms (
  id uuid primary key default gen_random_uuid(),
  daycare_id uuid not null references daycares(id),
  name text not null,
  created_at timestamptz not null default now()
);

-- Tabla children (niños inscritos)
create table children (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id),
  full_name text not null,
  birth_date date not null,
  enrolled_at date not null,
  medical_notes text,
  allergy_tags text[],
  photo_consent boolean not null default true,
  status child_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Índices
create index idx_rooms_daycare_id on rooms(daycare_id);
create index idx_children_room_id on children(room_id);

-- RLS
alter table rooms enable row level security;
alter table children enable row level security;

-- Políticas rooms: lectura para usuarios autenticados de la misma guardería
create policy rooms_read_same_daycare
  on rooms for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
        and users.daycare_id = rooms.daycare_id
    )
  );

-- Políticas children: lectura e inserción para staff/admin de la guardería del niño
create policy children_read_staff_daycare
  on children for select
  to authenticated
  using (
    exists (
      select 1 from users u
      join rooms r on r.id = children.room_id
      where u.id = auth.uid()
        and u.role in ('staff', 'admin')
        and r.daycare_id = u.daycare_id
    )
  );

create policy children_insert_staff_daycare
  on children for insert
  to authenticated
  with check (
    exists (
      select 1 from users u
      join rooms r on r.id = children.room_id
      where u.id = auth.uid()
        and u.role in ('staff', 'admin')
        and r.daycare_id = u.daycare_id
    )
  );

-- Seed: 3 salas por defecto vinculadas a "Sala Soles" (guardería raíz, SPEC 06)
insert into rooms (daycare_id, name)
select id, 'Soles' from daycares where name = 'Sala Soles' limit 1;
insert into rooms (daycare_id, name)
select id, 'Luna' from daycares where name = 'Sala Soles' limit 1;
insert into rooms (daycare_id, name)
select id, 'Mar' from daycares where name = 'Sala Soles' limit 1;

-- children: sin filas (intencionalmente vacío)
