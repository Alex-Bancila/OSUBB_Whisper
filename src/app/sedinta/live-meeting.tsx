"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatDuration } from "@/domain/time";
import type { TranscriptEntry } from "@/domain/transcript";
import { useViewer } from "@/components/app-shell";
import { claimMeeting, type Meeting } from "@/lib/data";
import { deviceId } from "@/meeting/device-id";
import {
  useRecorder,
  type RecorderState,
  type TestSettings,
} from "@/meeting/use-recorder";
import { SimulatedNetwork } from "@/speech/simulated";
import { ForgottenMeetingReminder } from "./forgotten-reminder";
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
  // Rehearsal tools, development only: ?test=1 uses a simulated engine,
  // ?test=soniox the real one; both can play an audio file and switch streams early.
  const testParam = useSearchParams().get("test");
  const testMode =
    process.env.NODE_ENV !== "production" &&
    (testParam === "1" || testParam === "soniox")
      ? testParam
      : null;
  const { userId } = useViewer();
  const [network] = useState(() => new SimulatedNetwork());
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [rotateMinutes, setRotateMinutes] = useState("");
  const [reminderMinutes, setReminderMinutes] = useState("");
  const reminderLimits = useMemo(() => {
    const ms = Number(reminderMinutes) * 60_000;
    return testMode && ms > 0
      ? { quietMs: ms, longMs: ms, snoozeMs: ms }
      : undefined;
  }, [testMode, reminderMinutes]);
  const test = useMemo<TestSettings | undefined>(
    () =>
      testMode
        ? {
            network: testMode === "1" ? network : undefined,
            audioFile: audioFile ?? undefined,
            rotateAfterMs:
              Number(rotateMinutes) > 0
                ? Number(rotateMinutes) * 60_000
                : undefined,
          }
        : undefined,
    [testMode, network, audioFile, rotateMinutes],
  );
  const { state, start, pause, resume, end } = useRecorder(
    meeting,
    initialEntries,
    { userId, test },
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
        {testMode && (
          <TestPanel
            mode={testMode}
            running={state.phase !== "idle"}
            network={network}
            audioFile={audioFile}
            onAudioFile={setAudioFile}
            rotateMinutes={rotateMinutes}
            onRotateMinutes={setRotateMinutes}
            reminderMinutes={reminderMinutes}
            onReminderMinutes={setReminderMinutes}
          />
        )}
        {state.phase === "running" && (
          <ForgottenMeetingReminder
            startedAt={meeting.startedAt}
            listening={!paused}
            entries={state.entries}
            provisional={state.provisional}
            limits={reminderLimits}
            onEnd={() => setConfirmingEnd(true)}
          />
        )}
        {state.inputEnded && (
          <Notice tone="warn">
            Fișierul audio s-a terminat. Apasă „Încheie” când textul este
            complet.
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
      `Fără conexiune la motorul de transcriere. Sunetul se păstrează în memorie (${formatHeld(state.heldAudioMs)}).`,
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

/** Held audio in seconds while short, then in minutes. */
function formatHeld(ms: number): string {
  return ms < 60_000 ? `${Math.round(ms / 1000)} s` : formatDuration(ms);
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

function TestPanel({
  mode,
  running,
  network,
  audioFile,
  onAudioFile,
  rotateMinutes,
  onRotateMinutes,
  reminderMinutes,
  onReminderMinutes,
}: {
  mode: "1" | "soniox";
  running: boolean;
  network: SimulatedNetwork;
  audioFile: File | null;
  onAudioFile: (file: File | null) => void;
  rotateMinutes: string;
  onRotateMinutes: (value: string) => void;
  reminderMinutes: string;
  onReminderMinutes: (value: string) => void;
}) {
  const [cutUntil, setCutUntil] = useState(0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (cutUntil === 0) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [cutUntil]);
  const cut = (ms: number) => {
    network.cut(ms);
    setCutUntil(Date.now() + ms);
    setNow(Date.now());
  };
  const secondsLeft = Math.max(0, Math.ceil((cutUntil - now) / 1000));

  return (
    <div className="flex flex-col gap-2 rounded-md border border-dashed border-amber-500 px-3 py-2 text-sm">
      <p className="font-medium">
        Mod de test (
        {mode === "1" ? "motor de transcriere simulat" : "Soniox real"}). Doar
        în dezvoltare.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2">
          Fișier audio în loc de microfon:
          <input
            type="file"
            accept="audio/*"
            disabled={running}
            onChange={(e) => onAudioFile(e.target.files?.[0] ?? null)}
          />
        </label>
        {audioFile && (
          <span className="text-zinc-600 dark:text-zinc-400">
            {audioFile.name}
          </span>
        )}
        <label className="flex items-center gap-2">
          Flux nou după
          <input
            className="input w-20"
            type="number"
            min={1}
            disabled={running}
            placeholder="280"
            value={rotateMinutes}
            onChange={(e) => onRotateMinutes(e.target.value)}
          />
          min
        </label>
        <label className="flex items-center gap-2">
          Memento „ședința mai rulează” după
          <input
            className="input w-20"
            type="number"
            min={1}
            placeholder="30"
            value={reminderMinutes}
            onChange={(e) => onReminderMinutes(e.target.value)}
          />
          min
        </label>
        {mode === "1" && running && (
          <span className="flex items-center gap-2">
            Rețea:
            <button className="btn" onClick={() => cut(30_000)}>
              Taie 30 s
            </button>
            <button className="btn" onClick={() => cut(120_000)}>
              Taie 2 min
            </button>
            {secondsLeft > 0 && <span>revine în {secondsLeft} s</span>}
          </span>
        )}
      </div>
    </div>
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
