"use client";

import { memo } from "react";
import { speakerName } from "@/domain/export-txt";
import { formatClock, formatDuration } from "@/domain/time";
import type { ProvisionalText, TranscriptEntry } from "@/domain/transcript";

/** The Transcript as read on screen. Memoised: the level meter re-renders its parent ten times a second. */
export const TranscriptView = memo(function TranscriptView({
  entries,
  provisional,
}: {
  entries: readonly TranscriptEntry[];
  provisional?: ProvisionalText | null;
}) {
  return (
    <div className="flex flex-col gap-3 leading-relaxed">
      {entries.length === 0 && !provisional && (
        <p className="text-zinc-500">Transcrierea va apărea aici.</p>
      )}
      {entries.map((e) => (
        <EntryLine key={e.id} entry={e} />
      ))}
      {provisional && (
        <p className="text-zinc-500 italic">
          <span className="font-medium not-italic">
            {speakerName(provisional.speaker)}:
          </span>{" "}
          {provisional.text}
        </p>
      )}
    </div>
  );
});

export function EntryLine({ entry: e }: { entry: TranscriptEntry }) {
  switch (e.kind) {
    case "paragraph":
      return (
        <p>
          <span className="mr-2 font-mono text-xs text-zinc-500">
            {formatClock(e.startedAt)}
          </span>
          <span className="font-medium">{speakerName(e.speaker)}:</span>{" "}
          {e.text}
        </p>
      );
    case "pause":
      return (
        <Marker>
          {e.endedAt === null
            ? `Pauză de la ${formatClock(e.startedAt)}`
            : `Pauză ${formatClock(e.startedAt)}–${formatClock(e.endedAt)} (${formatDuration(e.endedAt - e.startedAt)})`}
        </Marker>
      );
    case "gap":
      return (
        <Marker>
          Lipsă în transcriere {formatClock(e.startedAt)}–
          {formatClock(e.endedAt)} ({formatDuration(e.endedAt - e.startedAt)})
        </Marker>
      );
    case "speakerLabelsRestart":
      return (
        <Marker>
          {formatClock(e.startedAt)} Numerotarea vorbitorilor reîncepe de aici.
        </Marker>
      );
  }
}

function Marker({ children }: { children: React.ReactNode }) {
  return (
    <p className="border-l-4 border-zinc-300 pl-3 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
      {children}
    </p>
  );
}
