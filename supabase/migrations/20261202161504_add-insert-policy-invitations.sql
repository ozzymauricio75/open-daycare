-- Migration: add insert policy for invitations table
-- Fix: RLS was blocking INSERT on public.invitations because only SELECT and UPDATE policies existed

-- Política para que el usuario autenticado pueda insertar sus propias invitaciones
create policy invitations_insert_owner
  on public.invitations for insert
  to authenticated
  with check (auth.uid() = inviter_user_id);
