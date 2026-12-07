import { LiveTranscript, type TranscriptEntry } from "@/domain/transcript";

/**
 * Picks up a Meeting's Transcript where it stopped (a new Meeting, a closed tab,
 * a crash or another laptop). If the Meeting was not in a Pause, the time since
 * the last text becomes a Gap: nothing was listened to then. The Gap starts at
 * the last word, so it may include a little silence from before the stop.
 */
export function continueTranscript({
  entries,
  now,
  newId,
  minGapMs = 10_000,
}: {
  entries: TranscriptEntry[];
  now: number;
  newId: () => string;
  minGapMs?: number;
}): { transcript: LiveTranscript; added: TranscriptEntry[] } {
  const transcript = new LiveTranscript({ newId, entries });
  const added: TranscriptEntry[] = [];
  if (!transcript.isPaused) {
    const last = transcript.lastActivityAt;
    if (last !== null && now - last >= minGapMs)
      added.push(...transcript.addGap(last, now));
  }
  return { transcript, added };
}
