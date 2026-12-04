import { describe, expect, it } from "vitest";
import { formatTranscriptTxt } from "./export-txt";
import type { TranscriptEntry } from "./transcript";

// 2026-12-04 14:32:00 in Bucharest (UTC+2).
const T0 = Date.UTC(2026, 11, 4, 12, 32, 0);
const MIN = 60_000;

describe("formatTranscriptTxt", () => {
  it("writes a header and one block per entry in Bucharest time", () => {
    const entries: TranscriptEntry[] = [
      { kind: "paragraph", id: "1", startedAt: T0, endedAt: T0 + MIN, speaker: 2, text: "Bună ziua tuturor." },
      { kind: "pause", id: "2", startedAt: T0 + 28 * MIN, endedAt: T0 + 73 * MIN },
      { kind: "speakerLabelsRestart", id: "3", startedAt: T0 + 73 * MIN },
      { kind: "paragraph", id: "4", startedAt: T0 + 74 * MIN, endedAt: T0 + 75 * MIN, speaker: null, text: "Reluăm." },
      { kind: "gap", id: "5", startedAt: T0 + 90 * MIN, endedAt: T0 + 95 * MIN },
    ];

    expect(formatTranscriptTxt({ title: "Ședința de consiliu", startedAt: T0, entries })).toBe(
      [
        "Ședința de consiliu",
        "4 decembrie 2026",
        "",
        "[14:32] Vorbitor 2: Bună ziua tuturor.",
        "",
        "[15:00–15:45] Pauză (45 min)",
        "",
        "[15:45] Numerotarea vorbitorilor reîncepe de aici.",
        "",
        "[15:46] Vorbitor necunoscut: Reluăm.",
        "",
        "[16:02–16:07] Lipsă în transcriere (5 min)",
        "",
      ].join("\n"),
    );
  });

  it("writes hours for long Pauses and an open Pause without an end", () => {
    const entries: TranscriptEntry[] = [
      { kind: "pause", id: "1", startedAt: T0, endedAt: T0 + 65 * MIN },
      { kind: "pause", id: "2", startedAt: T0 + 120 * MIN, endedAt: null },
    ];

    const text = formatTranscriptTxt({ title: "Test", startedAt: T0, entries });
    expect(text).toContain("[14:32–15:37] Pauză (1 h 05 min)");
    expect(text).toContain("[16:32] Pauză");
  });

  it("calls a Pause under a minute short instead of zero minutes", () => {
    const entries: TranscriptEntry[] = [{ kind: "pause", id: "1", startedAt: T0, endedAt: T0 + 20_000 }];
    expect(formatTranscriptTxt({ title: "Test", startedAt: T0, entries })).toContain("Pauză (sub 1 min)");
  });

  it("orders entries by time even if they were stored out of order", () => {
    const entries: TranscriptEntry[] = [
      { kind: "paragraph", id: "b", startedAt: T0 + MIN, endedAt: T0 + MIN, speaker: 1, text: "Al doilea" },
      { kind: "paragraph", id: "a", startedAt: T0, endedAt: T0, speaker: 1, text: "Primul" },
    ];

    const text = formatTranscriptTxt({ title: "Test", startedAt: T0, entries });
    expect(text.indexOf("Primul")).toBeLessThan(text.indexOf("Al doilea"));
  });
});
