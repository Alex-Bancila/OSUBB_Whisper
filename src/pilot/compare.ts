// The pilot comparison (work package 8): how far each engine's text is from a
// hand-checked reference, by word error rate and by names got right.
// Runs in the browser only; nothing is stored.

export type WordOptions = { ignoreDiacritics?: boolean };

/** Old cedilla letters that look like ș and ț; both forms occur in Romanian text. */
const CEDILLA: Record<string, string> = { ş: "ș", ţ: "ț", Ş: "Ș", Ţ: "Ț" };

/** Words for comparison: lower case, no punctuation, ș/ț in one form. */
export function toWords(
  text: string,
  { ignoreDiacritics = false }: WordOptions = {},
): string[] {
  let t = text.replace(/[şţŞŢ]/g, (c) => CEDILLA[c]).toLocaleLowerCase("ro-RO");
  if (ignoreDiacritics) t = t.normalize("NFD").replace(/\p{M}/gu, "");
  return t
    .split(/[^\p{L}\p{N}-]+/u)
    .map((w) => w.replace(/^-+|-+$/g, ""))
    .filter(Boolean);
}

/**
 * Removes what our .txt Export adds around the words (times, "Vorbitor N:",
 * Pause, Gap and Speaker label restart lines), so an Export can be pasted
 * as is. `dropHeader` also drops the title and date lines at the top.
 */
