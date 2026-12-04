import { describe, expect, it } from "vitest";
import { LiveTranscript, type EngineToken } from "./transcript";

// 2026-12-04 14:32:00 in Bucharest (UTC+2).
const T0 = Date.UTC(2026, 11, 4, 12, 32, 0);

function idCounter() {
  let n = 0;
  return () => `e${++n}`;
}

function word(
  text: string,
  startMs: number,
  speaker: number | null,
  isFinal = true,
): EngineToken {
  return { kind: "word", text, startMs, endMs: startMs + 400, isFinal, speaker };
}

const endpoint: EngineToken = { kind: "endpoint" };

describe("LiveTranscript", () => {
  it("joins final words from one speaker into one paragraph timed from the audio start", () => {
    const t = new LiveTranscript({ newId: idCounter() });
    t.beginStream(T0);
    t.applyEngineTokens([word(" Bună", 1000, 1), word(" ziua", 1500, 1)]);

    expect(t.entries).toEqual([
      {
        kind: "paragraph",
        id: "e1",
        startedAt: T0 + 1000,
        endedAt: T0 + 1900,
        speaker: 1,
        text: "Bună ziua",
      },
    ]);
  });

  it("starts a new paragraph when the Speaker label changes", () => {
    const t = new LiveTranscript({ newId: idCounter() });
    t.beginStream(T0);
    t.applyEngineTokens([word("Da", 0, 1), word(" Nu", 2000, 2)]);

    expect(t.entries.map((e) => (e.kind === "paragraph" ? [e.speaker, e.text] : e.kind))).toEqual([
      [1, "Da"],
      [2, "Nu"],
    ]);
  });

  it("keeps a word with no Speaker label in the current paragraph", () => {
    const t = new LiveTranscript({ newId: idCounter() });
    t.beginStream(T0);
    t.applyEngineTokens([word("Da", 0, 1), word(" sigur", 500, null)]);

    expect(t.entries).toHaveLength(1);
    expect(t.entries[0]).toMatchObject({ speaker: 1, text: "Da sigur" });
  });

  it("splits a long monologue at the next endpoint", () => {
    const t = new LiveTranscript({ newId: idCounter(), maxParagraphChars: 10 });
    t.beginStream(T0);
    t.applyEngineTokens([word("Primul", 0, 1), word(" paragraf", 500, 1), endpoint, word(" Al doilea", 3000, 1)]);

    expect(t.entries.map((e) => (e.kind === "paragraph" ? e.text : e.kind))).toEqual([
      "Primul paragraf",
      "Al doilea",
    ]);
  });

  it("does not split a short paragraph at an endpoint", () => {
    const t = new LiveTranscript({ newId: idCounter(), maxParagraphChars: 100 });
    t.beginStream(T0);
    t.applyEngineTokens([word("Da", 0, 1), endpoint, word(" și nu", 2000, 1)]);

    expect(t.entries).toHaveLength(1);
  });

  it("shows non-final words as provisional text without storing them", () => {
    const t = new LiveTranscript({ newId: idCounter() });
    t.beginStream(T0);
    t.applyEngineTokens([word("Da", 0, 1), word(" poate", 500, 2, false), word(" că", 900, 2, false)]);

    expect(t.entries).toHaveLength(1);
    expect(t.provisional).toEqual({ speaker: 2, text: "poate că" });

    t.applyEngineTokens([word(" poate", 500, 2)]);
    expect(t.provisional).toBeNull();
  });

  it("returns only the entries that changed, as copies", () => {
    const t = new LiveTranscript({ newId: idCounter() });
    t.beginStream(T0);
    const first = t.applyEngineTokens([word("Da", 0, 1)]);
    const second = t.applyEngineTokens([word(" Nu", 1000, 2)]);

    expect(first).toEqual([expect.objectContaining({ id: "e1", text: "Da" })]);
    expect(second).toEqual([expect.objectContaining({ id: "e2", text: "Nu" })]);

    (second[0] as { text: string }).text = "changed";
    expect(t.entries[1]).toMatchObject({ text: "Nu" });
  });

  it("marks a Speaker label restart when a later stream begins", () => {
    const t = new LiveTranscript({ newId: idCounter() });
    t.beginStream(T0);
    t.applyEngineTokens([word("Da", 0, 1)]);
    const changed = t.beginStream(T0 + 60_000);
    t.applyEngineTokens([word("Nu", 0, 1)]);

    expect(changed).toEqual([{ kind: "speakerLabelsRestart", id: "e2", startedAt: T0 + 60_000 }]);
    expect(t.entries.map((e) => e.kind)).toEqual(["paragraph", "speakerLabelsRestart", "paragraph"]);
  });

  it("records a Pause with its start and end, and starts a new paragraph after it", () => {
    const t = new LiveTranscript({ newId: idCounter() });
    t.beginStream(T0);
    t.applyEngineTokens([word("Da", 0, 1)]);

    expect(t.pause(T0 + 10_000)).toEqual([
      { kind: "pause", id: "e2", startedAt: T0 + 10_000, endedAt: null },
    ]);
    expect(t.isPaused).toBe(true);

    expect(t.resume(T0 + 70_000)).toEqual([
      { kind: "pause", id: "e2", startedAt: T0 + 10_000, endedAt: T0 + 70_000 },
    ]);
    t.beginStream(T0 + 70_000);
    t.applyEngineTokens([word("Continuăm", 0, 1)]);

    expect(t.entries.map((e) => e.kind)).toEqual(["paragraph", "pause", "speakerLabelsRestart", "paragraph"]);
  });

  it("refuses to pause twice or resume when not paused", () => {
    const t = new LiveTranscript({ newId: idCounter() });
    t.pause(T0);
    expect(() => t.pause(T0 + 1)).toThrow();
    t.resume(T0 + 2);
    expect(() => t.resume(T0 + 3)).toThrow();
  });

  it("records a Gap and continues in a new paragraph", () => {
    const t = new LiveTranscript({ newId: idCounter() });
    t.beginStream(T0);
    t.applyEngineTokens([word("Da", 0, 1)]);

    expect(t.addGap(T0 + 5_000, T0 + 65_000)).toEqual([
      { kind: "gap", id: "e2", startedAt: T0 + 5_000, endedAt: T0 + 65_000 },
    ]);
  });

  it("continues from saved entries after a crash", () => {
    const saved = [
      { kind: "paragraph" as const, id: "old", startedAt: T0, endedAt: T0 + 500, speaker: 1, text: "Da" },
    ];
    const t = new LiveTranscript({ newId: idCounter(), entries: saved });
    t.beginStream(T0 + 120_000);
    t.applyEngineTokens([word("Nu", 0, 1)]);

    expect(t.entries.map((e) => e.kind)).toEqual(["paragraph", "speakerLabelsRestart", "paragraph"]);
    expect(t.lastActivityAt).toBe(T0 + 120_400);
  });

  it("refuses engine words before a stream has begun", () => {
    const t = new LiveTranscript({ newId: idCounter() });
    expect(() => t.applyEngineTokens([word("Da", 0, 1)])).toThrow();
  });
});
