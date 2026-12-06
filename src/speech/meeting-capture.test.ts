import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  LiveTranscript,
  type EngineToken,
  type TranscriptEntry,
} from "@/domain/transcript";
import {
  BYTES_PER_MS,
  MeetingCapture,
  type EngineSession,
  type EngineSessionHandlers,
} from "./meeting-capture";

const T0 = Date.UTC(2026, 11, 4, 12, 32, 0);

/** A chunk of `ms` milliseconds of 16 kHz mono PCM, tagged so tests can tell chunks apart. */
function pcm(ms: number, tag: number): ArrayBuffer {
  const buffer = new ArrayBuffer(ms * BYTES_PER_MS);
  new Uint8Array(buffer)[0] = tag;
  return buffer;
}
const tagOf = (b: ArrayBuffer) => new Uint8Array(b)[0];

class FakeSession implements EngineSession {
  sent: ArrayBuffer[] = [];
  finished = false;
  closed = false;
  constructor(readonly handlers: EngineSessionHandlers) {}
  sendAudio(chunk: ArrayBuffer) {
    this.sent.push(chunk);
  }
  async finish() {
    this.finished = true;
  }
  close() {
    this.closed = true;
  }
  tokens(tokens: EngineToken[]) {
    this.handlers.onTokens(tokens);
  }
}

function word(
  text: string,
  startMs: number,
  endMs: number,
  speaker = 1,
): EngineToken {
  return { kind: "word", text, startMs, endMs, isFinal: true, speaker };
}

function setup(
  options: { failOpens?: number; rotation?: MeetingCaptureRotation } = {},
) {
  let ids = 0;
  const transcript = new LiveTranscript({ newId: () => `e${++ids}` });
  const sessions: FakeSession[] = [];
  const changes: TranscriptEntry[] = [];
  const statuses: string[] = [];
  let failures = options.failOpens ?? 0;
  // The drain paces itself by this clock; each sleep moves it on.
  let clock = T0;
  const capture = new MeetingCapture({
    transcript,
    openSession: async (handlers) => {
      if (failures > 0) {
        failures--;
        throw new Error("offline");
      }
      const s = new FakeSession(handlers);
      sessions.push(s);
      return s;
    },
    onEntriesChanged: (entries) => changes.push(...entries),
    onStatus: (s) => statuses.push(s),
    sleep: async (ms) => {
      clock += ms;
    },
    now: () => clock,
    retryDelaysMs: [1000, 2000],
    rotation: options.rotation,
  });
  return { capture, transcript, sessions, changes, statuses };
}
type MeetingCaptureRotation = ConstructorParameters<
  typeof MeetingCapture
