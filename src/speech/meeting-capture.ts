import type {
  EngineToken,
  LiveTranscript,
  TranscriptEntry,
} from "@/domain/transcript";
import { decideRotation } from "./stream-rotation";

// Runs the microphone-to-engine side of a Meeting on top of single engine
// streams. One engine session repairs short drops itself (Soniox continues a
// stream for up to its idle timeout, at most 20 s). This layer covers the rest:
// - longer outages: all audio is held in memory (ADR 0001, decided exception),
//   then sent on a fresh stream once the engine is reachable again;
// - audio sent before a drop but never finalised is sent again;
// - a fresh stream before Soniox's 5-hour cap;
// - Pause (no audio leaves the laptop) and End.

/** 16 kHz, 16-bit, mono PCM. */
export const BYTES_PER_MS = 32;

export type CaptureStatus =
  "connecting" | "listening" | "offline" | "paused" | "ended";

export type EngineSession = {
  sendAudio(chunk: ArrayBuffer): void;
  /** Ends the audio and resolves once the engine has returned its final words. */
  finish(): Promise<void>;
  close(): void;
};

export type EngineSessionHandlers = {
  onTokens(tokens: EngineToken[]): void;
  /** The stream ended unexpectedly and cannot be continued. */
  onLost(error: Error): void;
};

export type OpenEngineSession = (
  handlers: EngineSessionHandlers,
) => Promise<EngineSession>;

type Options = {
  transcript: LiveTranscript;
  openSession: OpenEngineSession;
  onEntriesChanged: (entries: TranscriptEntry[]) => void;
  onStatus?: (status: CaptureStatus) => void;
  /** Why the last attempt to open a stream failed, for the status line. */
  onConnectError?: (error: unknown) => void;
  rotation?: (input: {
    audioElapsedMs: number;
    atEndpoint: boolean;
  }) => "continue" | "rotate";
  /** How much faster than real time held audio is sent. Not yet verified against Soniox. */
  backlogSpeed?: number;
  retryDelaysMs?: number[];
  finishTimeoutMs?: number;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
};

type AudioItem = { chunk: ArrayBuffer; capturedAt: number };

/** Held audio sent at once when a stream opens, before pacing starts. */
const DRAIN_BURST_MS = 1_000;
const DRAIN_TICK_MS = 100;

/** Sent audio kept for resending after a lost stream. */
const HISTORY_LIMIT_MS = 120_000;

const durationMs = (chunk: ArrayBuffer) => chunk.byteLength / BYTES_PER_MS;

export class MeetingCapture {
  private readonly transcript: LiveTranscript;
  private readonly openSession: OpenEngineSession;
  private readonly onEntriesChanged: (entries: TranscriptEntry[]) => void;
  private readonly onStatus?: (status: CaptureStatus) => void;
  private readonly onConnectError?: (error: unknown) => void;
  private readonly rotation: NonNullable<Options["rotation"]>;
  private readonly backlogSpeed: number;
  private readonly retryDelaysMs: number[];
  private readonly finishTimeoutMs: number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly now: () => number;

