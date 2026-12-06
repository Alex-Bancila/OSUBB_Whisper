"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ProvisionalText, TranscriptEntry } from "@/domain/transcript";
import {
  accessToken,
  claimMeeting,
  endMeeting,
  getMeeting,
  listGlossary,
  saveEntries,
  type Meeting,
} from "@/lib/data";
import {
  startAudioFile,
  startMicrophone,
  type MicrophoneCapture,
} from "@/speech/microphone";
import { MeetingCapture, type CaptureStatus } from "@/speech/meeting-capture";
import { buildSonioxStartMessage } from "@/speech/soniox/config";
import { sonioxSessionOpener } from "@/speech/soniox/session";
import {
  startSimulatedMicrophone,
  type SimulatedNetwork,
} from "@/speech/simulated";
import { rotationAfter } from "@/speech/stream-rotation";
import { continueTranscript } from "./continuation";
import { deviceId } from "./device-id";
import { EntrySaver, type SaveState } from "./entry-saver";
import { localEntryStorage } from "./local-copy";

// Runs a Meeting on this laptop: microphone → speech engine → Transcript →
// database. Audio stays in memory (ADR 0001).

export type RecorderPhase =
  "idle" | "starting" | "running" | "ending" | "ended" | "takenOver";

export type RecorderState = {
  phase: RecorderPhase;
  status: CaptureStatus | null;
  entries: TranscriptEntry[];
  provisional: ProvisionalText | null;
  saveState: SaveState;
  unsaved: number;
  heldAudioMs: number;
  level: number;
  silentForMs: number;
  problem: string | null;
  /** The audio file used in place of the microphone has played to its end. */
  inputEnded: boolean;
};

/** Development-only rehearsal settings. */
export type TestSettings = {
  /** Use the simulated engine on this network instead of Soniox. */
  network?: SimulatedNetwork;
  /** Play this file instead of the microphone (works with Soniox too). */
  audioFile?: File;
  /** Open a fresh stream after this much audio instead of after 280 minutes. */
  rotateAfterMs?: number;
};

const SILENCE_LEVEL = 0.02;
const TAKEOVER_CHECK_MS = 30_000;

