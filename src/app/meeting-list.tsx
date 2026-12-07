"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useViewer } from "@/components/app-shell";
import { formatClock, formatDate } from "@/domain/time";
import { createMeeting, listMeetings, type Meeting } from "@/lib/data";
import { deviceId } from "@/meeting/device-id";

export function MeetingList() {
  const viewer = useViewer();
  const router = useRouter();
  const [meetings, setMeetings] = useState<Meeting[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    listMeetings().then(setMeetings, (e: Error) => setError(e.message));
  }, []);

  const start = async () => {
    setCreating(true);
    setError(null);
    try {
      const meeting = await createMeeting(title.trim(), deviceId());
      router.push(`/sedinta?id=${meeting.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setCreating(false);
    }
  };

  const unfinished = meetings?.filter((m) => m.endedAt === null) ?? [];
  const ended = meetings?.filter((m) => m.endedAt !== null) ?? [];

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h1 className="text-xl font-semibold">Ședință nouă</h1>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void start();
          }}
        >
          <input
            className="input min-w-64 flex-1"
            required
            maxLength={200}
            placeholder="Titlu, de exemplu: Consiliul Director, 4 decembrie"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <button
            className="btn btn-primary"
            type="submit"
            disabled={creating || title.trim() === ""}
          >
            Creează ședința
          </button>
        </form>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Ascultarea începe abia când apeși „Începe” pe pagina ședinței.
        </p>
      </section>

      {error && (
        <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
      )}

      {meetings === null && !error && <p>Se încarcă ședințele…</p>}

      {unfinished.length > 0 && (
        <MeetingSection
          title="Neîncheiate"
          meetings={unfinished}
          viewerId={viewer.userId}
        />
      )}
      {meetings !== null && (
        <MeetingSection
          title="Încheiate"
          meetings={ended}
          viewerId={viewer.userId}
          empty="Nicio ședință încheiată."
        />
      )}
    </div>
  );
}

function MeetingSection({
  title,
  meetings,
  viewerId,
  empty,
}: {
  title: string;
  meetings: Meeting[];
  viewerId: string;
  empty?: string;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      {meetings.length === 0 && empty && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{empty}</p>
      )}
      {meetings.length > 0 && (
        <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {meetings.map((m) => (
            <li key={m.id}>
              <Link
                href={`/sedinta?id=${m.id}`}
                className="flex flex-wrap items-baseline gap-x-3 px-3 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-900"
              >
                <span className="font-medium">{m.title}</span>
                <span className="text-sm text-zinc-600 dark:text-zinc-400">
                  {formatDate(m.startedAt)}, {formatClock(m.startedAt)}
                  {m.endedAt !== null && `–${formatClock(m.endedAt)}`}
                </span>
                {m.operatorId !== viewerId && (
                  <span className="text-xs text-zinc-500">(alt Operator)</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
