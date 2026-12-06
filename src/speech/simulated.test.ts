import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveTranscript, type Paragraph } from "@/domain/transcript";
import { MeetingCapture } from "./meeting-capture";
import { SimulatedNetwork } from "./simulated";
import { rotationAfter } from "./stream-rotation";

beforeEach(() => vi.useFakeTimers({ now: Date.UTC(2026, 11, 4, 12) }));
afterEach(() => vi.useRealTimers());

/** Feeds 100 ms chunks of silence in real time, as the microphone does. */
async function speak(capture: MeetingCapture, ms: number) {
  for (let t = 0; t < ms; t += 100) {
    capture.pushAudio(new ArrayBuffer(3_200), Date.now());
    await vi.advanceTimersByTimeAsync(100);
  }
}

const words = (t: LiveTranscript) =>
  t.entries
    .filter((e): e is Paragraph => e.kind === "paragraph")
    .map((p) => p.text)
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;

describe("an outage rehearsed with the simulated engine", () => {
  it("holds the audio, then turns all of it into text once the network is back", async () => {
    let n = 0;
    const transcript = new LiveTranscript({ newId: () => `e${++n}` });
    const network = new SimulatedNetwork();
    const statuses: string[] = [];
    const capture = new MeetingCapture({
      transcript,
      openSession: network.opener(),
      onEntriesChanged: () => {},
      onStatus: (s) => statuses.push(s),
      retryDelaysMs: [1_000],
      backlogSpeed: 10,
    });
    capture.start();
    await vi.advanceTimersByTimeAsync(0);

    await speak(capture, 10_000);
    network.cut(20_000);
    await speak(capture, 30_000);
    // Retries pick up once the network is back; the backlog then drains.
    await vi.advanceTimersByTimeAsync(20_000);
    await capture.end();

    expect(statuses).toContain("offline");
    expect(capture.heldAudioMs).toBe(0);
    // 40 s of audio at one word per 250 ms; a few may straddle the cut.
    expect(words(transcript)).toBeGreaterThanOrEqual(150);
    expect(transcript.entries.some((e) => e.kind === "gap")).toBe(false);
    expect(
      transcript.entries.some((e) => e.kind === "speakerLabelsRestart"),
    ).toBe(true);
  });
});

describe("a stream switch rehearsed with a short threshold", () => {
  it("opens a new stream and marks the Speaker label restart", async () => {
    let n = 0;
    const transcript = new LiveTranscript({ newId: () => `e${++n}` });
    const capture = new MeetingCapture({
      transcript,
      openSession: new SimulatedNetwork().opener(),
      onEntriesChanged: () => {},
      rotation: rotationAfter(60_000, 90_000),
    });
    capture.start();
    await vi.advanceTimersByTimeAsync(0);
    await speak(capture, 120_000);
    await capture.end();

    const restarts = transcript.entries.filter(
      (e) => e.kind === "speakerLabelsRestart",
    );
    expect(restarts).toHaveLength(1);
    expect(words(transcript)).toBeGreaterThanOrEqual(470);
  });
});