export function useRecorder(
  meeting: Meeting,
  initialEntries: TranscriptEntry[],
  { userId, test }: { userId: string; test?: TestSettings },
) {
  const [state, setState] = useState<RecorderState>(() => ({
    phase: "idle",
    status: null,
    entries: initialEntries,
    provisional: null,
    saveState: "saved",
    unsaved: 0,
    heldAudioMs: 0,
    level: 0,
    silentForMs: 0,
    problem: null,
    inputEnded: false,
  }));

  const capture = useRef<MeetingCapture | null>(null);
  const mic = useRef<MicrophoneCapture | null>(null);
  const saver = useRef<EntrySaver | null>(null);
  const wakeLock = useRef<WakeLockSentinel | null>(null);
  const discarded = useRef(false);
  const lastSoundAt = useRef(0);
  const transcriptRef = useRef<
    ReturnType<typeof continueTranscript>["transcript"] | null
  >(null);

  const patch = useCallback(
    (p: Partial<RecorderState>) => setState((s) => ({ ...s, ...p })),
    [],
  );

  // The saver exists from the start, so entries a crashed run left in this
  // browser are sent even before the Operator continues.
  useEffect(() => {
    const s = new EntrySaver({
      save: (entries) => saveEntries(meeting.id, entries),
      storage: localEntryStorage(userId, meeting.id),
      onState: (saveState, unsaved) => patch({ saveState, unsaved }),
    });
    saver.current = s;
    return () => s.stop();
  }, [meeting.id, userId, patch]);

  const refresh = useCallback(() => {
    const c = capture.current;
    const t = transcriptRef.current;
    if (!c || !t) return;
    patch({
      entries: [...t.entries],
      provisional: t.provisional,
      heldAudioMs: c.heldAudioMs,
    });
  }, [patch]);

  const keepAwake = useCallback(async () => {
    try {
      wakeLock.current = (await navigator.wakeLock?.request("screen")) ?? null;
    } catch {
      // Refused (for example on battery saver); the status line warns about a hidden tab instead.
    }
  }, []);

  const openMicrophone = useCallback(async () => {
    const handlers = {
      onChunk: (chunk: ArrayBuffer, at: number) =>
        capture.current?.pushAudio(chunk, at),
      onLevel: (level: number) => {
        const now = Date.now();
        if (level >= SILENCE_LEVEL) lastSoundAt.current = now;
        patch({
          level,
          silentForMs: now - lastSoundAt.current,
          heldAudioMs: capture.current?.heldAudioMs ?? 0,
        });
      },
    };
    if (test?.audioFile) {
      mic.current = await startAudioFile({
        file: test.audioFile,
        onEnded: () => patch({ inputEnded: true }),
        ...handlers,
      });
    } else if (test?.network) {
      mic.current = startSimulatedMicrophone(handlers);
    } else {
      mic.current = await startMicrophone(handlers);
    }
  }, [patch, test]);

  const closeMicrophone = useCallback(async () => {
    const m = mic.current;
    mic.current = null;
    await m?.stop();
    patch({ level: 0, silentForMs: 0 });
  }, [patch]);

  const start = useCallback(async () => {
    if (capture.current) return;
    patch({ phase: "starting", problem: null });
    discarded.current = false;
    try {
      const device = deviceId();
      await claimMeeting(meeting.id, device);
      const glossary = await listGlossary()
        .then((terms) => terms.map((t) => t.term))
        .catch(() => [] as string[]);

      const now = Date.now();
      const { transcript, added } = continueTranscript({
        entries: state.entries,
        now,
        newId: () => crypto.randomUUID(),
      });
      transcriptRef.current = transcript;
      const resumed = transcript.isPaused ? transcript.resume(now) : [];
      saver.current?.put([...added, ...resumed]);

      const open = test?.network
        ? test.network.opener()
        : sonioxSessionOpener({
            getTemporaryKey: () => fetchTemporaryKey(),
            getConfig: () =>
              buildSonioxStartMessage({
                glossary,
                clientReferenceId: meeting.id,
              }).message,
          });

      const c = new MeetingCapture({
        transcript,
        // Provisional words change without changing entries, so refresh on every result.
        openSession: (handlers) =>
          open({
            onTokens: (tokens) => {
              handlers.onTokens(tokens);
              refresh();
            },
            onLost: handlers.onLost,
          }),
        onEntriesChanged: (changed) => {
          if (discarded.current) return;
          saver.current?.put(changed);
          refresh();
        },
        onStatus: (status) => {
          patch({ status });
          if (status === "listening") patch({ problem: null });
          // A lost stream drops its provisional words; show that at once.
          refresh();
        },
        onConnectError: (error) =>
          patch({ problem: describeConnectError(error) }),
        rotation: test?.rotateAfterMs
          ? rotationAfter(test.rotateAfterMs, test.rotateAfterMs + 30_000)
          : undefined,
      });
      capture.current = c;
      refresh();
      c.start();
      lastSoundAt.current = Date.now();
      await openMicrophone();
      await keepAwake();
      patch({ phase: "running" });
    } catch (error) {
      await capture.current?.end();
      capture.current = null;
      await closeMicrophone();
      patch({ phase: "idle", problem: describeStartError(error) });
    }
  }, [
    meeting.id,
    state.entries,
    test,
    patch,
    refresh,
    openMicrophone,
    closeMicrophone,
    keepAwake,
  ]);

  const pause = useCallback(async () => {
    await closeMicrophone();
    await capture.current?.pause(Date.now());
    refresh();
  }, [closeMicrophone, refresh]);

  const resume = useCallback(async () => {
    capture.current?.resume(Date.now());
    refresh();
    lastSoundAt.current = Date.now();
    try {
      await openMicrophone();
    } catch (error) {
      patch({ problem: describeStartError(error) });
    }
  }, [openMicrophone, refresh, patch]);

  const end = useCallback(async () => {
    patch({ phase: "ending" });
    await closeMicrophone();
    const at = Date.now();
    await capture.current?.end(at);
    capture.current = null;
    refresh();
    try {
      await saver.current?.flush();
      await endMeeting(meeting.id, at);
      await wakeLock.current?.release();
      wakeLock.current = null;
      patch({ phase: "ended", status: "ended" });
    } catch (error) {
      patch({
        phase: "idle",
        problem: `Textul nu a putut fi salvat (${error instanceof Error ? error.message : error}). Încearcă din nou „Încheie”; textul nesalvat este păstrat în acest browser.`,
      });
    }
  }, [closeMicrophone, meeting.id, patch, refresh]);

  // Another laptop taking the Meeting over stops this one, without saving anything more.
  useEffect(() => {
    if (state.phase !== "running") return;
    const timer = setInterval(async () => {
      const current = await getMeeting(meeting.id).catch(() => undefined);
      if (current === undefined) return;
      const takenOver =
        current === null ||
        current.endedAt !== null ||
        current.activeDeviceId !== deviceId();
      if (!takenOver) return;
      discarded.current = true;
      await closeMicrophone();
      await capture.current?.end();
      capture.current = null;
      await wakeLock.current?.release().catch(() => undefined);
      patch({ phase: "takenOver" });
    }, TAKEOVER_CHECK_MS);
    return () => clearInterval(timer);
  }, [state.phase, meeting.id, closeMicrophone, patch]);

  // The screen lock is dropped when the tab is hidden; take it again on return.
  useEffect(() => {
    const onVisible = () => {
      if (
        document.visibilityState === "visible" &&
        capture.current &&
        (wakeLock.current === null || wakeLock.current.released)
      ) {
        void keepAwake();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [keepAwake]);

  // Warn before closing the tab while the Meeting runs.
  useEffect(() => {
    if (state.phase !== "running" && state.unsaved === 0) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [state.phase, state.unsaved]);

  // Stop the microphone if the page is left inside the app.
  useEffect(
    () => () => {
      discarded.current = true;
      void mic.current?.stop();
      void capture.current?.end();
      void wakeLock.current?.release().catch(() => undefined);
    },
    [],
  );

  return { state, start, pause, resume, end };
}

async function fetchTemporaryKey(): Promise<string> {
  const response = await fetch("/api/soniox-key", {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}` },
  });
  const body = (await response.json().catch(() => ({}))) as {
    apiKey?: string;
    error?: string;
  };
  if (!response.ok || !body.apiKey)
    throw new Error(body.error ?? `http_${response.status}`);
  return body.apiKey;
}

function describeConnectError(error: unknown): string {
  const code = error instanceof Error ? error.message : String(error);
  switch (code) {
    case "not_configured":
      return "Motorul de transcriere nu este configurat pe server (lipsește cheia Soniox).";
    case "not_signed_in":
      return "Sesiunea a expirat. Reîncarcă pagina și conectează-te din nou.";
    case "not_allowed":
      return "Contul nu mai are acces la aplicație.";
    case "speech_engine_unavailable":
      return "Motorul de transcriere nu răspunde. Se reîncearcă; sunetul este păstrat în memorie.";
    default:
      return "Fără conexiune la motorul de transcriere. Se reîncearcă; sunetul este păstrat în memorie.";
  }
}

function describeStartError(error: unknown): string {
  if (
    error instanceof DOMException &&
    (error.name === "NotAllowedError" || error.name === "SecurityError")
  ) {
    return "Browserul nu a permis accesul la microfon. Permite-l din bara de adrese, apoi încearcă din nou.";
  }
  if (error instanceof DOMException && error.name === "NotFoundError") {
    return "Nu am găsit niciun microfon.";
  }
  return `Nu am putut porni: ${error instanceof Error ? error.message : String(error)}`;
}
