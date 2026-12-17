drop trigger if exists triconex_campaigns_set_updated_at on public.campaigns;
create trigger triconex_campaigns_set_updated_at
before update on public.campaigns
for each row execute function public.triconex_set_updated_at();
