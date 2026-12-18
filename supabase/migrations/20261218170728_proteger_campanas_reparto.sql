-- Las campañas públicas pueden consultarse mientras estén activas.
-- Los cambios y las relaciones con ejecutivos requieren al administrador.
drop policy if exists triconex_public_campaigns_access on public.campaigns;
drop policy if exists triconex_public_campaign_executives_access on public.campaign_executives;
create policy triconex_active_campaign_read on public.campaigns for select to anon, authenticated
using (is_active);
create policy triconex_admin_campaigns_access on public.campaigns for all to authenticated
using (exists (select 1 from public.crm_settings s where s.id = 1
  and lower(s.admin_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))))
with check (exists (select 1 from public.crm_settings s where s.id = 1
  and lower(s.admin_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))));
create policy triconex_admin_campaign_executives_access on public.campaign_executives for all to authenticated
using (exists (select 1 from public.crm_settings s where s.id = 1
  and lower(s.admin_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))))
with check (exists (select 1 from public.crm_settings s where s.id = 1
  and lower(s.admin_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))));
revoke all on public.campaigns, public.campaign_executives from anon, authenticated;
grant select on public.campaigns to anon, authenticated;
grant insert, update, delete on public.campaigns to authenticated;
grant select, insert, update, delete on public.campaign_executives to authenticated;
