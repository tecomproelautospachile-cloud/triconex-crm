-- Return the leads currently assigned to one executive during the current
-- CRM week. The result is filtered using the timezone configured in settings.
create or replace function public.triconex_executive_weekly_leads(p_executive_id uuid)
returns setof public.leads
language sql
stable
security invoker
set search_path = pg_catalog, public, pg_temp
as $function$
  with configured_week as (
    select week_timezone
    from public.crm_settings
    where id = 1
  ), bounds as (
    select date_trunc('week', now() at time zone week_timezone) at time zone week_timezone as week_start,
           (date_trunc('week', now() at time zone week_timezone) + interval '1 week') at time zone week_timezone as week_end
    from configured_week
  )
  select l.*
  from public.leads l
  cross join bounds b
  where l.assignment_type = 'executive'
    and l.executive_id = p_executive_id
    and l.assigned_at >= b.week_start
    and l.assigned_at < b.week_end
  order by l.assigned_at desc, l.id;
$function$;

revoke all on function public.triconex_executive_weekly_leads(uuid) from public;
grant execute on function public.triconex_executive_weekly_leads(uuid) to anon, authenticated, service_role;

