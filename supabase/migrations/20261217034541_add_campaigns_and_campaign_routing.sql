create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  platform text not null default 'facebook' check (platform in ('facebook','instagram','whatsapp','web','otro')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.campaign_executives (
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  executive_id uuid not null references public.executives(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (campaign_id, executive_id)
);

alter table public.leads
  add column if not exists campaign_id uuid references public.campaigns(id) on delete set null;

create index if not exists campaigns_active_idx on public.campaigns(is_active, created_at);
create index if not exists campaign_executives_executive_idx on public.campaign_executives(executive_id, campaign_id);
create index if not exists leads_campaign_created_idx on public.leads(campaign_id, created_at desc);

alter table public.campaigns enable row level security;
alter table public.campaign_executives enable row level security;

drop policy if exists triconex_admin_campaigns on public.campaigns;
create policy triconex_admin_campaigns on public.campaigns
  for all to authenticated
  using (((select auth.jwt()) ->> 'email') = 'palmersppc@gmail.com')
  with check (((select auth.jwt()) ->> 'email') = 'palmersppc@gmail.com');

drop policy if exists triconex_admin_campaign_executives on public.campaign_executives;
create policy triconex_admin_campaign_executives on public.campaign_executives
  for all to authenticated
  using (((select auth.jwt()) ->> 'email') = 'palmersppc@gmail.com')
  with check (((select auth.jwt()) ->> 'email') = 'palmersppc@gmail.com');

grant select, insert, update, delete on public.campaigns to authenticated;
grant select, insert, update, delete on public.campaign_executives to authenticated;

create or replace function public.triconex_assign_one(p_lead_id uuid)
returns table(lead_id uuid, lead_code text, assignment_type text, assigned_executive_id uuid, executive_name text, whatsapp_number text)
language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  v_lead public.leads%rowtype;
  v_week_start_local timestamp;
  v_week_start timestamptz;
  v_week_end timestamptz;
  v_total bigint;
  v_admin bigint;
  v_team bigint;
  v_admin_pct numeric;
  v_team_pct numeric;
  v_timezone text;
  v_admin_deficit numeric;
  v_team_deficit numeric;
  v_exec_id uuid;
  v_exec_name text;
  v_exec_phone text;
  v_type text;
  v_admin_flag boolean;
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

  select admin_percentage, executives_percentage, week_timezone
    into v_admin_pct, v_team_pct, v_timezone
  from public.crm_settings where id = 1;
  if v_admin_pct is null then raise exception 'Falta la configuracion del CRM'; end if;

  v_week_start_local := date_trunc('week', now() at time zone v_timezone);
  v_week_start := v_week_start_local at time zone v_timezone;
  v_week_end := (v_week_start_local + interval '1 week') at time zone v_timezone;

  select count(*) into v_total from public.leads l
    where l.assigned_at >= v_week_start and l.assigned_at < v_week_end
      and l.assignment_type in ('admin','executive');
  select count(*) into v_admin from public.leads l
    where l.assigned_at >= v_week_start and l.assigned_at < v_week_end
      and l.assignment_type = 'admin';
  select count(*) into v_team from public.leads l
    where l.assigned_at >= v_week_start and l.assigned_at < v_week_end
      and l.assignment_type = 'executive';

  v_admin_deficit := ((v_total + 1) * v_admin_pct / 100.0) - v_admin;
  v_team_deficit := ((v_total + 1) * v_team_pct / 100.0) - v_team;

  if v_admin_deficit >= v_team_deficit then
    v_type := 'admin';
    v_admin_flag := true;
  else
    select e.id, e.name, e.whatsapp_number into v_exec_id, v_exec_name, v_exec_phone
    from public.executives e
    where e.is_active = true
      and (
        v_lead.campaign_id is null
        or exists (
          select 1 from public.campaign_executives ce
          join public.campaigns c on c.id = ce.campaign_id
          where ce.campaign_id = v_lead.campaign_id
            and ce.executive_id = e.id
            and c.is_active = true
        )
      )
    order by
      (select count(*) from public.leads l
       where l.executive_id = e.id and l.assignment_type = 'executive'
         and l.assigned_at >= v_week_start and l.assigned_at < v_week_end) asc,
      e.last_assigned_at asc nulls first,
      e.created_at asc, e.id asc
    limit 1;

    if v_exec_id is null then
      v_type := 'pending';
      v_admin_flag := false;
    else
      v_type := 'executive';
      v_admin_flag := false;
    end if;
  end if;

  update public.leads set
    assignment_type = v_type,
    assigned_to_admin = v_admin_flag,
    executive_id = case when v_type = 'executive' then v_exec_id else null end,
    status = case when v_type = 'pending' then 'pendiente' else 'nuevo' end,
    assigned_at = case when v_type = 'pending' then null else now() end
  where id = p_lead_id;

  if v_type = 'executive' then
    update public.executives set last_assigned_at = now() where id = v_exec_id;
  end if;

  insert into public.assignment_history(lead_id, assignment_type, executive_id, assigned_to_admin, assigned_by)
  values (p_lead_id, v_type, case when v_type = 'executive' then v_exec_id else null end, v_admin_flag, 'system');

  return query select p_lead_id, v_lead.lead_code, v_type,
    case when v_type = 'executive' then v_exec_id else null end,
    case when v_type = 'executive' then v_exec_name else null end,
    case when v_type = 'executive' then v_exec_phone else null end;
end;
$function$;

drop function if exists public.triconex_register_lead(text,text,text,text,text,text,text,text);
create function public.triconex_register_lead(
  p_name text, p_phone text, p_source text default 'otro',
  p_comuna text default null, p_direccion text default null,
  p_service_type text default 'fibra_hogar', p_brand text default 'claro',
  p_notes text default null, p_campaign_id uuid default null
)
returns table(lead_id uuid, lead_code text, assignment_type text, assigned_executive_id uuid, executive_name text, whatsapp_number text)
language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare v_id uuid;
begin
  if p_name is null or length(trim(p_name)) not between 2 and 160 then raise exception 'Nombre invalido'; end if;
  if p_phone is null or length(trim(p_phone)) not between 6 and 40 then raise exception 'Telefono invalido'; end if;
  if coalesce(p_service_type, 'fibra_hogar') not in ('fibra_hogar','movil','duo','trio','otro') then raise exception 'Servicio invalido'; end if;
  if coalesce(p_brand, 'claro') not in ('claro','vtr','otra') then raise exception 'Marca invalida'; end if;
  if p_campaign_id is not null and not exists (
    select 1 from public.campaigns where id = p_campaign_id and is_active = true
  ) then raise exception 'Campaña no disponible'; end if;

  insert into public.leads(name, phone, comuna, direccion, service_type, brand, source, status,
    notes, assignment_type, assigned_to_admin, campaign_id)
  values (trim(p_name), trim(p_phone), nullif(trim(coalesce(p_comuna,'')),''),
    nullif(trim(coalesce(p_direccion,'')),''), coalesce(p_service_type,'fibra_hogar'),
    coalesce(p_brand,'claro'), coalesce(nullif(trim(p_source),''),'otro'), 'pendiente',
    nullif(trim(coalesce(p_notes,'')),''), 'pending', false, p_campaign_id)
  returning id into v_id;
  return query select * from public.triconex_assign_one(v_id);
end;
$function$;

revoke all on function public.triconex_register_lead(text,text,text,text,text,text,text,text,uuid) from public, anon, authenticated;
grant execute on function public.triconex_register_lead(text,text,text,text,text,text,text,text,uuid) to service_role;

create or replace function public.triconex_admin_reassign_lead(
  p_lead_id uuid, p_assignment_type text, p_executive_id uuid default null
)
returns void language plpgsql security invoker
set search_path = pg_catalog, public, pg_temp
as $function$
declare v_admin_email text;
begin
  select admin_email into v_admin_email from public.crm_settings where id = 1;
  if v_admin_email is null or lower(coalesce(auth.jwt() ->> 'email', '')) <> lower(v_admin_email) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if p_assignment_type not in ('admin', 'executive', 'pending') then
    raise exception 'Tipo de asignación inválido' using errcode = '22023';
  end if;
  if p_assignment_type = 'executive' then
    if p_executive_id is null or not exists (
      select 1 from public.executives where id = p_executive_id and is_active = true
    ) then raise exception 'Selecciona un ejecutivo activo' using errcode = '22023'; end if;
    if exists (select 1 from public.leads where id = p_lead_id and campaign_id is not null)
      and not exists (
        select 1 from public.leads l
        join public.campaigns c on c.id = l.campaign_id and c.is_active = true
        join public.campaign_executives ce on ce.campaign_id = c.id and ce.executive_id = p_executive_id
        where l.id = p_lead_id
      ) then raise exception 'El ejecutivo no pertenece a la campaña de este prospecto' using errcode = '22023'; end if;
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
    p_assignment_type = 'admin', 'admin');
end;
$function$;

grant execute on function public.triconex_admin_reassign_lead(uuid,text,uuid) to authenticated;
