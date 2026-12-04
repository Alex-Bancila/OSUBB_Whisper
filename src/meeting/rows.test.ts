import { describe, expect, it } from "vitest";
import type { TranscriptEntry } from "@/domain/transcript";
import { entryToRow, mergeEntries, rowToEntry } from "./rows";

const t = Date.UTC(2026, 11, 4, 12, 0, 0);

const entries: TranscriptEntry[] = [
  {
    kind: "paragraph",
    id: "p",
    startedAt: t,
    endedAt: t + 5_000,
    speaker: 2,
    text: "Bună ziua",
  },
  { kind: "pause", id: "pa", startedAt: t + 6_000, endedAt: null },
  { kind: "pause", id: "pb", startedAt: t + 6_000, endedAt: t + 9_000 },
  { kind: "gap", id: "g", startedAt: t + 10_000, endedAt: t + 20_000 },
  { kind: "speakerLabelsRestart", id: "r", startedAt: t + 21_000 },
];

describe("transcript entry rows", () => {
  it("round-trips every kind of entry", () => {
    for (const e of entries) expect(rowToEntry(entryToRow("m", e))).toEqual(e);
  });

  it("uses the database's names and leaves unused columns empty", () => {
    expect(entryToRow("m", entries[4])).toEqual({
      id: "r",
      meeting_id: "m",
      kind: "speaker_labels_restart",
      started_at: "2026-12-04T12:00:21.000Z",
      ended_at: null,
      speaker: null,
      text: null,
    });
  });
});

describe("mergeEntries", () => {
  it("lets the local copy win and keeps Transcript order", () => {
    const saved: TranscriptEntry[] = [
      {
        kind: "paragraph",
        id: "a",
        startedAt: t,
        endedAt: t,
        speaker: 1,
        text: "Vechi",
      },
      { kind: "gap", id: "b", startedAt: t + 10, endedAt: t + 20 },
    ];
    const local: TranscriptEntry[] = [
      {
        kind: "paragraph",
        id: "c",
        startedAt: t + 5,
        endedAt: t + 6,
        speaker: 1,
        text: "Nou",
      },
      {
        kind: "paragraph",
        id: "a",
        startedAt: t,
        endedAt: t + 1,
        speaker: 1,
        text: "Vechi, completat",
      },
    ];
    expect(mergeEntries(saved, local).map((e) => e.id)).toEqual([
      "a",
      "c",
      "b",
    ]);
    expect(mergeEntries(saved, local)[0]).toMatchObject({
      text: "Vechi, completat",
    });
  });
});
