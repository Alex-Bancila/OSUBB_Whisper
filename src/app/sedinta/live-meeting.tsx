"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatDuration } from "@/domain/time";
import type { TranscriptEntry } from "@/domain/transcript";
import { claimMeeting, type Meeting } from "@/lib/data";
import { deviceId } from "@/meeting/device-id";
import { useRecorder, type RecorderState } from "@/meeting/use-recorder";
import { TranscriptView } from "./transcript-view";

const SILENCE_WARNING_MS = 60_000;

export function LiveMeeting({
  meeting,
  initialEntries,
  onEnded,
}: {
  meeting: Meeting;
  initialEntries: TranscriptEntry[];
  onEnded: () => void;
}) {
  // ?test=1 in development: simulated microphone and engine.
  const testParam = useSearchParams().get("test");
  const simulated = process.env.NODE_ENV !== "production" && testParam === "1";
  const { state, start, pause, resume, end } = useRecorder(
    meeting,
    initialEntries,
    { simulated },
  );
  const [confirmingEnd, setConfirmingEnd] = useState(false);
  const [runningElsewhere, setRunningElsewhere] = useState(
    () =>
      meeting.activeDeviceId !== null && meeting.activeDeviceId !== deviceId(),
  );
  const bottom = useRef<HTMLDivElement>(null);
  const following = useRef(true);

  const endedReported = useRef(false);
  useEffect(() => {
    if (state.phase === "ended" && !endedReported.current) {
      endedReported.current = true;
      onEnded();
    }
  }, [state.phase, onEnded]);

  // Keep the newest text in view unless the Operator scrolled up to read.
  useEffect(() => {
    const onScroll = () => {
      following.current =
        window.innerHeight + window.scrollY >= document.body.scrollHeight - 80;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (following.current) bottom.current?.scrollIntoView({ block: "end" });
  }, [state.entries, state.provisional]);

  const paused = state.status === "paused";
  const last = initialEntries.at(-1);
  const wasPaused = last?.kind === "pause" && last.endedAt === null;
  const busy = state.phase === "starting" || state.phase === "ending";

  if (state.phase === "takenOver") {
    return (
      <Notice tone="warn">
        Ședința a fost preluată pe alt laptop sau încheiată acolo. Aici nu se
        mai ascultă. Reîncarcă pagina pentru a vedea textul actualizat.
      </Notice>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 flex flex-col gap-3 border-b border-zinc-200 bg-[var(--background)] py-3 dark:border-zinc-800">
        {simulated && (
          <Notice tone="warn">
            Mod de test: microfon și motor de transcriere simulate.
          </Notice>
        )}
        <StatusLine state={state} />
        <div className="flex flex-wrap items-center gap-2">
          {(state.phase === "idle" || state.phase === "starting") &&
            (runningElsewhere ? (
              <>
                <span className="text-sm">Ședința rulează pe alt laptop.</span>
                <button
                  className="btn"
                  onClick={async () => {
                    if (
                      !confirm(
                        "Preiei ședința pe acest laptop? Celălalt laptop se va opri în cel mult 30 de secunde.",
                      )
                    )
                      return;
                    await claimMeeting(meeting.id, deviceId());
                    setRunningElsewhere(false);
                  }}
                >
                  Preia aici
                </button>
              </>
            ) : (
              <button
                className="btn btn-primary btn-large"
                disabled={busy}
                onClick={() => void start()}
              >
                {initialEntries.length === 0
                  ? "Începe"
                  : wasPaused
                    ? "Reia după pauză"
                    : "Continuă"}
              </button>
            ))}
          {state.phase === "running" &&
            (paused ? (
              <button
                className="btn btn-primary btn-large"
                onClick={() => void resume()}
              >
                Reia
              </button>
            ) : (
              <button className="btn btn-large" onClick={() => void pause()}>
                Pauză
              </button>
            ))}
          {(state.phase === "running" ||
            (state.phase === "idle" && !runningElsewhere)) &&
            (confirmingEnd ? (
              <span className="flex items-center gap-2 text-sm">
                Încheie ședința? Corecturile se fac după încheiere.
                <button className="btn btn-danger" onClick={() => void end()}>
                  Da, încheie
                </button>
                <button className="btn" onClick={() => setConfirmingEnd(false)}>
                  Nu
                </button>
              </span>
            ) : (
              <button
                className="btn btn-danger ml-auto"
                disabled={busy}
                onClick={() => setConfirmingEnd(true)}
              >
                Încheie
              </button>
            ))}
        </div>
        {state.problem && <Notice tone="error">{state.problem}</Notice>}
      </div>

      <TranscriptView entries={state.entries} provisional={state.provisional} />
      <div ref={bottom} />
    </div>
  );
}

function StatusLine({ state }: { state: RecorderState }) {
  const { phase, status } = state;
  let text: string;
  let tone: "ok" | "warn" | "off";
  if (phase === "idle") [text, tone] = ["Nu se ascultă.", "off"];
  else if (phase === "starting") [text, tone] = ["Se pornește…", "warn"];
  else if (phase === "ending")
    [text, tone] = ["Se încheie și se salvează…", "warn"];
  else if (status === "paused")
    [text, tone] = ["Pauză: nu se ascultă nimic.", "off"];
  else if (status === "listening") [text, tone] = ["Ascultă.", "ok"];
  else if (status === "offline")
    [text, tone] = [
      `Fără conexiune la motorul de transcriere. Sunetul se păstrează în memorie (${formatDuration(state.heldAudioMs)}).`,
      "warn",
    ];
  else [text, tone] = ["Se conectează…", "warn"];

  const listening = phase === "running" && status !== "paused";
  const silent = listening && state.silentForMs >= SILENCE_WARNING_MS;

  return (
    <div className="flex flex-col gap-1 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`inline-block size-3 rounded-full ${
            tone === "ok"
              ? "bg-green-600"
              : tone === "warn"
                ? "bg-amber-500"
                : "bg-zinc-400"
          }`}
          aria-hidden
        />
        <span className="font-medium">{text}</span>
        {listening && <LevelMeter level={state.level} />}
        <span className="ml-auto text-zinc-600 dark:text-zinc-400">
          {state.saveState === "failing"
            ? `Salvarea eșuează; ${state.unsaved} paragrafe păstrate în browser, se reîncearcă.`
            : state.unsaved > 0
              ? "Se salvează…"
              : "Salvat."}
        </span>
      </div>
      {silent && (
        <Notice tone="warn">
          Microfonul nu pare să primească sunet de peste un minut.
        </Notice>
      )}
    </div>
  );
}

function LevelMeter({ level }: { level: number }) {
  return (
    <span
      className="inline-block h-2 w-24 overflow-hidden rounded bg-zinc-200 dark:bg-zinc-800"
      title="Nivelul sunetului"
    >
      <span
        className="block h-full bg-green-600"
        style={{
          width: `${Math.min(100, Math.round(Math.sqrt(level) * 100))}%`,
        }}
      />
    </span>
  );
}

export function Notice({
  tone,
  children,
}: {
  tone: "warn" | "error";
  children: React.ReactNode;
}) {
  return (
    <p
      className={`rounded-md px-3 py-2 text-sm ${
        tone === "error"
          ? "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-300"
          : "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
      }`}
    >
      {children}
    </p>
  );
}
