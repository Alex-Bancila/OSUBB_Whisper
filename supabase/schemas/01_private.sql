-- Access checks used by Row Level Security. They live in a schema the Data API
-- does not expose, so they cannot be called through the API. They are
-- SECURITY DEFINER so a policy on allowed_users can read allowed_users without
-- recursing; each one only ever answers about the calling user.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- The caller's email from their verified access token, lower-cased. Never
-- user_metadata: users can edit that.
create or replace function private.caller_email()
returns text
language sql
stable
set search_path = ''
as $$
  select lower(nullif((select auth.jwt()) ->> 'email', ''));
$$;
