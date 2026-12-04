SET local check_function_bodies = off;

CREATE SCHEMA "private";

CREATE TABLE "public"."allowed_users" (
  "email"    text                     NOT NULL,
  "is_admin" boolean                  NOT NULL DEFAULT false,
  "added_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "allowed_users_email_check" CHECK (((email = lower(email)) AND (email ~~ '%_@_%'::text))),
  CONSTRAINT "allowed_users_pkey" PRIMARY KEY (email)
);

ALTER TABLE "public"."allowed_users"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."allowed_users" FROM "anon";

CREATE TABLE "public"."glossary_terms" (
  "id"         bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  "term"       text                     NOT NULL,
  "note"       text,
  "priority"   integer                  NOT NULL DEFAULT 100,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "glossary_terms_pkey" PRIMARY KEY (id),
  CONSTRAINT "glossary_terms_term_check" CHECK (((char_length(btrim(term)) >= 1) AND (char_length(btrim(term)) <= 200)))
);

ALTER TABLE "public"."glossary_terms"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."glossary_terms" FROM "anon";

CREATE TABLE "public"."meetings" (
  "id"               uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "title"            text                     NOT NULL,
  "started_at"       timestamp with time zone NOT NULL DEFAULT now(),
  "ended_at"         timestamp with time zone,
  "active_device_id" text,
  "created_at"       timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "meetings_check" CHECK (((ended_at IS NULL) OR (ended_at >= started_at))),
  CONSTRAINT "meetings_pkey" PRIMARY KEY (id),
  CONSTRAINT "meetings_title_check" CHECK (((char_length(title) >= 1) AND (char_length(title) <= 200))),
  "operator_id"      uuid                     NOT NULL DEFAULT auth.uid()
);

ALTER TABLE "public"."meetings"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."meetings" FROM "anon";

CREATE TABLE "public"."transcript_entries" (
  "id"         uuid                     NOT NULL,
  "meeting_id" uuid                     NOT NULL,
  "kind"       text                     NOT NULL,
  "started_at" timestamp with time zone NOT NULL,
  "ended_at"   timestamp with time zone,
  "speaker"    smallint,
  "text"       text,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "transcript_entries_check1" CHECK (
CASE kind
    WHEN 'paragraph'::text THEN ((text IS NOT NULL) AND (ended_at IS NOT NULL))
    WHEN 'pause'::text THEN ((text IS NULL) AND (speaker IS NULL))
    WHEN 'gap'::text THEN ((text IS NULL) AND (speaker IS NULL) AND (ended_at IS NOT NULL))
    WHEN 'speaker_labels_restart'::text THEN ((text IS NULL) AND (speaker IS NULL) AND (ended_at IS NULL))
    ELSE NULL::boolean
END),
  CONSTRAINT "transcript_entries_check" CHECK (((ended_at IS NULL) OR (ended_at >= started_at))),
  CONSTRAINT "transcript_entries_kind_check" CHECK ((kind = ANY (ARRAY['paragraph'::text, 'pause'::text, 'gap'::text, 'speaker_labels_restart'::text]))),
  CONSTRAINT "transcript_entries_pkey" PRIMARY KEY (id),
  CONSTRAINT "transcript_entries_speaker_check" CHECK (((speaker IS NULL) OR ((speaker >= 1) AND (speaker <= 99))))
);

ALTER TABLE "public"."transcript_entries"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."transcript_entries" FROM "anon";

REVOKE ALL ON SEQUENCE "public"."glossary_terms_id_seq" FROM "anon";

CREATE OR REPLACE FUNCTION private.caller_email()
  RETURNS text
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
  select lower(nullif((select auth.jwt()) ->> 'email', ''));
$function$;

CREATE OR REPLACE FUNCTION private.can_open_meeting (
  target uuid
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
  select (select private.is_allowed()) and exists (
    select 1 from public.meetings m
    where m.id = target
      and (m.operator_id = (select auth.uid()) or (select private.is_admin()))
  );
$function$;

CREATE OR REPLACE FUNCTION private.hook_before_user_created (
  event jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION private.is_admin()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
  select exists (
    select 1 from public.allowed_users a
    where a.email = (select private.caller_email()) and a.is_admin
  );
$function$;

CREATE OR REPLACE FUNCTION private.is_allowed()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
  select exists (
    select 1 from public.allowed_users a
    where a.email = (select private.caller_email())
  );
$function$;

CREATE OR REPLACE FUNCTION public.keep_alive()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
  select true;
$function$;

ALTER TABLE "public"."transcript_entries"
  ADD CONSTRAINT "transcript_entries_meeting_id_fkey" FOREIGN KEY (meeting_id) REFERENCES public.meetings(id) ON DELETE CASCADE;

CREATE UNIQUE INDEX glossary_terms_term_key ON public.glossary_terms USING btree (lower(btrim(term)));

CREATE INDEX transcript_entries_meeting_started_idx ON public.transcript_entries USING btree (meeting_id, started_at);

CREATE POLICY "allowed_users: Admins add" ON "public"."allowed_users"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (( SELECT private.is_admin() AS is_admin));

CREATE POLICY "allowed_users: Admins change" ON "public"."allowed_users"
  FOR UPDATE
  TO "authenticated"
  USING (( SELECT private.is_admin() AS is_admin))
  WITH CHECK (( SELECT private.is_admin() AS is_admin));

CREATE POLICY "allowed_users: Admins remove" ON "public"."allowed_users"
  FOR DELETE
  TO "authenticated"
  USING (( SELECT private.is_admin() AS is_admin));

CREATE POLICY "allowed_users: read own row, or all as Admin" ON "public"."allowed_users"
  FOR SELECT
  TO "authenticated"
  USING (((email = ( SELECT private.caller_email() AS caller_email)) OR ( SELECT private.is_admin() AS is_admin)));

CREATE POLICY "glossary_terms: allowed users add" ON "public"."glossary_terms"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (( SELECT private.is_allowed() AS is_allowed));

CREATE POLICY "glossary_terms: allowed users change" ON "public"."glossary_terms"
  FOR UPDATE
  TO "authenticated"
  USING (( SELECT private.is_allowed() AS is_allowed))
  WITH CHECK (( SELECT private.is_allowed() AS is_allowed));

CREATE POLICY "glossary_terms: allowed users read" ON "public"."glossary_terms"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_allowed() AS is_allowed));

