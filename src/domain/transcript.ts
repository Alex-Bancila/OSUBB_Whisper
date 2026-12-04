// The Transcript of one Meeting, as an ordered list of entries.
// Times are wall-clock milliseconds since the epoch.

export type Paragraph = {
  kind: "paragraph";
  id: string;
  startedAt: number;
  endedAt: number;
  /** Speaker label number from the engine (1, 2, ...), or null when the engine gave none. */
  speaker: number | null;
  text: string;
};

export type PauseEntry = {
  kind: "pause";
  id: string;
  startedAt: number;
  /** Null while the Pause is still going on. */
  endedAt: number | null;
};

export type GapEntry = {
  kind: "gap";
  id: string;
  startedAt: number;
  endedAt: number;
};

/** From here on, Speaker label numbers no longer match the ones before (a new engine stream began). */
export type SpeakerLabelsRestart = {
  kind: "speakerLabelsRestart";
  id: string;
  startedAt: number;
};

export type TranscriptEntry = Paragraph | PauseEntry | GapEntry | SpeakerLabelsRestart;

/** What a speech engine reports, independent of the vendor. Offsets are from the start of the stream's audio. */
export type EngineToken =
  | {
      kind: "word";
      text: string;
      startMs: number;
      endMs: number;
      isFinal: boolean;
      speaker: number | null;
    }
  | { kind: "endpoint" };

export type ProvisionalText = { speaker: number | null; text: string };

export const DEFAULT_MAX_PARAGRAPH_CHARS = 700;

type Options = {
  newId: () => string;
  /** Saved entries to continue from, for example after a crash. */
  entries?: TranscriptEntry[];
  /** A paragraph at least this long is closed at the next endpoint, even if the speaker stays the same. */
  maxParagraphChars?: number;
};

/**
 * Builds a Transcript while a Meeting runs. Each method returns copies of the
 * entries it created or changed, so the caller can save exactly those.
 */
export class LiveTranscript {
  private readonly list: TranscriptEntry[];
  private readonly newId: () => string;
  private readonly maxParagraphChars: number;
  private open: Paragraph | null = null;
  private streamAudioStartedAt: number | null = null;
  private openPause: PauseEntry | null = null;
  private provisionalText: ProvisionalText | null = null;

  constructor(options: Options) {
    this.newId = options.newId;
    this.maxParagraphChars = options.maxParagraphChars ?? DEFAULT_MAX_PARAGRAPH_CHARS;
    this.list = (options.entries ?? []).map((e) => ({ ...e }));
    const last = this.list.at(-1);
    if (last?.kind === "pause" && last.endedAt === null) this.openPause = last;
  }

  get entries(): readonly TranscriptEntry[] {
    return this.list;
  }

  get provisional(): ProvisionalText | null {
    return this.provisionalText;
  }

  get isPaused(): boolean {
    return this.openPause !== null;
  }

  /** The latest moment the Transcript accounts for, or null if it is empty. */
  get lastActivityAt(): number | null {
    let latest: number | null = null;
    for (const e of this.list) {
      const t = "endedAt" in e && e.endedAt !== null ? e.endedAt : e.startedAt;
      if (latest === null || t > latest) latest = t;
    }
    return latest;
  }

  /**
   * Call when an engine stream opens. `audioStartedAt` is the wall-clock time of
   * the first audio sample sent on it. Every stream after the first restarts
   * Speaker label numbering, so a marker is added.
   */
  beginStream(audioStartedAt: number): TranscriptEntry[] {
    if (this.openPause) throw new Error("Cannot begin a stream during a Pause.");
    this.closeParagraph();
    const hadContent = this.list.length > 0;
    this.streamAudioStartedAt = audioStartedAt;
    if (!hadContent) return [];
    const marker: SpeakerLabelsRestart = {
      kind: "speakerLabelsRestart",
      id: this.newId(),
      startedAt: audioStartedAt,
    };
    this.list.push(marker);
    return [{ ...marker }];
  }

  applyEngineTokens(tokens: EngineToken[]): TranscriptEntry[] {
    if (this.streamAudioStartedAt === null || this.openPause) {
      throw new Error("No engine stream is open.");
    }
    const base = this.streamAudioStartedAt;
    const changed = new Set<TranscriptEntry>();
    const pending: Extract<EngineToken, { kind: "word" }>[] = [];

    for (const token of tokens) {
      if (token.kind === "endpoint") {
        if (this.open && this.open.text.length >= this.maxParagraphChars) this.closeParagraph();
        continue;
      }
      if (!token.isFinal) {
        pending.push(token);
        continue;
      }
      const p = this.paragraphFor(token.speaker, base + token.startMs);
      p.text = p.text === "" ? token.text.trimStart() : p.text + token.text;
      p.endedAt = base + token.endMs;
      if (p.speaker === null) p.speaker = token.speaker;
      changed.add(p);
    }

    const text = pending.map((t) => t.text).join("").trim();
    this.provisionalText = text === "" ? null : { speaker: pending[0].speaker, text };

    return [...changed].map((e) => ({ ...e }));
  }

  pause(at: number): TranscriptEntry[] {
    if (this.openPause) throw new Error("Already paused.");
    this.endStream();
    const entry: PauseEntry = { kind: "pause", id: this.newId(), startedAt: at, endedAt: null };
    this.list.push(entry);
    this.openPause = entry;
    return [{ ...entry }];
  }

  resume(at: number): TranscriptEntry[] {
    if (!this.openPause) throw new Error("Not paused.");
    const entry = this.openPause;
    entry.endedAt = at;
    this.openPause = null;
    return [{ ...entry }];
  }

  /** Records a stretch with no text because the app was not running. */
  addGap(startedAt: number, endedAt: number): TranscriptEntry[] {
    this.endStream();
    const entry: GapEntry = { kind: "gap", id: this.newId(), startedAt, endedAt };
    this.list.push(entry);
    return [{ ...entry }];
  }

  /** Call when the engine stream closes, for whatever reason. */
  endStream(): void {
    this.closeParagraph();
    this.streamAudioStartedAt = null;
    this.provisionalText = null;
  }

  private paragraphFor(speaker: number | null, startedAt: number): Paragraph {
    const current = this.open;
    const speakerChanged =
      current !== null && speaker !== null && current.speaker !== null && speaker !== current.speaker;
    if (current && !speakerChanged) return current;

    const p: Paragraph = {
      kind: "paragraph",
      id: this.newId(),
      startedAt,
      endedAt: startedAt,
      speaker,
      text: "",
    };
    this.list.push(p);
    this.open = p;
    return p;
  }

  private closeParagraph(): void {
    this.open = null;
  }
}
