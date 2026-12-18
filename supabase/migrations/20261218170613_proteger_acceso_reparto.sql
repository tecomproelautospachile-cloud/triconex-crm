-- El panel y sus datos quedan reservados al administrador autenticado.
-- La captura pública utiliza la ruta del servidor con service_role.
drop policy if exists triconex_public_history_read on public.assignment_history;
drop policy if exists triconex_public_settings_read on public.crm_settings;
drop policy if exists triconex_public_executives_access on public.executives;
drop policy if exists triconex_public_leads_access on public.leads;

create policy triconex_admin_settings_read on public.crm_settings for select to authenticated
using (lower(admin_email) = lower(coalesce((select auth.jwt() ->> 'email'), '')));
create policy triconex_admin_executives_access on public.executives for all to authenticated
using (exists (select 1 from public.crm_settings s where s.id = 1
  and lower(s.admin_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))))
with check (exists (select 1 from public.crm_settings s where s.id = 1
  and lower(s.admin_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))));
create policy triconex_admin_leads_access on public.leads for all to authenticated
using (exists (select 1 from public.crm_settings s where s.id = 1
  and lower(s.admin_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))))
with check (exists (select 1 from public.crm_settings s where s.id = 1
  and lower(s.admin_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))));
create policy triconex_admin_history_read on public.assignment_history for select to authenticated
using (exists (select 1 from public.crm_settings s where s.id = 1
  and lower(s.admin_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))));

revoke all on public.crm_settings, public.executives, public.leads, public.assignment_history from anon, authenticated;
grant select on public.crm_settings, public.assignment_history to authenticated;
grant select, insert, update on public.executives to authenticated;
grant select on public.leads to authenticated;
grant update (status, notes, contacted_at, sale_at) on public.leads to authenticated;
revoke all on function public.triconex_dashboard_stats() from public, anon;
revoke all on function public.triconex_executive_weekly_leads(uuid) from public, anon;
grant execute on function public.triconex_dashboard_stats() to authenticated, service_role;
grant execute on function public.triconex_executive_weekly_leads(uuid) to authenticated, service_role;
