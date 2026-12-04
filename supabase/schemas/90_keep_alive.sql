-- Called a few times a day by the Worker's scheduled run so the Free plan does
-- not pause the project between Meetings (decision 24). It reads no data, so
-- it is safe to call with the publishable key.
create or replace function public.keep_alive()
returns boolean
language sql
stable
set search_path = ''
as $$
  select true;
$$;

revoke execute on function public.keep_alive() from public;
grant execute on function public.keep_alive() to anon, authenticated;
