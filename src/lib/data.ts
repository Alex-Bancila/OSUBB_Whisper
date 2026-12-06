import type { TranscriptEntry } from "@/domain/transcript";
import {
  entryToRow,
  rowToEntry,
  sortEntries,
  type EntryRow,
} from "@/meeting/rows";
import { fetchAllPages } from "./paging";
import { browserSupabase } from "./supabase/browser";

// Browser-side data access. Row Level Security decides what each call may see
// or change; these functions only shape the data.

export type Meeting = {
  id: string;
  title: string;
  operatorId: string;
  startedAt: number;
  endedAt: number | null;
  activeDeviceId: string | null;
};

export type GlossaryTerm = {
  id: number;
  term: string;
  note: string | null;
  priority: number;
};

export type AllowedUser = { email: string; isAdmin: boolean; addedAt: number };

type MeetingRow = {
  id: string;
  title: string;
  operator_id: string;
  started_at: string;
  ended_at: string | null;
  active_device_id: string | null;
};

const MEETING_COLUMNS =
  "id, title, operator_id, started_at, ended_at, active_device_id";

function toMeeting(row: MeetingRow): Meeting {
  return {
    id: row.id,
    title: row.title,
    operatorId: row.operator_id,
    startedAt: new Date(row.started_at).getTime(),
    endedAt: row.ended_at === null ? null : new Date(row.ended_at).getTime(),
    activeDeviceId: row.active_device_id,
  };
}

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

function checkRows<T>(result: {
  data: T[] | null;
  error: { message: string } | null;
}): T[] {
  if (result.error) throw new Error(result.error.message);
  return result.data ?? [];
}

const db = () => browserSupabase();

// ---------------------------------------------------------------- access

export async function myAccess(
  email: string,
): Promise<{ allowed: boolean; isAdmin: boolean }> {
  const row = check(
    await db()
      .from("allowed_users")
      .select("is_admin")
      .eq("email", email.toLowerCase())
      .maybeSingle(),
  );
  return { allowed: row !== null, isAdmin: row?.is_admin === true };
}

export async function accessToken(): Promise<string> {
  const { data } = await db().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("not_signed_in");
  return token;
}

// ---------------------------------------------------------------- Meetings

export async function listMeetings(): Promise<Meeting[]> {
  const rows = await fetchAllPages(async (from, to) =>
    checkRows(
      await db()
        .from("meetings")
        .select(MEETING_COLUMNS)
        .order("started_at", { ascending: false })
        .order("id")
        .range(from, to),
    ),
  );
  return (rows as MeetingRow[]).map(toMeeting);
}

export async function getMeeting(id: string): Promise<Meeting | null> {
  const row = check(
    await db()
      .from("meetings")
      .select(MEETING_COLUMNS)
      .eq("id", id)
      .maybeSingle(),
  );
  return row ? toMeeting(row as MeetingRow) : null;
}

export async function createMeeting(
  title: string,
  deviceId: string,
): Promise<Meeting> {
  const row = check(
    await db()
      .from("meetings")
      .insert({ title, active_device_id: deviceId })
      .select(MEETING_COLUMNS)
      .single(),
  );
  return toMeeting(row as MeetingRow);
}

/** This laptop takes over running the Meeting. */
export async function claimMeeting(
  id: string,
  deviceId: string,
): Promise<void> {
  check(
    await db()
      .from("meetings")
      .update({ active_device_id: deviceId })
      .eq("id", id),
  );
}

export async function endMeeting(id: string, at: number): Promise<void> {
  check(
    await db()
      .from("meetings")
      .update({ ended_at: new Date(at).toISOString(), active_device_id: null })
      .eq("id", id),
  );
}

export async function deleteMeeting(id: string): Promise<void> {
  check(await db().from("meetings").delete().eq("id", id));
}

// ---------------------------------------------------------------- Transcript

export async function loadEntries(
  meetingId: string,
): Promise<TranscriptEntry[]> {
  // A long Meeting has well over 1,000 entries; read them all, in pages.
  const rows = await fetchAllPages(async (from, to) =>
    checkRows(
      await db()
        .from("transcript_entries")
        .select("id, meeting_id, kind, started_at, ended_at, speaker, text")
        .eq("meeting_id", meetingId)
        .order("started_at")
        .order("id")
        .range(from, to),
    ),
  );
  return sortEntries((rows as EntryRow[]).map(rowToEntry));
}

export async function saveEntries(
  meetingId: string,
  entries: TranscriptEntry[],
): Promise<void> {
  const rows = entries.map((e) => ({
    ...entryToRow(meetingId, e),
    updated_at: new Date().toISOString(),
  }));
  check(await db().from("transcript_entries").upsert(rows));
}

/** A Correction: the new text replaces the old one. */
export async function correctParagraph(
  id: string,
  text: string,
): Promise<void> {
  check(
    await db()
      .from("transcript_entries")
      .update({ text, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("kind", "paragraph"),
  );
}

// ---------------------------------------------------------------- Glossary

export async function listGlossary(): Promise<GlossaryTerm[]> {
  const rows = await fetchAllPages(async (from, to) =>
    checkRows(
      await db()
        .from("glossary_terms")
        .select("id, term, note, priority")
        .order("priority")
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
  );
  return rows as GlossaryTerm[];
}

export async function addGlossaryTerm(
  term: string,
  note: string | null,
  priority: number,
): Promise<void> {
  check(
    await db()
      .from("glossary_terms")
      .insert({ term: term.trim(), note, priority }),
  );
}

export async function updateGlossaryTerm(
  id: number,
  changes: Partial<Omit<GlossaryTerm, "id">>,
): Promise<void> {
  check(await db().from("glossary_terms").update(changes).eq("id", id));
}

export async function removeGlossaryTerm(id: number): Promise<void> {
  check(await db().from("glossary_terms").delete().eq("id", id));
}

// ---------------------------------------------------------------- allow-list (Admins)

export async function listAllowedUsers(): Promise<AllowedUser[]> {
  const rows = await fetchAllPages(async (from, to) =>
    checkRows(
      await db()
        .from("allowed_users")
        .select("email, is_admin, added_at")
        .order("email")
        .range(from, to),
    ),
  );
  return (rows as { email: string; is_admin: boolean; added_at: string }[]).map(
    (r) => ({
      email: r.email,
      isAdmin: r.is_admin,
      addedAt: new Date(r.added_at).getTime(),
    }),
  );
}

export async function addAllowedUser(
  email: string,
  isAdmin: boolean,
): Promise<void> {
  check(
    await db()
      .from("allowed_users")
      .insert({ email: email.trim().toLowerCase(), is_admin: isAdmin }),
  );
}

export async function setAdmin(email: string, isAdmin: boolean): Promise<void> {
  check(
    await db()
      .from("allowed_users")
      .update({ is_admin: isAdmin })
      .eq("email", email),
  );
}

export async function removeAllowedUser(email: string): Promise<void> {
  check(await db().from("allowed_users").delete().eq("email", email));
}
