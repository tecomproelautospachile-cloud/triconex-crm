-- Persistent public-form rate limiting. Fingerprints are HMACs; raw IPs are never stored.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists private.lead_rate_limits (
  fingerprint text primary key check (fingerprint ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0),
  updated_at timestamptz not null default now()
);
alter table private.lead_rate_limits enable row level security;
revoke all on private.lead_rate_limits from public, anon, authenticated, service_role;

create or replace function public.triconex_check_lead_rate_limit(p_fingerprint text)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
declare
  v_count integer;
begin
  if p_fingerprint is null or p_fingerprint !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid rate limit fingerprint' using errcode = '22023';
  end if;

  insert into private.lead_rate_limits as limits
    (fingerprint, window_started_at, request_count, updated_at)
  values
    (p_fingerprint, now(), 1, now())
  on conflict (fingerprint) do update
    set window_started_at = case
          when limits.window_started_at <= now() - interval '10 minutes' then now()
          else limits.window_started_at
        end,
        request_count = case
          when limits.window_started_at <= now() - interval '10 minutes' then 1
          else limits.request_count + 1
        end,
        updated_at = now()
  returning request_count into v_count;

  -- Opportunistic bounded cleanup; never blocks the admission decision.
  if mod(extract(epoch from clock_timestamp())::bigint, 100) = 0 then
    delete from private.lead_rate_limits
    where updated_at < now() - interval '2 days';
  end if;

  return v_count <= 8;
end;
$$;

revoke all on function public.triconex_check_lead_rate_limit(text) from public, anon, authenticated;
grant execute on function public.triconex_check_lead_rate_limit(text) to service_role;
