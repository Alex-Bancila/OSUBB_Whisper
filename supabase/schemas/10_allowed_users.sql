-- The allow-list: who may use the app, and who is an Admin.
-- Keyed by email because people are added before their first sign-in.
create table public.allowed_users (
  email text primary key
    check (email = lower(email) and email like '%_@_%'),
  is_admin boolean not null default false,
  added_at timestamptz not null default now()
);

create or replace function private.is_allowed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.allowed_users a
    where a.email = (select private.caller_email())
  );
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.allowed_users a
    where a.email = (select private.caller_email()) and a.is_admin
  );
$$;

revoke execute on function private.caller_email() from public, anon;
revoke execute on function private.is_allowed() from public, anon;
revoke execute on function private.is_admin() from public, anon;
grant execute on function private.caller_email() to authenticated;
grant execute on function private.is_allowed() to authenticated;
grant execute on function private.is_admin() to authenticated;

alter table public.allowed_users enable row level security;

revoke all on table public.allowed_users from anon, authenticated;
grant select, insert, update, delete on table public.allowed_users to authenticated;
grant select, insert, update, delete on table public.allowed_users to service_role;

-- Everyone may see their own row (that is how the app checks access); Admins see all.
create policy "allowed_users: read own row, or all as Admin"
  on public.allowed_users for select
  to authenticated
  using (email = (select private.caller_email()) or (select private.is_admin()));

create policy "allowed_users: Admins add"
  on public.allowed_users for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "allowed_users: Admins change"
  on public.allowed_users for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "allowed_users: Admins remove"
  on public.allowed_users for delete
  to authenticated
  using ((select private.is_admin()));

-- Optional second layer: refuses to create an account for an email that is not
-- on the allow-list. Enable it in the dashboard under Authentication > Hooks
-- ("Before User Created", Postgres function private.hook_before_user_created).
-- It only runs when an account is first created, so the policies above remain
-- the real control.
create or replace function private.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.allowed_users a
    where a.email = lower(event -> 'user' ->> 'email')
  ) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'Această adresă nu are acces la aplicație.'
    )
  );
end;
$$;

revoke execute on function private.hook_before_user_created(jsonb) from public, anon, authenticated;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.hook_before_user_created(jsonb) to supabase_auth_admin;
