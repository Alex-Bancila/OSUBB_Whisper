-- The Glossary: names and terms Transcripts should spell correctly.
-- Anyone on the allow-list may edit it.
create table public.glossary_terms (
  id bigint generated always as identity primary key,
  term text not null check (char_length(btrim(term)) between 1 and 200),
  note text,
  -- Earlier terms win when the engine's context budget runs out.
  priority integer not null default 100,
  created_at timestamptz not null default now()
);

create unique index glossary_terms_term_key on public.glossary_terms (lower(btrim(term)));

alter table public.glossary_terms enable row level security;

revoke all on table public.glossary_terms from anon, authenticated;
grant select, insert, update, delete on table public.glossary_terms to authenticated;
grant select, insert, update, delete on table public.glossary_terms to service_role;
revoke all on sequence public.glossary_terms_id_seq from anon;

create policy "glossary_terms: allowed users read"
  on public.glossary_terms for select
  to authenticated
  using ((select private.is_allowed()));

create policy "glossary_terms: allowed users add"
  on public.glossary_terms for insert
  to authenticated
  with check ((select private.is_allowed()));

create policy "glossary_terms: allowed users change"
  on public.glossary_terms for update
  to authenticated
  using ((select private.is_allowed()))
  with check ((select private.is_allowed()));

create policy "glossary_terms: allowed users remove"
  on public.glossary_terms for delete
  to authenticated
  using ((select private.is_allowed()));
