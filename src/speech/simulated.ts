import type { EngineToken } from "@/domain/transcript";
import type { OpenEngineSession } from "./meeting-capture";
import type { MicrophoneCapture } from "./microphone";

// Development-only stand-ins for the microphone and the speech engine, so the
// Meeting screen can be exercised without a microphone or a Soniox key
// (open the Meeting with ?test=1 in development).

const SCRIPT: { speaker: number; text: string }[] = [
  {
    speaker: 1,
    text: "Bună ziua tuturor, începem ședința Consiliului Director.",
  },
  {
    speaker: 2,
    text: "Primul punct pe ordinea de zi este bugetul pentru proiectul de voluntariat.",
  },
  { speaker: 1, text: "Mulțumesc. Cine dorește să prezinte situația?" },
  {
    speaker: 3,
    text: "Eu. Am cheltuit până acum aproximativ șaizeci la sută din buget.",
  },
  {
    speaker: 2,
    text: "Propun să votăm alocarea restului pentru evenimentul din martie.",
  },
];

/** Silence in 100 ms chunks, as the real microphone would deliver them. */
export function startSimulatedMicrophone({
  onChunk,
  onLevel,
}: {
  onChunk: (chunk: ArrayBuffer, capturedAt: number) => void;
  onLevel?: (level: number) => void;
}): MicrophoneCapture {
  const timer = setInterval(() => {
    onChunk(new ArrayBuffer(3_200), Date.now() - 100);
    onLevel?.(0.1 + Math.random() * 0.3);
  }, 100);
  return {
    async stop() {
      clearInterval(timer);
    },
  };
}

/** An engine that "hears" a fixed script, one word every 250 ms, from the start of each stream. */
export const openSimulatedSession: OpenEngineSession = async (handlers) => {
  const words = SCRIPT.flatMap(({ speaker, text }) =>
    text
      .split(" ")
      .map((w, i, all) => ({
        speaker,
        text: (i === 0 ? "" : " ") + w,
        last: i === all.length - 1,
      })),
  );
  let sentMs = 0;
  let index = 0;
  let closed = false;

  const timer = setInterval(() => {
    if (closed) return;
    const w = words[index % words.length];
    const startMs = sentMs - 250 > 0 ? sentMs - 250 : 0;
    const next = words[(index + 1) % words.length];
    const tokens: EngineToken[] = [
      {
        kind: "word",
        text: w.text,
        startMs,
        endMs: startMs + 200,
        isFinal: true,
        speaker: w.speaker,
      },
      {
        kind: "word",
        text: next.text,
        startMs: startMs + 250,
        endMs: startMs + 450,
        isFinal: false,
        speaker: next.speaker,
      },
    ];
    if (w.last) tokens.push({ kind: "endpoint" });
    index++;
    handlers.onTokens(tokens);
  }, 250);

  return {
    sendAudio(chunk) {
      sentMs += chunk.byteLength / 32;
    },
    async finish() {
      closed = true;
      clearInterval(timer);
    },
    close() {
      closed = true;
      clearInterval(timer);
    },
  };
};
