-- Cache the JWT lookup once per statement instead of per row.
drop policy if exists triconex_admin_history_read on public.assignment_history;
create policy triconex_admin_history_read
  on public.assignment_history
  for select
  to authenticated
  using (((select auth.jwt()) ->> 'email') = 'palmersppc@gmail.com');

drop policy if exists triconex_admin_history_insert on public.assignment_history;
create policy triconex_admin_history_insert
  on public.assignment_history
  for insert
  to authenticated
  with check (((select auth.jwt()) ->> 'email') = 'palmersppc@gmail.com');

drop policy if exists triconex_admin_settings on public.crm_settings;
create policy triconex_admin_settings
  on public.crm_settings
  for all
  to authenticated
  using (((select auth.jwt()) ->> 'email') = 'palmersppc@gmail.com')
  with check (((select auth.jwt()) ->> 'email') = 'palmersppc@gmail.com');

drop policy if exists triconex_admin_executives on public.executives;
create policy triconex_admin_executives
  on public.executives
  for all
  to authenticated
  using (((select auth.jwt()) ->> 'email') = 'palmersppc@gmail.com')
  with check (((select auth.jwt()) ->> 'email') = 'palmersppc@gmail.com');

drop policy if exists triconex_admin_leads on public.leads;
create policy triconex_admin_leads
  on public.leads
  for all
  to authenticated
  using (((select auth.jwt()) ->> 'email') = 'palmersppc@gmail.com')
  with check (((select auth.jwt()) ->> 'email') = 'palmersppc@gmail.com');
