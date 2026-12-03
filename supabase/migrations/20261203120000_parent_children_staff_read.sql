-- Migration: allow staff to read parent-child links of their own daycare
-- Spec: fix bug "vinculado el padre no se muestra en el perfil del niño"
--
-- parent_children_read_owner solo permite leer al propio parent_user_id.
-- Como el perfil del niño (children_read_staff_daycare) es una vista de staff,
-- el staff no podía leer los vínculos de otros padres y el perfil quedaba vacío.
create policy parent_children_read_staff_daycare
  on public.parent_children for select
  to authenticated
  using (
    exists (
      select 1
      from users u
      join children c on c.full_name = public.parent_children.child_name
      join rooms r on r.id = c.room_id
      where u.id = auth.uid()
        and u.role in ('staff', 'admin')
        and r.daycare_id = u.daycare_id
    )
  );