CREATE POLICY "glossary_terms: allowed users remove" ON "public"."glossary_terms"
  FOR DELETE
  TO "authenticated"
  USING (( SELECT private.is_allowed() AS is_allowed));

CREATE POLICY "transcript_entries: added with the Meeting" ON "public"."transcript_entries"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (( SELECT private.can_open_meeting(transcript_entries.meeting_id) AS can_open_meeting));

CREATE POLICY "transcript_entries: changed with the Meeting" ON "public"."transcript_entries"
  FOR UPDATE
  TO "authenticated"
  USING (( SELECT private.can_open_meeting(transcript_entries.meeting_id) AS can_open_meeting))
  WITH CHECK (( SELECT private.can_open_meeting(transcript_entries.meeting_id) AS can_open_meeting));

CREATE POLICY "transcript_entries: deleted with the Meeting" ON "public"."transcript_entries"
  FOR DELETE
  TO "authenticated"
  USING (( SELECT private.can_open_meeting(transcript_entries.meeting_id) AS can_open_meeting));

CREATE POLICY "transcript_entries: readable with the Meeting" ON "public"."transcript_entries"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.can_open_meeting(transcript_entries.meeting_id) AS can_open_meeting));

REVOKE ALL ON FUNCTION "private"."caller_email"() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "private"."caller_email"() TO "authenticated";

REVOKE ALL ON FUNCTION "private"."can_open_meeting"(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "private"."can_open_meeting"(uuid) TO "authenticated";

REVOKE ALL ON FUNCTION "private"."hook_before_user_created"(jsonb) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "private"."hook_before_user_created"(jsonb) TO "supabase_auth_admin";

REVOKE ALL ON FUNCTION "private"."is_admin"() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "private"."is_admin"() TO "authenticated";

REVOKE ALL ON FUNCTION "private"."is_allowed"() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "private"."is_allowed"() TO "authenticated";

REVOKE ALL ON FUNCTION "public"."keep_alive"() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."keep_alive"() TO "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."keep_alive"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."keep_alive"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."keep_alive"() TO "service_role";

GRANT USAGE ON SCHEMA "private" TO "authenticated", "supabase_auth_admin";

REVOKE ALL ON SEQUENCE "public"."glossary_terms_id_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."glossary_terms_id_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."glossary_terms_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."glossary_terms_id_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."glossary_terms_id_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."glossary_terms_id_seq" TO "service_role";

REVOKE ALL ON TABLE "public"."allowed_users" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."allowed_users" TO "authenticated";

REVOKE ALL ON TABLE "public"."allowed_users" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."allowed_users" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."allowed_users" TO "service_role";

REVOKE ALL ON TABLE "public"."glossary_terms" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."glossary_terms" TO "authenticated";

REVOKE ALL ON TABLE "public"."glossary_terms" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."glossary_terms" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."glossary_terms" TO "service_role";

REVOKE ALL ON TABLE "public"."meetings" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."meetings" TO "authenticated";

REVOKE ALL ON TABLE "public"."meetings" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."meetings" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."meetings" TO "service_role";

REVOKE ALL ON TABLE "public"."transcript_entries" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."transcript_entries" TO "authenticated";

REVOKE ALL ON TABLE "public"."transcript_entries" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."transcript_entries" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."transcript_entries" TO "service_role";

ALTER TABLE "public"."meetings"
  ADD CONSTRAINT "meetings_operator_id_fkey" FOREIGN KEY (operator_id) REFERENCES auth.users(id) ON DELETE RESTRICT;

CREATE INDEX meetings_operator_id_idx ON public.meetings USING btree (operator_id);

CREATE POLICY "meetings: Operator or Admin changes" ON "public"."meetings"
  FOR UPDATE
  TO "authenticated"
  USING ((( SELECT private.is_allowed() AS is_allowed) AND ((operator_id = ( SELECT auth.uid() AS uid)) OR ( SELECT private.is_admin() AS is_admin))))
  WITH CHECK ((( SELECT private.is_allowed() AS is_allowed) AND ((operator_id = ( SELECT auth.uid() AS uid)) OR ( SELECT private.is_admin() AS is_admin))));

CREATE POLICY "meetings: Operator or Admin deletes" ON "public"."meetings"
  FOR DELETE
  TO "authenticated"
  USING ((( SELECT private.is_allowed() AS is_allowed) AND ((operator_id = ( SELECT auth.uid() AS uid)) OR ( SELECT private.is_admin() AS is_admin))));

CREATE POLICY "meetings: Operator or Admin reads" ON "public"."meetings"
  FOR SELECT
  TO "authenticated"
  USING ((( SELECT private.is_allowed() AS is_allowed) AND ((operator_id = ( SELECT auth.uid() AS uid)) OR ( SELECT private.is_admin() AS is_admin))));

CREATE POLICY "meetings: allowed users start their own" ON "public"."meetings"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((( SELECT private.is_allowed() AS is_allowed) AND (operator_id = ( SELECT auth.uid() AS uid))));
