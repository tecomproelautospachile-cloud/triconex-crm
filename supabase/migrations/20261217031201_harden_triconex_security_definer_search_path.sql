alter function public.triconex_admin_reassign_lead(uuid, text, uuid)
  set search_path = pg_catalog, public, pg_temp;

alter function public.triconex_assign_one(uuid)
  set search_path = pg_catalog, public, pg_temp;

alter function public.triconex_on_executive_activated()
  set search_path = pg_catalog, public, pg_temp;

alter function public.triconex_process_pending_leads()
  set search_path = pg_catalog, public, pg_temp;

alter function public.triconex_register_lead(text, text, text, text, text, text, text, text)
  set search_path = pg_catalog, public, pg_temp;
