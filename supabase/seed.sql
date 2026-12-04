-- Local development only (runs on `supabase db reset`). Replace with your own
-- Google account's email to sign in to the local stack as an Admin.
insert into public.allowed_users (email, is_admin) values
  ('admin@example.org', true)
on conflict (email) do nothing;

insert into public.glossary_terms (term, priority) values
  ('OSUBB', 1),
  ('Consiliul Director', 10),
  ('proces-verbal', 10)
on conflict do nothing;
