create extension if not exists pg_trgm with schema extensions;

create index if not exists leads_name_trgm_idx
  on public.leads using gin (name extensions.gin_trgm_ops);
create index if not exists leads_phone_trgm_idx
  on public.leads using gin (phone extensions.gin_trgm_ops);
create index if not exists leads_code_trgm_idx
  on public.leads using gin (lead_code extensions.gin_trgm_ops);
create index if not exists leads_comuna_trgm_idx
  on public.leads using gin (comuna extensions.gin_trgm_ops);
