-- Make manual reassignment respect the caller's privileges and RLS.
alter function public.triconex_admin_reassign_lead(uuid, text, uuid)
  security invoker
  set search_path = pg_catalog, public, pg_temp;

grant insert on table public.assignment_history to authenticated;

drop policy if exists triconex_admin_history_insert on public.assignment_history;
create policy triconex_admin_history_insert
  on public.assignment_history
  for insert
  to authenticated
  with check ((select auth.jwt() ->> 'email') = 'palmersppc@gmail.com');

grant execute on function public.triconex_admin_reassign_lead(uuid, text, uuid) to authenticated;
