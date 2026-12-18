-- Reparto de nuevos leads exclusivamente entre ejecutivos activos.
-- Las asignaciones anteriores y su historial se conservan.
alter table public.crm_settings alter column admin_percentage set default 0;
alter table public.crm_settings alter column executives_percentage set default 100;
update public.crm_settings set admin_percentage = 0, executives_percentage = 100 where id = 1;

create or replace function public.triconex_assign_one(p_lead_id uuid)
returns table (
  lead_id uuid, lead_code text, assignment_type text, assigned_executive_id uuid,
  executive_name text, whatsapp_number text
)
language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  v_lead public.leads%rowtype;
  v_timezone text;
  v_week_start timestamptz;
  v_week_end timestamptz;
  v_exec_id uuid;
  v_exec_name text;
  v_exec_phone text;
  v_type text;
begin
  perform pg_advisory_xact_lock(731245, 1);
  select * into v_lead from public.leads where id = p_lead_id for update;
  if not found then raise exception 'Lead no encontrado'; end if;

  if v_lead.assignment_type <> 'pending' then
    return query select v_lead.id, v_lead.lead_code, v_lead.assignment_type,
      v_lead.executive_id, e.name, e.whatsapp_number
    from (select 1) x left join public.executives e on e.id = v_lead.executive_id;
    return;
  end if;

  select s.week_timezone into v_timezone from public.crm_settings s where s.id = 1;
  if v_timezone is null then raise exception 'Falta la configuracion del CRM'; end if;
  v_week_start := date_trunc('week', now() at time zone v_timezone) at time zone v_timezone;
  v_week_end := (date_trunc('week', now() at time zone v_timezone) + interval '1 week') at time zone v_timezone;

  select e.id, e.name, e.whatsapp_number into v_exec_id, v_exec_name, v_exec_phone
  from public.executives e
  where e.is_active
    and not exists (
      select 1 from public.crm_settings s where s.id = 1
        and nullif(regexp_replace(coalesce(s.admin_whatsapp, ''), '[^0-9]', '', 'g'), '') =
            regexp_replace(e.whatsapp_number, '[^0-9]', '', 'g')
    )
  order by
    (select count(*) from public.leads l
      where l.executive_id = e.id and l.assignment_type = 'executive'
        and l.assigned_at >= v_week_start and l.assigned_at < v_week_end),
    e.last_assigned_at asc nulls first, e.created_at, e.id
  limit 1;

  v_type := case when v_exec_id is null then 'pending' else 'executive' end;
  update public.leads set assignment_type = v_type, assigned_to_admin = false,
    executive_id = v_exec_id,
    status = case when v_type = 'pending' then 'pendiente' else 'nuevo' end,
    assigned_at = case when v_type = 'pending' then null else now() end
  where id = p_lead_id;

  if v_exec_id is not null then
    update public.executives set last_assigned_at = now() where id = v_exec_id;
  end if;
  insert into public.assignment_history(lead_id, assignment_type, executive_id, assigned_to_admin, assigned_by)
  values (p_lead_id, v_type, v_exec_id, false, 'system');

  return query select p_lead_id, v_lead.lead_code, v_type, v_exec_id, v_exec_name, v_exec_phone;
end;
$function$;

create or replace function public.triconex_admin_reassign_lead(
  p_lead_id uuid, p_assignment_type text, p_executive_id uuid default null
)
returns void
language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare v_admin_email text;
begin
  select s.admin_email into v_admin_email from public.crm_settings s where s.id = 1;
  if v_admin_email is null or lower(coalesce(auth.jwt() ->> 'email', '')) <> lower(v_admin_email) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if p_assignment_type is null or p_assignment_type not in ('executive', 'pending') then
    raise exception 'Tipo de asignacion invalido' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(731245, 1);
  if p_assignment_type = 'executive' then
    if p_executive_id is null or not exists (
      select 1 from public.executives e where e.id = p_executive_id and e.is_active
        and not exists (
          select 1 from public.crm_settings s where s.id = 1
            and nullif(regexp_replace(coalesce(s.admin_whatsapp, ''), '[^0-9]', '', 'g'), '') =
                regexp_replace(e.whatsapp_number, '[^0-9]', '', 'g')
        )
    ) then raise exception 'Selecciona un ejecutivo activo habilitado' using errcode = '22023'; end if;
  elsif p_executive_id is not null then
    raise exception 'La asignacion pendiente no admite ejecutivo' using errcode = '22023';
  end if;

  update public.leads set assignment_type = p_assignment_type, assigned_to_admin = false,
    executive_id = p_executive_id,
    assigned_at = case when p_assignment_type = 'pending' then null else now() end,
    status = case when p_assignment_type = 'pending' and status = 'nuevo' then 'pendiente' else status end
  where id = p_lead_id;
  if not found then raise exception 'Prospecto no encontrado' using errcode = 'P0002'; end if;
  if p_assignment_type = 'executive' then
    update public.executives set last_assigned_at = now() where id = p_executive_id;
  end if;
  insert into public.assignment_history(lead_id, assignment_type, executive_id, assigned_to_admin, assigned_by)
  values (p_lead_id, p_assignment_type, p_executive_id, false, 'admin');
end;
$function$;

revoke all on function public.triconex_assign_one(uuid) from public, anon, authenticated;
revoke all on function public.triconex_admin_reassign_lead(uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.triconex_admin_reassign_lead(uuid,text,uuid) to authenticated;

alter table public.crm_settings add constraint crm_settings_executives_only
  check (admin_percentage = 0 and executives_percentage = 100);

create or replace function public.triconex_on_executive_activated()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $function$
begin
  if tg_op = 'INSERT' then
    if new.is_active then perform public.triconex_process_pending_leads(); end if;
  elsif not old.is_active and new.is_active then
    perform public.triconex_process_pending_leads();
  end if;
  return new;
end;
$function$;
drop trigger if exists executives_process_pending on public.executives;
create trigger executives_process_pending after insert or update of is_active on public.executives
for each row execute function public.triconex_on_executive_activated();
