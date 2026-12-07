import { describe, expect, it } from "vitest";
import {
  alignWords,
  compareTranscripts,
  errorSegments,
  findNames,
  stripTranscriptMarkup,
  toWords,
} from "./compare";

describe("toWords", () => {
  it("lowercases, drops punctuation and unifies cedilla letters", () => {
    expect(toWords("Bună ziua, Consiliul Director! Ştiu: ţară.")).toEqual([
      "bună",
      "ziua",
      "consiliul",
      "director",
      "știu",
      "țară",
    ]);
  });

  it("keeps hyphenated words and numbers together", () => {
    expect(toWords("într-un 2026 e-mail 60%")).toEqual([
      "într-un",
      "2026",
      "e-mail",
      "60",
    ]);
  });

  it("can ignore diacritics", () => {
    expect(toWords("Ședința își începe", { ignoreDiacritics: true })).toEqual([
      "sedinta",
      "isi",
      "incepe",
    ]);
  });
});

describe("stripTranscriptMarkup", () => {
  it("removes the .txt Export's times, Speaker labels and marker lines", () => {
    const txt = [
      "Consiliul Director",
      "4 decembrie 2026",
      "",
      "[16:50] Vorbitor 1: Bună ziua.",
      "",
      "[16:51–16:52] Pauză (sub 1 min)",
      "",
      "[16:52] Numerotarea vorbitorilor reîncepe de aici.",
      "",
      "[16:52–16:55] Lipsă în transcriere (3 min)",
      "",
      "[16:55] Vorbitor necunoscut: Mulțumesc.",
    ].join("\n");
    expect(
      stripTranscriptMarkup(txt, { dropHeader: true }).trim().split(/\s+/),
    ).toEqual(["Bună", "ziua.", "Mulțumesc."]);
  });

  it("leaves plain text alone", () => {
    expect(stripTranscriptMarkup("Bună ziua tuturor.")).toBe(
      "Bună ziua tuturor.",
    );
  });
});

describe("alignWords", () => {
  it("counts substitutions, deletions and insertions", () => {
    const ops = alignWords(["a", "b", "c", "d"], ["a", "x", "c", "d", "e"]);
    expect(ops.map((o) => o.op)).toEqual([
      "match",
      "sub",
      "match",
      "match",
      "ins",
    ]);
    const del = alignWords(["a", "b", "c"], ["a", "c"]);
    expect(del.map((o) => o.op)).toEqual(["match", "del", "match"]);
  });

  it("handles empty sides", () => {
    expect(alignWords([], ["a"]).map((o) => o.op)).toEqual(["ins"]);
    expect(alignWords(["a"], []).map((o) => o.op)).toEqual(["del"]);
  });

  it("runs on a 15-minute clip's worth of words", () => {
    const ref = Array.from({ length: 2500 }, (_, i) => `w${i % 300}`);
    const hyp = ref.map((w, i) => (i % 10 === 0 ? "x" : w));
    const ops = alignWords(ref, hyp);
    expect(ops.filter((o) => o.op !== "match")).toHaveLength(250);
  });
});

describe("findNames", () => {
  it("finds single- and multi-word names, ignoring case and punctuation", () => {
    const ref = toWords(
      "Ana Pop vorbește. Consiliul Director votează; ana pop aprobă.",
    );
    expect(findNames(ref, ["Ana Pop", "Consiliul Director", "Absent"])).toEqual(
      [
        { name: "Ana Pop", start: 0, end: 2 },
        { name: "Consiliul Director", start: 3, end: 5 },
        { name: "Ana Pop", start: 6, end: 8 },
      ],
    );
  });
});

describe("findNames with repeats", () => {
  it("counts a name given twice only once", () => {
    expect(
      findNames(toWords("OSUBB azi"), ["OSUBB", "osubb", " OSUBB "]),
    ).toEqual([{ name: "OSUBB", start: 0, end: 1 }]);
  });
});

describe("compareTranscripts", () => {
  it("gives the word error rate and how many names came out right", () => {
    const result = compareTranscripts({
      reference: "Ana Pop prezintă bugetul pentru OSUBB. Ana Pop are dreptate.",
      hypothesis:
        "Ana Popa prezintă bugetul pentru OSUBB. Ana Pop are are dreptate.",
      names: ["Ana Pop", "OSUBB"],
    });
    expect(result.referenceWords).toBe(10);
    expect(result.substitutions).toBe(1);
    expect(result.deletions).toBe(0);
    expect(result.insertions).toBe(1);
    expect(result.wer).toBeCloseTo(0.2);
    expect(result.names).toEqual({ total: 3, correct: 2, missed: ["Ana Pop"] });
  });

  it("reports the rate without diacritics separately", () => {
    const result = compareTranscripts({
      reference: "Ședința începe",
      hypothesis: "Sedinta incepe",
      names: [],
    });
    expect(result.wer).toBe(1);
    expect(result.werIgnoringDiacritics).toBe(0);
  });

  it("is zero for an empty reference and empty hypothesis", () => {
    expect(
      compareTranscripts({ reference: "", hypothesis: "", names: [] }).wer,
    ).toBe(0);
  });
});

describe("errorSegments", () => {
  it("groups neighbouring errors and marks those inside a name", () => {
    const ref = toWords("Ana Pop prezintă bugetul anual azi");
    const hyp = toWords("Ana Popa prezintă bugetu anul azi");
    const ops = alignWords(ref, hyp);
    const segments = errorSegments(ops, findNames(ref, ["Ana Pop"]));
    expect(segments).toEqual([
      { reference: "pop", hypothesis: "popa", refIndex: 1, inName: "Ana Pop" },
      {
        reference: "bugetul anual",
        hypothesis: "bugetu anul",
        refIndex: 3,
        inName: null,
      },
    ]);
  });
});
