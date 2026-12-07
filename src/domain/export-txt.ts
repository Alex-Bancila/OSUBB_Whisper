import { formatClock, formatDate, formatDuration, MEETING_TIME_ZONE } from "./time";
import type { TranscriptEntry } from "./transcript";

type Input = {
  title: string;
  /** When the Meeting started; gives the date in the header. */
  startedAt: number;
  entries: readonly TranscriptEntry[];
  timeZone?: string;
};

/** "Vorbitor 2", or "Vorbitor necunoscut" when the engine gave no Speaker label. */
export function speakerName(speaker: number | null): string {
  return speaker === null ? "Vorbitor necunoscut" : `Vorbitor ${speaker}`;
}

/** One Transcript entry as a line of text, in the .txt Export's form. */
export function formatEntry(e: TranscriptEntry, timeZone = MEETING_TIME_ZONE): string {
  const clock = (at: number) => formatClock(at, timeZone);
  const span = (from: number, to: number) => `[${clock(from)}–${clock(to)}]`;
  switch (e.kind) {
    case "paragraph":
      return `[${clock(e.startedAt)}] ${speakerName(e.speaker)}: ${e.text}`;
    case "pause":
      return e.endedAt === null
        ? `[${clock(e.startedAt)}] Pauză`
        : `${span(e.startedAt, e.endedAt)} Pauză (${formatDuration(e.endedAt - e.startedAt)})`;
    case "gap":
      return `${span(e.startedAt, e.endedAt)} Lipsă în transcriere (${formatDuration(e.endedAt - e.startedAt)})`;
    case "speakerLabelsRestart":
      return `[${clock(e.startedAt)}] Numerotarea vorbitorilor reîncepe de aici.`;
  }
}

/** The .txt Export: UTF-8 text, one block per entry, blank line between blocks. */
export function formatTranscriptTxt({ title, startedAt, entries, timeZone = MEETING_TIME_ZONE }: Input): string {
  const blocks = [...entries].sort((a, b) => a.startedAt - b.startedAt).map((e) => formatEntry(e, timeZone));
  return `${title}\n${formatDate(startedAt, timeZone)}\n\n${blocks.join("\n\n")}\n`;
}