  private currentStatus: CaptureStatus | null = null;
  private session: EngineSession | null = null;
  /** Bumped whenever a session stops counting; callbacks from older ones are ignored. */
  private generation = 0;
  private queue: AudioItem[] = [];
  private history: AudioItem[] = [];
  private historyMs = 0;
  private audioSentMs = 0;
  private streamBegun = false;
  private lastFinalAt: number | null = null;
  private draining = false;
  private suspended = false;
  private paused = false;
  private closing = false;
  private retryCount = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options: Options) {
    this.transcript = options.transcript;
    this.openSession = options.openSession;
    this.onEntriesChanged = options.onEntriesChanged;
    this.onStatus = options.onStatus;
    this.onConnectError = options.onConnectError;
    this.rotation = options.rotation ?? decideRotation;
    this.backlogSpeed = options.backlogSpeed ?? 3;
    this.retryDelaysMs = options.retryDelaysMs ?? [
      1_000, 2_000, 5_000, 10_000, 30_000,
    ];
    this.finishTimeoutMs = options.finishTimeoutMs ?? 10_000;
    this.sleep =
      options.sleep ??
      ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    this.now = options.now ?? (() => Date.now());
  }

  get status(): CaptureStatus | null {
    return this.currentStatus;
  }

  /** Milliseconds of audio held in memory, waiting to be sent. */
  get heldAudioMs(): number {
    return this.queue.reduce((sum, item) => sum + durationMs(item.chunk), 0);
  }

  start(): void {
    void this.connect();
  }

  /** Feed microphone audio. `capturedAt` is the wall-clock time of the chunk's first sample. */
  pushAudio(chunk: ArrayBuffer, capturedAt: number): void {
    if (this.paused || this.closing) return;
    const item = { chunk, capturedAt };
    if (
      this.session &&
      !this.suspended &&
      !this.draining &&
      this.queue.length === 0
    ) {
      this.send(item);
    } else {
      this.queue.push(item);
    }
  }

  async pause(at: number): Promise<void> {
    if (this.paused || this.closing) return;
    this.paused = true;
    this.suspended = true;
    this.clearRetry();
    // Audio from before the press still goes out if a stream is open; if not, it
    // stays held and is sent after resume.
    if (this.session) await this.finishSession({ flush: true });
    this.transcript.endStream();
    this.emit(this.transcript.pause(at));
    this.setStatus("paused");
  }

  resume(at: number): void {
    if (!this.paused || this.closing) return;
    this.emit(this.transcript.resume(at));
    this.paused = false;
    void this.connect();
  }

  async end(at: number = Date.now()): Promise<void> {
    if (this.closing) return;
    this.closing = true;
    this.suspended = true;
    this.clearRetry();
    if (this.session) await this.finishSession({ flush: true });
    this.transcript.endStream();
    if (this.queue.length > 0) {
      // Audio that never reached the engine: no text exists for it.
      const first = this.queue[0];
      const last = this.queue[this.queue.length - 1];
      this.emit(
        this.transcript.addGap(
          first.capturedAt,
          last.capturedAt + durationMs(last.chunk),
        ),
      );
      this.queue = [];
    }
    if (this.paused) this.emit(this.transcript.resume(at));
    this.history = [];
    this.setStatus("ended");
  }

  private async connect(): Promise<void> {
    const gen = ++this.generation;
    if (this.currentStatus !== "offline") this.setStatus("connecting");

    let session: EngineSession;
    try {
      session = await this.openSession(this.handlersFor(gen));
    } catch (error) {
      if (gen === this.generation && !this.paused && !this.closing) {
        this.onConnectError?.(error);
        this.setStatus("offline");
        this.scheduleRetry();
      }
      return;
    }
    if (gen !== this.generation || this.paused || this.closing) {
      session.close();
      return;
    }

    this.session = session;
    this.retryCount = 0;
    this.audioSentMs = 0;
    this.history = [];
    this.historyMs = 0;
    this.lastFinalAt = null;
    this.streamBegun = false;
    this.suspended = false;
    this.setStatus("listening");
    await this.drain(gen);
  }

  private handlersFor(gen: number): EngineSessionHandlers {
    return {
      onTokens: (tokens) => {
        if (gen !== this.generation || !this.streamBegun) return;
        const changed = this.transcript.applyEngineTokens(tokens);
        for (const e of changed) {
          if (
            e.kind === "paragraph" &&
            (this.lastFinalAt === null || e.endedAt > this.lastFinalAt)
          ) {
            this.lastFinalAt = e.endedAt;
          }
        }
        this.emit(changed);
        if (tokens.some((t) => t.kind === "endpoint")) this.checkRotation(true);
      },
      onLost: () => {
        if (gen !== this.generation || this.paused || this.closing) return;
        this.lost();
      },
    };
  }

  private lost(): void {
    this.generation++;
    this.session?.close();
    this.session = null;
    // Resend what was sent but never finalised. A chunk that began before the
    // last final word is not resent, so at most one chunk's worth (about 100 ms)
    // right after that word can be missed, rather than repeating the word.
    const cutoff = this.lastFinalAt;
    const resend =
      cutoff === null
        ? this.history
        : this.history.filter((i) => i.capturedAt >= cutoff);
    this.queue = [...resend, ...this.queue];
    this.history = [];
    this.historyMs = 0;
    this.transcript.endStream();
    this.streamBegun = false;
    this.setStatus("offline");
    this.scheduleRetry();
  }

  /**
   * Sends held audio at `backlogSpeed` times real time. The pace is worked out
   * from the clock, not from the number of timer ticks, because a hidden tab
   * may run timers only once a second; the backlog must still catch up.
   */
  private async drain(gen: number): Promise<void> {
    if (this.draining) return;
    this.draining = true;
    const live = () =>
      gen === this.generation && this.session !== null && !this.suspended;
    try {
      const startedAt = this.now();
      let sentMs = 0;
      while (live() && this.queue.length > 0) {
        const allowedMs =
          DRAIN_BURST_MS + (this.now() - startedAt) * this.backlogSpeed;
        while (live() && this.queue.length > 0 && sentMs < allowedMs) {
          const item = this.queue.shift()!;
          this.send(item);
          sentMs += durationMs(item.chunk);
        }
        if (live() && this.queue.length > 0) await this.sleep(DRAIN_TICK_MS);
      }
    } finally {
      this.draining = false;
    }
  }

  private send(item: AudioItem): void {
    if (!this.session) return;
    if (!this.streamBegun) {
      this.emit(this.transcript.beginStream(item.capturedAt));
      this.streamBegun = true;
    }
    this.session.sendAudio(item.chunk);
    const ms = durationMs(item.chunk);
    this.audioSentMs += ms;
    this.history.push(item);
    this.historyMs += ms;
    while (
      this.history.length > 1 &&
      this.historyMs - durationMs(this.history[0].chunk) >= HISTORY_LIMIT_MS
    ) {
      this.historyMs -= durationMs(this.history.shift()!.chunk);
    }
    this.checkRotation(false);
  }

  private checkRotation(atEndpoint: boolean): void {
    if (!this.session || this.suspended || this.paused || this.closing) return;
    if (
      this.rotation({ audioElapsedMs: this.audioSentMs, atEndpoint }) ===
      "rotate"
    )
      void this.rotate();
  }

  private async rotate(): Promise<void> {
    this.suspended = true;
    await this.finishSession({ flush: false });
    if (this.paused || this.closing) return;
    await this.connect();
  }

  private async finishSession({ flush }: { flush: boolean }): Promise<void> {
    const session = this.session;
    if (!session) return;
    if (flush) {
      while (this.queue.length > 0) this.send(this.queue.shift()!);
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      session.finish().catch(() => undefined),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, this.finishTimeoutMs);
      }),
    ]);
    clearTimeout(timer);
    session.close();
    this.generation++;
    this.session = null;
    this.transcript.endStream();
    this.streamBegun = false;
  }

  private scheduleRetry(): void {
    this.clearRetry();
    const delay =
      this.retryDelaysMs[
        Math.min(this.retryCount, this.retryDelaysMs.length - 1)
      ];
    this.retryCount++;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      void this.connect();
    }, delay);
  }

  private clearRetry(): void {
    if (this.retryTimer !== null) clearTimeout(this.retryTimer);
    this.retryTimer = null;
  }

  private setStatus(status: CaptureStatus): void {
    if (status === this.currentStatus) return;
    this.currentStatus = status;
    this.onStatus?.(status);
  }

  private emit(entries: TranscriptEntry[]): void {
    if (entries.length > 0) this.onEntriesChanged(entries);
  }
}
