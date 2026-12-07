-- Migration: create posts table, post_kind enum and post-images storage bucket
-- Spec 09: Posts: staff publica entradas con y sin imágenes
-- Depends on: SPEC 06 (tabla daycares), SPEC 07 (tabla users)

-- Tipo enumerado para el tipo de publicación (inglés en DB, traducción en UI)
create type post_kind as enum (
  'meal',
  'nap',
  'activity',
  'achievement',
  'mood',
  'photo',
  'announcement'
);

-- Tabla posts (entradas del feed)
create table posts (
  id uuid primary key default gen_random_uuid(),
  daycare_id uuid not null references daycares(id),
  author_id uuid not null references users(id),
  kind post_kind not null,
  body text not null,
  image_urls text[] not null default '{}',
  audience_kids text[] not null default '{}',
  audience_all_room boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Índices
create index idx_posts_daycare_id on posts(daycare_id);
create index idx_posts_author_id on posts(author_id);
create index idx_posts_created_at on posts(created_at desc);

-- RLS
alter table posts enable row level security;

-- Política: staff/admin insertan posts de su propia guardería
create policy posts_insert_staff_daycare
  on posts for insert
  to authenticated
  with check (
    exists (
      select 1 from users
      where users.id = auth.uid()
        and users.role in ('staff', 'admin')
        and users.daycare_id = posts.daycare_id
    )
  );

-- Política: usuarios autenticados leen posts de su guardería
create policy posts_read_same_daycare
  on posts for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
        and users.daycare_id = posts.daycare_id
    )
  );

-- Bucket de Storage para imágenes de posts (público para lectura)
insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do nothing;

-- Políticas de Storage
create policy "post-images_public_read"
  on storage.objects for select
  using (bucket_id = 'post-images');

create policy "post-images_auth_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'post-images');
