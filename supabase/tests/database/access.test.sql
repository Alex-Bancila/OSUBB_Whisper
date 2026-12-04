-- Who can see and change what. Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(27);

-- Start from empty tables, whatever the seed added (rolled back at the end).
delete from public.transcript_entries;
delete from public.meetings;
delete from public.glossary_terms;
delete from public.allowed_users;

-- People: Ana and Bogdan are allowed, Cora is an Admin, Dan is not on the allow-list.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@example.org'),
  ('00000000-0000-0000-0000-00000000000b', 'bogdan@example.org'),
  ('00000000-0000-0000-0000-00000000000c', 'cora@example.org'),
  ('00000000-0000-0000-0000-00000000000d', 'dan@example.org');
insert into public.allowed_users (email, is_admin) values
  ('ana@example.org', false),
  ('bogdan@example.org', false),
  ('cora@example.org', true);

-- ---------------------------------------------------------------- Ana (Operator)
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000000a","email":"Ana@Example.org","role":"authenticated"}', true);

select lives_ok(
  $$ insert into public.meetings (id, title) values ('10000000-0000-0000-0000-000000000001', 'Consiliu') $$,
  'an allowed user starts a Meeting as its Operator');
select is((select operator_id from public.meetings where id = '10000000-0000-0000-0000-000000000001'),
  '00000000-0000-0000-0000-00000000000a'::uuid, 'the Operator defaults to the caller');
select lives_ok(
  $$ insert into public.transcript_entries (id, meeting_id, kind, started_at, ended_at, speaker, text)
     values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
             'paragraph', now(), now(), 1, 'Bună ziua') $$,
  'the Operator adds a paragraph');
select lives_ok(
  $$ update public.transcript_entries set text = 'Bună ziua tuturor'
     where id = '20000000-0000-0000-0000-000000000001' $$,
  'the Operator makes a Correction');
select is((select text from public.transcript_entries where id = '20000000-0000-0000-0000-000000000001'),
  'Bună ziua tuturor', 'the Correction replaced the text');
select throws_ok(
  $$ insert into public.meetings (title, operator_id) values ('Fals', '00000000-0000-0000-0000-00000000000b') $$,
  '42501', null, 'nobody starts a Meeting in someone else''s name');
select is((select count(*)::int from public.allowed_users), 1, 'a non-Admin sees only their own allow-list row');
select throws_ok(
  $$ insert into public.allowed_users (email) values ('eve@example.org') $$,
  '42501', null, 'a non-Admin cannot add to the allow-list');
select lives_ok(
  $$ insert into public.glossary_terms (term) values ('OSUBB') $$,
  'an allowed user adds a Glossary term');
select throws_ok(
  $$ insert into public.glossary_terms (term) values ('  osubb ') $$,
  '23505', null, 'the Glossary refuses a duplicate that differs only in case and spaces');
select throws_ok(
  $$ insert into public.transcript_entries (id, meeting_id, kind, started_at, ended_at)
     values ('20000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000001',
             'paragraph', now(), now()) $$,
  '23514', null, 'a paragraph needs text');

-- ---------------------------------------------------------------- Bogdan (allowed, not the Operator)
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000000b","email":"bogdan@example.org","role":"authenticated"}', true);

select is((select count(*)::int from public.meetings), 0, 'another allowed user cannot see the Meeting');
select is((select count(*)::int from public.transcript_entries), 0, '... nor its Transcript');
update public.transcript_entries set text = 'hacked' where id = '20000000-0000-0000-0000-000000000001';
select throws_ok(
  $$ insert into public.transcript_entries (id, meeting_id, kind, started_at)
     values ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001',
             'speaker_labels_restart', now()) $$,
  '42501', null, '... nor add to it');
select is((select count(*)::int from public.glossary_terms), 1, 'every allowed user shares the Glossary');

-- ---------------------------------------------------------------- Dan (not on the allow-list)
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000000d","email":"dan@example.org","role":"authenticated"}', true);

select throws_ok(
  $$ insert into public.meetings (title) values ('Intrus') $$,
  '42501', null, 'someone not on the allow-list cannot start a Meeting');
select is((select count(*)::int from public.glossary_terms), 0, '... nor read the Glossary');
select is((select count(*)::int from public.allowed_users), 0, '... nor see the allow-list');

-- ---------------------------------------------------------------- Cora (Admin)
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000000c","email":"cora@example.org","role":"authenticated"}', true);

select is((select text from public.transcript_entries where id = '20000000-0000-0000-0000-000000000001'),
  'Bună ziua tuturor', 'an Admin can open any Transcript, and Bogdan''s change did nothing');
select is((select count(*)::int from public.allowed_users), 3, 'an Admin sees the whole allow-list');
select lives_ok(
  $$ delete from public.allowed_users where email = 'ana@example.org' $$,
  'an Admin removes someone from the allow-list');

-- ---------------------------------------------------------------- Ana after removal
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000000a","email":"ana@example.org","role":"authenticated"}', true);

select is((select count(*)::int from public.meetings), 0,
  'once removed from the allow-list, the Operator loses access even to their own Meeting');

-- ---------------------------------------------------------------- Anonymous
reset role;
set local role anon;

select throws_ok($$ select * from public.meetings $$, '42501', null, 'anonymous callers cannot read Meetings');
select throws_ok($$ select private.is_allowed() $$, '42501', null, 'anonymous callers cannot use the access checks');
select is(public.keep_alive(), true, 'anonymous callers can run the keep-alive query');

-- ---------------------------------------------------------------- Sign-up hook
reset role;

select is(private.hook_before_user_created('{"user":{"email":"Bogdan@Example.org"}}'::jsonb), '{}'::jsonb,
  'the sign-up hook lets an allowed email through');
select is(private.hook_before_user_created('{"user":{"email":"dan@example.org"}}'::jsonb) -> 'error' ->> 'http_code',
  '403', 'the sign-up hook refuses an email not on the allow-list');

select * from finish();
rollback;
