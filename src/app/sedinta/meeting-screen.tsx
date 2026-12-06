"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { formatClock, formatDate } from "@/domain/time";
import type { TranscriptEntry } from "@/domain/transcript";
import { getMeeting, loadEntries, type Meeting } from "@/lib/data";
import { localEntryStorage } from "@/meeting/local-copy";
import { useViewer } from "@/components/app-shell";
import { mergeEntries } from "@/meeting/rows";
import { EndedMeeting } from "./ended-meeting";
import { LiveMeeting } from "./live-meeting";

type Loaded = { meeting: Meeting; entries: TranscriptEntry[] };

export function MeetingScreen() {
  const id = useSearchParams().get("id");
  const { userId } = useViewer();
  const [loaded, setLoaded] = useState<Loaded | null | "missing">(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      const meeting = await getMeeting(id);
      if (!meeting) return "missing" as const;
      // Text this browser had not saved yet (for example before a crash) is laid over the saved text.
      const entries = mergeEntries(
        await loadEntries(id),
        localEntryStorage(userId, id).load(),
      );
      return { meeting, entries };
    })().then(
      (value) => !cancelled && setLoaded(value),
      (e: Error) => !cancelled && setError(e.message),
    );
    return () => {
      cancelled = true;
    };
  }, [id, userId]);

  if (!id || loaded === "missing") {
    return (
      <p>
        Ședința nu există sau nu ai acces la ea.{" "}
        <Link href="/" className="link">
          Înapoi la ședințe
        </Link>
      </p>
    );
  }
  if (error)
    return (
      <p className="text-red-700 dark:text-red-400">
        Nu am putut încărca ședința: {error}
      </p>
    );
  if (!loaded) return <p>Se încarcă ședința…</p>;

  const { meeting, entries } = loaded;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/" className="link text-sm">
          ← Ședințe
        </Link>
        <h1 className="text-xl font-semibold">{meeting.title}</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {formatDate(meeting.startedAt)}, {formatClock(meeting.startedAt)}
          {meeting.endedAt !== null && `–${formatClock(meeting.endedAt)}`}
        </p>
      </div>
      {meeting.endedAt === null ? (
        <LiveMeeting
          meeting={meeting}
          initialEntries={entries}
          onEnded={() =>
            Promise.all([getMeeting(meeting.id), loadEntries(meeting.id)]).then(
              ([m, saved]) => m && setLoaded({ meeting: m, entries: saved }),
              (e: Error) => setError(e.message),
            )
          }
        />
      ) : (
        <EndedMeeting meeting={meeting} initialEntries={entries} />
      )}
    </div>
  );
}
