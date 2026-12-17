-- The owner requested password-free, public access to the TRICONEX CRM.
-- Keep RLS enabled and grant the anonymous browser role only the operations
-- used by the dashboard. The CRM data itself is intentionally public.

drop policy if exists triconex_admin_settings on public.crm_settings;
drop policy if exists triconex_admin_executives on public.executives;
drop policy if exists triconex_admin_leads on public.leads;
drop policy if exists triconex_admin_history_insert on public.assignment_history;
drop policy if exists triconex_admin_history_read on public.assignment_history;
drop policy if exists triconex_admin_campaigns on public.campaigns;
drop policy if exists triconex_admin_campaign_executives on public.campaign_executives;

create policy triconex_public_settings_read
  on public.crm_settings for select to anon, authenticated
  using (true);

create policy triconex_public_executives_access
  on public.executives for all to anon, authenticated
  using (true) with check (true);

create policy triconex_public_leads_access
  on public.leads for all to anon, authenticated
  using (true) with check (true);

create policy triconex_public_history_read
  on public.assignment_history for select to anon, authenticated
  using (true);

create policy triconex_public_campaigns_access
  on public.campaigns for all to anon, authenticated
  using (true) with check (true);

create policy triconex_public_campaign_executives_access
  on public.campaign_executives for all to anon, authenticated
  using (true) with check (true);

revoke all privileges on table public.crm_settings,
  public.executives,
  public.leads,
  public.assignment_history,
  public.campaigns,
  public.campaign_executives
from anon;

grant select on table public.crm_settings to anon;
grant select, insert, update on table public.executives to anon;
grant select on table public.leads to anon;
grant update (status, contacted_at, sale_at) on table public.leads to anon;
grant select on table public.assignment_history to anon;
grant select, insert, update on table public.campaigns to anon;
grant select, insert, delete on table public.campaign_executives to anon;

create or replace function public.triconex_admin_reassign_lead(
  p_lead_id uuid, p_assignment_type text, p_executive_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
begin
  if p_assignment_type not in ('admin', 'executive', 'pending') then
    raise exception 'Tipo de asignación inválido' using errcode = '22023';
  end if;

  if p_assignment_type = 'executive' then
    if p_executive_id is null or not exists (
      select 1 from public.executives where id = p_executive_id and is_active = true
    ) then
      raise exception 'Selecciona un ejecutivo activo' using errcode = '22023';
    end if;
    if exists (select 1 from public.leads where id = p_lead_id and campaign_id is not null)
      and not exists (
        select 1 from public.leads l
        join public.campaigns c on c.id = l.campaign_id and c.is_active = true
        join public.campaign_executives ce on ce.campaign_id = c.id and ce.executive_id = p_executive_id
        where l.id = p_lead_id
      ) then
      raise exception 'El ejecutivo no pertenece a la campaña de este prospecto' using errcode = '22023';
    end if;
  elsif p_executive_id is not null then
    raise exception 'La asignación seleccionada no admite ejecutivo' using errcode = '22023';
  end if;

  update public.leads
  set assignment_type = p_assignment_type,
      assigned_to_admin = (p_assignment_type = 'admin'),
      executive_id = case when p_assignment_type = 'executive' then p_executive_id else null end,
      assigned_at = case when p_assignment_type = 'pending' then null else now() end,
      status = case when p_assignment_type = 'pending' and status = 'nuevo' then 'pendiente' else status end
  where id = p_lead_id;
  if not found then raise exception 'Prospecto no encontrado' using errcode = 'P0002'; end if;

  if p_assignment_type = 'executive' then
    update public.executives set last_assigned_at = now() where id = p_executive_id;
  end if;

  insert into public.assignment_history(lead_id, assignment_type, executive_id, assigned_to_admin, assigned_by)
  values (p_lead_id, p_assignment_type,
    case when p_assignment_type = 'executive' then p_executive_id else null end,
    p_assignment_type = 'admin', 'public');
end;
$function$;

revoke all on function public.triconex_admin_reassign_lead(uuid, text, uuid) from public;
grant execute on function public.triconex_admin_reassign_lead(uuid, text, uuid) to anon, authenticated, service_role;

revoke all on function public.triconex_dashboard_stats() from public;
grant execute on function public.triconex_dashboard_stats() to anon, authenticated, service_role;

