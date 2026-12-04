import { describe, expect, it } from "vitest";
import type { TranscriptEntry } from "@/domain/transcript";
import { continueTranscript } from "./continuation";

let n = 0;
const newId = () => `id${++n}`;

const said: TranscriptEntry = {
  kind: "paragraph",
  id: "p",
  startedAt: 0,
  endedAt: 60_000,
  speaker: 1,
  text: "Da.",
};

describe("continueTranscript", () => {
  it("starts a new Meeting with nothing added", () => {
    const { added } = continueTranscript({ entries: [], now: 1_000, newId });
    expect(added).toEqual([]);
  });

  it("marks the time since the last text as a Gap", () => {
    const { transcript, added } = continueTranscript({
      entries: [said],
      now: 300_000,
      newId,
    });
    expect(added).toEqual([
      {
        kind: "gap",
        id: expect.any(String),
        startedAt: 60_000,
        endedAt: 300_000,
      },
    ]);
    expect(transcript.entries).toHaveLength(2);
  });

  it("adds no Gap after a short stop", () => {
    expect(
      continueTranscript({ entries: [said], now: 65_000, newId }).added,
    ).toEqual([]);
  });

  it("stays in a Pause that was still going on", () => {
    const paused: TranscriptEntry = {
      kind: "pause",
      id: "pa",
      startedAt: 70_000,
      endedAt: null,
    };
    const { transcript, added } = continueTranscript({
      entries: [said, paused],
      now: 900_000,
      newId,
    });
    expect(added).toEqual([]);
    expect(transcript.isPaused).toBe(true);
  });
});