export function stripTranscriptMarkup(
  text: string,
  { dropHeader = false } = {},
): string {
  let lines = text.split(/\r?\n/);
  if (
    dropHeader &&
    /^\[\d/.test(lines.find((l, i) => i >= 2 && l.trim() !== "") ?? "")
  )
    lines = lines.slice(2);
  return lines
    .filter(
      (l) =>
        !/^\[[\d:–-]+\]\s*(Pauză|Lipsă în transcriere|Numerotarea vorbitorilor reîncepe)/.test(
          l,
        ),
    )
    .map((l) =>
      l
        .replace(/^\[[\d:–-]+\]\s*/, "")
        .replace(/^Vorbitor (\d+|necunoscut):\s*/, ""),
    )
    .join("\n");
}

export type AlignOp =
  | { op: "match"; ref: string; hyp: string; refIndex: number }
  | { op: "sub"; ref: string; hyp: string; refIndex: number }
  | { op: "del"; ref: string; refIndex: number }
  /** refIndex: the reference word this insertion comes before. */
  | { op: "ins"; hyp: string; refIndex: number };

const MATCH = 0;
const SUB = 1;
const DEL = 2;
const INS = 3;

/** Minimum-edit alignment of two word lists (Levenshtein on words). */
export function alignWords(
  ref: readonly string[],
  hyp: readonly string[],
): AlignOp[] {
  const n = ref.length;
  const m = hyp.length;
  const width = m + 1;
  // Each cell's best move; costs kept for two rows only.
  const moves = new Uint8Array((n + 1) * width);
  let prev = new Uint32Array(width);
  let cur = new Uint32Array(width);
  for (let j = 0; j <= m; j++) {
    prev[j] = j;
    moves[j] = INS;
  }
  for (let i = 1; i <= n; i++) {
    cur[0] = i;
    moves[i * width] = DEL;
    for (let j = 1; j <= m; j++) {
      const same = ref[i - 1] === hyp[j - 1];
      let best = prev[j - 1] + (same ? 0 : 1);
      let move = same ? MATCH : SUB;
      if (prev[j] + 1 < best) {
        best = prev[j] + 1;
        move = DEL;
      }
      if (cur[j - 1] + 1 < best) {
        best = cur[j - 1] + 1;
        move = INS;
      }
      cur[j] = best;
      moves[i * width + j] = move;
    }
    [prev, cur] = [cur, prev];
  }

  const ops: AlignOp[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const move = i === 0 ? INS : j === 0 ? DEL : moves[i * width + j];
    if (move === MATCH || move === SUB) {
      ops.push({
        op: move === MATCH ? "match" : "sub",
        ref: ref[i - 1],
        hyp: hyp[j - 1],
        refIndex: i - 1,
      });
      i--;
      j--;
    } else if (move === DEL) {
      ops.push({ op: "del", ref: ref[i - 1], refIndex: i - 1 });
      i--;
    } else {
      ops.push({ op: "ins", hyp: hyp[j - 1], refIndex: i });
      j--;
    }
  }
  return ops.reverse();
}

export type NameOccurrence = { name: string; start: number; end: number };

/** Where each name (one or more words) occurs in the reference words. */
export function findNames(
  refWords: readonly string[],
  names: readonly string[],
): NameOccurrence[] {
  const found: NameOccurrence[] = [];
  const seen = new Set<string>();
  for (const name of names) {
    const words = toWords(name);
    const key = words.join(" ");
    // The same name from the Glossary and from the extra list counts once.
    if (words.length === 0 || seen.has(key)) continue;
    seen.add(key);
    for (let s = 0; s + words.length <= refWords.length; s++) {
      if (words.every((w, k) => refWords[s + k] === w))
        found.push({ name, start: s, end: s + words.length });
    }
  }
  return found.sort((a, b) => a.start - b.start);
}

export type Comparison = {
  referenceWords: number;
  hypothesisWords: number;
  substitutions: number;
  deletions: number;
  insertions: number;
  /** (substitutions + deletions + insertions) / reference words. */
  wer: number;
  werIgnoringDiacritics: number;
  names: { total: number; correct: number; missed: string[] };
  ops: AlignOp[];
  occurrences: NameOccurrence[];
};

function rate(errors: number, words: number): number {
  return words === 0 ? (errors === 0 ? 0 : 1) : errors / words;
}

function countErrors(ops: readonly AlignOp[]) {
  let substitutions = 0;
  let deletions = 0;
  let insertions = 0;
  for (const o of ops) {
    if (o.op === "sub") substitutions++;
    else if (o.op === "del") deletions++;
    else if (o.op === "ins") insertions++;
  }
  return { substitutions, deletions, insertions };
}

export function compareTranscripts({
  reference,
  hypothesis,
  names,
}: {
  reference: string;
  hypothesis: string;
  names: readonly string[];
}): Comparison {
  const ref = toWords(reference);
  const hyp = toWords(hypothesis);
  const ops = alignWords(ref, hyp);
  const counts = countErrors(ops);

  const plainRef = toWords(reference, { ignoreDiacritics: true });
  const plain = countErrors(
    alignWords(plainRef, toWords(hypothesis, { ignoreDiacritics: true })),
  );

  // A name is right when every one of its words was matched, with nothing inserted inside it.
  const wrongRef = new Uint8Array(ref.length);
  for (const o of ops) {
    if (o.op === "sub" || o.op === "del") wrongRef[o.refIndex] = 1;
  }
  const insertedBefore = new Set(
    ops.filter((o) => o.op === "ins").map((o) => o.refIndex),
  );
  const occurrences = findNames(ref, names);
  const missed: string[] = [];
  for (const occ of occurrences) {
    let ok = true;
    for (let k = occ.start; k < occ.end && ok; k++) {
      if (wrongRef[k] || (k > occ.start && insertedBefore.has(k))) ok = false;
    }
    if (!ok) missed.push(occ.name);
  }

  return {
    referenceWords: ref.length,
    hypothesisWords: hyp.length,
    ...counts,
    wer: rate(
      counts.substitutions + counts.deletions + counts.insertions,
      ref.length,
    ),
    werIgnoringDiacritics: rate(
      plain.substitutions + plain.deletions + plain.insertions,
      plainRef.length,
    ),
    names: {
      total: occurrences.length,
      correct: occurrences.length - missed.length,
      missed,
    },
    ops,
    occurrences,
  };
}

export type ErrorSegment = {
  /** Reference words in this stretch; empty for a pure insertion. */
  reference: string;
  /** What the engine wrote instead; empty for a pure deletion. */
  hypothesis: string;
  refIndex: number;
  /** The name this stretch falls in, if any. */
  inName: string | null;
};

/** Runs of neighbouring errors, for reading the mistakes one by one. */
export function errorSegments(
  ops: readonly AlignOp[],
  occurrences: readonly NameOccurrence[],
): ErrorSegment[] {
  const segments: ErrorSegment[] = [];
  let ref: string[] = [];
  let hyp: string[] = [];
  let start = -1;
  let last = -1;

  const flush = () => {
    if (start < 0) return;
    const name =
      occurrences.find((o) => o.start <= last && start < o.end) ?? null;
    segments.push({
      reference: ref.join(" "),
      hypothesis: hyp.join(" "),
      refIndex: start,
      inName: name?.name ?? null,
    });
    ref = [];
    hyp = [];
    start = -1;
  };

  for (const o of ops) {
    if (o.op === "match") {
      flush();
      continue;
    }
    if (start < 0) start = o.refIndex;
    last = o.op === "ins" ? Math.max(start, o.refIndex - 1) : o.refIndex;
    if (o.op !== "ins") ref.push(o.ref);
    if (o.op !== "del") hyp.push(o.hyp);
  }
  flush();
  return segments;
}