>[0]["rotation"];

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("MeetingCapture", () => {
  it("queues audio until the stream opens, then sends it in order and goes live", async () => {
    const { capture, sessions, statuses } = setup();
    capture.start();
    capture.pushAudio(pcm(100, 1), T0);
    capture.pushAudio(pcm(100, 2), T0 + 100);
    await vi.runAllTimersAsync();
    capture.pushAudio(pcm(100, 3), T0 + 200);

    expect(sessions[0].sent.map(tagOf)).toEqual([1, 2, 3]);
    expect(statuses).toEqual(["connecting", "listening"]);
    expect(capture.status).toBe("listening");
  });

  it("times words from the first chunk sent on the stream", async () => {
    const { capture, sessions, transcript } = setup();
    capture.start();
    capture.pushAudio(pcm(100, 1), T0);
    await vi.runAllTimersAsync();
    sessions[0].tokens([word("Bună", 1000, 1400)]);

    expect(transcript.entries[0]).toMatchObject({
      startedAt: T0 + 1000,
      endedAt: T0 + 1400,
      text: "Bună",
    });
  });

  it("holds all audio while offline, then resends everything after the last final word on a new stream", async () => {
    const { capture, sessions, transcript, statuses } = setup();
    capture.start();
    await vi.runAllTimersAsync();
    capture.pushAudio(pcm(1000, 1), T0);
    capture.pushAudio(pcm(1000, 2), T0 + 1000);
    capture.pushAudio(pcm(1000, 3), T0 + 2000);
    sessions[0].tokens([word("Da", 0, 900)]);

    sessions[0].handlers.onLost(new Error("network"));
    expect(capture.status).toBe("offline");
    capture.pushAudio(pcm(1000, 4), T0 + 3000);
    capture.pushAudio(pcm(1000, 5), T0 + 4000);
    await vi.advanceTimersByTimeAsync(1000);

    // Chunk 1 holds the finalised "Da"; chunks 2 and 3 were sent but never finalised.
    expect(sessions[1].sent.map(tagOf)).toEqual([2, 3, 4, 5]);
    expect(statuses.slice(-2)).toEqual(["offline", "listening"]);

    sessions[1].tokens([word("Nu", 500, 900)]);
    expect(transcript.entries.map((e) => e.kind)).toEqual([
      "paragraph",
      "speakerLabelsRestart",
      "paragraph",
    ]);
    expect(transcript.entries[2]).toMatchObject({
      text: "Nu",
      startedAt: T0 + 1000 + 500,
    });
  });

  it("keeps retrying with backoff while the engine cannot be reached", async () => {
    const { capture, sessions } = setup({ failOpens: 3 });
    capture.start();
    capture.pushAudio(pcm(100, 1), T0);
    await vi.advanceTimersByTimeAsync(0);
    expect(capture.status).toBe("offline");

    await vi.advanceTimersByTimeAsync(1000 + 2000 + 2000);
    expect(sessions).toHaveLength(1);
    expect(sessions[0].sent.map(tagOf)).toEqual([1]);
  });

  it("ignores tokens from a stream that has been replaced", async () => {
    const { capture, sessions, transcript } = setup();
    capture.start();
    capture.pushAudio(pcm(100, 1), T0);
    await vi.runAllTimersAsync();
    const old = sessions[0];
    old.handlers.onLost(new Error("network"));
    old.tokens([word("Târziu", 0, 100)]);

    expect(transcript.entries).toHaveLength(0);
  });

  it("on Pause, finishes the stream, sends no audio, and records the Pause", async () => {
    const { capture, sessions, transcript } = setup();
    capture.start();
    capture.pushAudio(pcm(100, 1), T0);
    await vi.runAllTimersAsync();

    await capture.pause(T0 + 1000);
    capture.pushAudio(pcm(100, 2), T0 + 1100);
    await vi.runAllTimersAsync();

    expect(sessions[0].finished).toBe(true);
    expect(sessions).toHaveLength(1);
    expect(sessions[0].sent.map(tagOf)).toEqual([1]);
    expect(capture.status).toBe("paused");
    expect(transcript.entries.at(-1)).toMatchObject({
      kind: "pause",
      startedAt: T0 + 1000,
      endedAt: null,
    });
  });

  it("on resume, closes the Pause and opens a new stream", async () => {
    const { capture, sessions, transcript } = setup();
    capture.start();
    capture.pushAudio(pcm(100, 1), T0);
    await vi.runAllTimersAsync();
    await capture.pause(T0 + 1000);

    capture.resume(T0 + 60_000);
    capture.pushAudio(pcm(100, 2), T0 + 60_000);
    await vi.runAllTimersAsync();

    expect(sessions[1].sent.map(tagOf)).toEqual([2]);
    expect(transcript.entries.find((e) => e.kind === "pause")).toMatchObject({
      endedAt: T0 + 60_000,
    });
  });

  it("switches to a new stream when the rotation rule says so, without losing audio", async () => {
    const rotation = vi.fn(({ audioElapsedMs }: { audioElapsedMs: number }) =>
      audioElapsedMs >= 2000 ? ("rotate" as const) : ("continue" as const),
    );
    const { capture, sessions } = setup({ rotation });
    capture.start();
    await vi.runAllTimersAsync();
    capture.pushAudio(pcm(1000, 1), T0);
    capture.pushAudio(pcm(1000, 2), T0 + 1000);
    capture.pushAudio(pcm(1000, 3), T0 + 2000);
    await vi.runAllTimersAsync();
    capture.pushAudio(pcm(1000, 4), T0 + 3000);

    expect(sessions[0].finished).toBe(true);
    expect(sessions[0].sent.map(tagOf)).toEqual([1, 2]);
    expect(sessions[1].sent.map(tagOf)).toEqual([3, 4]);
  });

  it("on End, finishes the stream and records unsent audio as a Gap", async () => {
    const { capture, sessions, transcript } = setup();
    capture.start();
    await vi.runAllTimersAsync();
    capture.pushAudio(pcm(1000, 1), T0);
    sessions[0].tokens([word("Da", 0, 1000)]);
    sessions[0].handlers.onLost(new Error("network"));
    capture.pushAudio(pcm(1000, 2), T0 + 1000);

    await capture.end();
    capture.pushAudio(pcm(1000, 3), T0 + 2000);
    await vi.runAllTimersAsync();

    expect(capture.status).toBe("ended");
    expect(sessions).toHaveLength(1);
    expect(transcript.entries.at(-1)).toMatchObject({
      kind: "gap",
      startedAt: T0 + 1000,
      endedAt: T0 + 2000,
    });
  });
});

describe("MeetingCapture in a hidden tab", () => {
  it("still sends held audio faster than real time when timers fire only once a second", async () => {
    let clock = T0;
    let sleeps = 0;
    const sent: ArrayBuffer[] = [];
    let ids = 0;
    const capture = new MeetingCapture({
      transcript: new LiveTranscript({ newId: () => `e${++ids}` }),
      openSession: async () => ({
        sendAudio: (c) => void sent.push(c),
        finish: async () => {},
        close: () => {},
      }),
      onEntriesChanged: () => {},
      backlogSpeed: 3,
      // A background tab: every timer, however short, takes a second.
      sleep: async () => {
        sleeps++;
        clock += 1_000;
      },
      now: () => clock,
    });
    // One minute of audio held before the stream opens.
    for (let i = 0; i < 600; i++) capture.pushAudio(pcm(100, 0), T0 + i * 100);
    capture.start();
    await vi.runAllTimersAsync();

    expect(sent).toHaveLength(600);
    // 60 s at three times real time is about 20 s, not one second per chunk.
    expect(sleeps).toBeLessThanOrEqual(21);
  });
});
