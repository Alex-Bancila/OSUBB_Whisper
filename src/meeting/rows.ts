import type { TranscriptEntry } from "@/domain/transcript";

// Transcript entries as stored in public.transcript_entries.

export type EntryRow = {
  id: string;
  meeting_id: string;
  kind: "paragraph" | "pause" | "gap" | "speaker_labels_restart";
  started_at: string;
  ended_at: string | null;
  speaker: number | null;
  text: string | null;
};

const iso = (ms: number) => new Date(ms).toISOString();
const ms = (value: string) => new Date(value).getTime();

export function entryToRow(
  meetingId: string,
  entry: TranscriptEntry,
): EntryRow {
  const base = {
    id: entry.id,
    meeting_id: meetingId,
    started_at: iso(entry.startedAt),
  };
  switch (entry.kind) {
    case "paragraph":
      return {
        ...base,
        kind: "paragraph",
        ended_at: iso(entry.endedAt),
        speaker: entry.speaker,
        text: entry.text,
      };
    case "pause":
      return {
        ...base,
        kind: "pause",
        ended_at: entry.endedAt === null ? null : iso(entry.endedAt),
        speaker: null,
        text: null,
      };
    case "gap":
      return {
        ...base,
        kind: "gap",
        ended_at: iso(entry.endedAt),
        speaker: null,
        text: null,
      };
    case "speakerLabelsRestart":
      return {
        ...base,
        kind: "speaker_labels_restart",
        ended_at: null,
        speaker: null,
        text: null,
      };
  }
}

export function rowToEntry(row: EntryRow): TranscriptEntry {
  const startedAt = ms(row.started_at);
  switch (row.kind) {
    case "paragraph":
      return {
        kind: "paragraph",
        id: row.id,
        startedAt,
        endedAt: row.ended_at === null ? startedAt : ms(row.ended_at),
        speaker: row.speaker,
        text: row.text ?? "",
      };
    case "pause":
      return {
        kind: "pause",
        id: row.id,
        startedAt,
        endedAt: row.ended_at === null ? null : ms(row.ended_at),
      };
    case "gap":
      return {
        kind: "gap",
        id: row.id,
        startedAt,
        endedAt: row.ended_at === null ? startedAt : ms(row.ended_at),
      };
    case "speaker_labels_restart":
      return { kind: "speakerLabelsRestart", id: row.id, startedAt };
  }
}

/** Entries in Transcript order. Ties keep their original order. */
export function sortEntries<T extends TranscriptEntry>(entries: T[]): T[] {
  return entries
    .map((e, i) => ({ e, i }))
    .sort((a, b) => a.e.startedAt - b.e.startedAt || a.i - b.i)
    .map(({ e }) => e);
}

/** Saved entries with any newer local copies laid over them (same id wins locally). */
export function mergeEntries(
  saved: TranscriptEntry[],
  local: TranscriptEntry[],
): TranscriptEntry[] {
  const byId = new Map(saved.map((e) => [e.id, e]));
  for (const e of local) byId.set(e.id, e);
  return sortEntries([...byId.values()]);
}
