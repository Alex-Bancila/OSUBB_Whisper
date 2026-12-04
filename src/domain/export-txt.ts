import { formatClock, formatDate, formatDuration, MEETING_TIME_ZONE } from "./time";
import type { TranscriptEntry } from "./transcript";

type Input = {
  title: string;
  /** When the Meeting started; gives the date in the header. */
  startedAt: number;
  entries: readonly TranscriptEntry[];
  timeZone?: string;
};

/** The .txt Export: UTF-8 text, one block per entry, blank line between blocks. */
export function formatTranscriptTxt({ title, startedAt, entries, timeZone = MEETING_TIME_ZONE }: Input): string {
  const clock = (at: number) => formatClock(at, timeZone);
  const span = (from: number, to: number) => `[${clock(from)}–${clock(to)}]`;

  const blocks = [...entries]
    .sort((a, b) => a.startedAt - b.startedAt)
    .map((e) => {
      switch (e.kind) {
        case "paragraph": {
          const who = e.speaker === null ? "Vorbitor necunoscut" : `Vorbitor ${e.speaker}`;
          return `[${clock(e.startedAt)}] ${who}: ${e.text}`;
        }
        case "pause":
          return e.endedAt === null
            ? `[${clock(e.startedAt)}] Pauză`
            : `${span(e.startedAt, e.endedAt)} Pauză (${formatDuration(e.endedAt - e.startedAt)})`;
        case "gap":
          return `${span(e.startedAt, e.endedAt)} Lipsă în transcriere (${formatDuration(e.endedAt - e.startedAt)})`;
        case "speakerLabelsRestart":
          return `[${clock(e.startedAt)}] Numerotarea vorbitorilor reîncepe de aici.`;
      }
    });

  return `${title}\n${formatDate(startedAt, timeZone)}\n\n${blocks.join("\n\n")}\n`;
}
