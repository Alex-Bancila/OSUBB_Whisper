import type { EngineToken } from "@/domain/transcript";
import type {
  EngineSessionHandlers,
  OpenEngineSession,
} from "./meeting-capture";
import type { MicrophoneCapture } from "./microphone";

// Development-only stand-ins for the microphone and the speech engine, so the
// Meeting screen can be exercised without a microphone or a Soniox key
// (open the Meeting with ?test=1 in development).
//
// The simulated engine "hears" one word per 250 ms of audio it receives, so
// audio held during an outage turns into text once it is sent, as with Soniox.

const WORD_MS = 250;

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

const WORDS = SCRIPT.flatMap(({ speaker, text }) =>
  text.split(" ").map((w, i, all) => ({
    speaker,
    text: (i === 0 ? "" : " ") + w,
    last: i === all.length - 1,
  })),
);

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

/** A simulated network: cut it to rehearse an outage. */
export class SimulatedNetwork {
  private downUntil = 0;
  private readonly live = new Set<EngineSessionHandlers>();

  get isDown(): boolean {
    return Date.now() < this.downUntil;
  }

  /** Drops every open stream and refuses new ones for `ms`. */
  cut(ms: number): void {
    this.downUntil = Date.now() + ms;
    for (const handlers of [...this.live])
      handlers.onLost(new Error("simulated outage"));
    this.live.clear();
  }

  opener(): OpenEngineSession {
    return async (handlers) => {
      if (this.isDown) throw new Error("simulated outage");
      this.live.add(handlers);
      let receivedMs = 0;
      let wordIndex = 0;
      let open = true;

      const emit = () => {
        if (!open) return;
        const tokens: EngineToken[] = [];
        while ((wordIndex + 1) * WORD_MS <= receivedMs) {
          const w = WORDS[wordIndex % WORDS.length];
          const startMs = wordIndex * WORD_MS;
          tokens.push({
            kind: "word",
            text: w.text,
            startMs,
            endMs: startMs + 200,
            isFinal: true,
            speaker: w.speaker,
          });
          if (w.last) tokens.push({ kind: "endpoint" });
          wordIndex++;
        }
        const next = WORDS[wordIndex % WORDS.length];
        tokens.push({
          kind: "word",
          text: next.text,
          startMs: wordIndex * WORD_MS,
          endMs: wordIndex * WORD_MS + 200,
          isFinal: false,
          speaker: next.speaker,
        });
        handlers.onTokens(tokens);
      };

      const stop = () => {
        open = false;
        this.live.delete(handlers);
      };

      return {
        sendAudio(chunk) {
          receivedMs += chunk.byteLength / 32;
          // Reply after the send returns, as a real network would.
          queueMicrotask(emit);
        },
        async finish() {
          emit();
          stop();
        },
        close: stop,
      };
    };
  }
}
