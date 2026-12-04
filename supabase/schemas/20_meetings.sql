-- A Meeting and its Transcript. Only the Operator who started a Meeting and
-- Admins may open, continue, correct, export or delete it (CONTEXT.md).
create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  operator_id uuid not null default auth.uid() references auth.users (id) on delete restrict,
  started_at timestamptz not null default now(),
  -- Null until someone presses End. A Meeting never ends by itself.
  ended_at timestamptz check (ended_at is null or ended_at >= started_at),
  -- The laptop currently running the Meeting; continuing elsewhere takes it over.
  active_device_id text,
  created_at timestamptz not null default now()
);

create index meetings_operator_id_idx on public.meetings (operator_id);

-- One row per Transcript entry. Ids are made in the browser so an entry can be
-- saved again (upsert) as it grows.
create table public.transcript_entries (
  id uuid primary key,
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  kind text not null check (kind in ('paragraph', 'pause', 'gap', 'speaker_labels_restart')),
  started_at timestamptz not null,
  ended_at timestamptz check (ended_at is null or ended_at >= started_at),
  -- Speaker label number from the engine; never a name.
  speaker smallint check (speaker is null or speaker between 1 and 99),
  text text,
  updated_at timestamptz not null default now(),
  check (
    case kind
      when 'paragraph' then text is not null and ended_at is not null
      when 'pause' then text is null and speaker is null
      when 'gap' then text is null and speaker is null and ended_at is not null
      when 'speaker_labels_restart' then text is null and speaker is null and ended_at is null
    end
  )
);

create index transcript_entries_meeting_started_idx on public.transcript_entries (meeting_id, started_at);

create or replace function private.can_open_meeting(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select private.is_allowed()) and exists (
    select 1 from public.meetings m
    where m.id = target
      and (m.operator_id = (select auth.uid()) or (select private.is_admin()))
  );
$$;

revoke execute on function private.can_open_meeting(uuid) from public, anon;
grant execute on function private.can_open_meeting(uuid) to authenticated;

alter table public.meetings enable row level security;
alter table public.transcript_entries enable row level security;

revoke all on table public.meetings from anon, authenticated;
revoke all on table public.transcript_entries from anon, authenticated;
grant select, insert, update, delete on table public.meetings to authenticated;
grant select, insert, update, delete on table public.transcript_entries to authenticated;
grant select, insert, update, delete on table public.meetings to service_role;
grant select, insert, update, delete on table public.transcript_entries to service_role;

create policy "meetings: Operator or Admin reads"
  on public.meetings for select
  to authenticated
  using (
    (select private.is_allowed())
    and (operator_id = (select auth.uid()) or (select private.is_admin()))
  );

create policy "meetings: allowed users start their own"
  on public.meetings for insert
  to authenticated
  with check ((select private.is_allowed()) and operator_id = (select auth.uid()));

create policy "meetings: Operator or Admin changes"
  on public.meetings for update
  to authenticated
  using (
    (select private.is_allowed())
    and (operator_id = (select auth.uid()) or (select private.is_admin()))
  )
  with check (
    (select private.is_allowed())
    and (operator_id = (select auth.uid()) or (select private.is_admin()))
  );

create policy "meetings: Operator or Admin deletes"
  on public.meetings for delete
  to authenticated
  using (
    (select private.is_allowed())
    and (operator_id = (select auth.uid()) or (select private.is_admin()))
  );

create policy "transcript_entries: readable with the Meeting"
  on public.transcript_entries for select
  to authenticated
  using ((select private.can_open_meeting(meeting_id)));

create policy "transcript_entries: added with the Meeting"
  on public.transcript_entries for insert
  to authenticated
  with check ((select private.can_open_meeting(meeting_id)));

create policy "transcript_entries: changed with the Meeting"
  on public.transcript_entries for update
  to authenticated
  using ((select private.can_open_meeting(meeting_id)))
  with check ((select private.can_open_meeting(meeting_id)));

create policy "transcript_entries: deleted with the Meeting"
  on public.transcript_entries for delete
  to authenticated
  using ((select private.can_open_meeting(meeting_id)));
