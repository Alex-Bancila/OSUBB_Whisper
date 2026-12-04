import type { TranscriptEntry } from "@/domain/transcript";

// Saves Transcript entries as they change. The newest version of each changed
// entry waits in a local copy (which survives a crash or a closed tab) until the
// database has accepted it. Saving is batched and retried until it works.

export type EntryStorage = {
  load(): TranscriptEntry[];
  store(entries: TranscriptEntry[]): void;
};

export type SaveState = "saved" | "saving" | "failing";

type Options = {
  save: (entries: TranscriptEntry[]) => Promise<void>;
  storage?: EntryStorage;
  onState?: (state: SaveState, unsaved: number) => void;
  flushDelayMs?: number;
  retryDelayMs?: number;
};

export class EntrySaver {
  private readonly saveFn: Options["save"];
  private readonly storage?: EntryStorage;
  private readonly onState?: Options["onState"];
  private readonly flushDelayMs: number;
  private readonly retryDelayMs: number;

  private pending = new Map<string, TranscriptEntry>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight: Promise<void> | null = null;
  private failing = false;
  private stopped = false;

  constructor(options: Options) {
    this.saveFn = options.save;
    this.storage = options.storage;
    this.onState = options.onState;
    this.flushDelayMs = options.flushDelayMs ?? 1_500;
    this.retryDelayMs = options.retryDelayMs ?? 5_000;
    for (const e of this.storage?.load() ?? []) this.pending.set(e.id, e);
    if (this.pending.size > 0) this.schedule(0);
  }

  /** Entries left over from an earlier run that never reached the database. */
  get unsaved(): TranscriptEntry[] {
    return [...this.pending.values()];
  }

  put(entries: TranscriptEntry[]): void {
    if (entries.length === 0) return;
    for (const e of entries) this.pending.set(e.id, { ...e });
    this.persist();
    this.report();
    this.schedule(this.flushDelayMs);
  }

  /** Saves everything now. Resolves once all entries are saved; rejects if a save fails. */
  async flush(): Promise<void> {
    this.clearTimer();
    if (this.inFlight) await this.inFlight.catch(() => undefined);
    while (this.pending.size > 0) {
      await this.saveOnce();
    }
  }

  stop(): void {
    this.stopped = true;
    this.clearTimer();
  }

  private schedule(delay: number): void {
    if (this.stopped || this.timer !== null || this.inFlight) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.saveOnce().catch(() => this.schedule(this.retryDelayMs));
    }, delay);
  }

  private async saveOnce(): Promise<void> {
    if (this.inFlight) return this.inFlight;
    const batch = [...this.pending.values()];
    if (batch.length === 0) return;
    this.report("saving");
    const run = (async () => {
      try {
        await this.saveFn(batch);
      } catch (error) {
        this.failing = true;
        this.report();
        throw error;
      }
      // Drop only what is unchanged since the batch was taken.
      for (const e of batch) {
        const current = this.pending.get(e.id);
        if (current && sameEntry(current, e)) this.pending.delete(e.id);
      }
      this.failing = false;
      this.persist();
      this.report();
    })();
    this.inFlight = run;
    try {
      await run;
    } finally {
      this.inFlight = null;
    }
    if (this.pending.size > 0) this.schedule(this.flushDelayMs);
  }

  private persist(): void {
    this.storage?.store([...this.pending.values()]);
  }

  private report(override?: SaveState): void {
    const state: SaveState =
      override ??
      (this.failing ? "failing" : this.pending.size > 0 ? "saving" : "saved");
    this.onState?.(state, this.pending.size);
  }

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
}

function sameEntry(a: TranscriptEntry, b: TranscriptEntry): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** A local copy in localStorage, one key per Meeting. */
export function localEntryStorage(meetingId: string): EntryStorage {
  const key = `transcriere:nesalvate:${meetingId}`;
  return {
    load() {
      try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as TranscriptEntry[]) : [];
      } catch {
        return [];
      }
    },
    store(entries) {
      try {
        if (entries.length === 0) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(entries));
      } catch {
        // Storage full or blocked: the database save still goes ahead.
      }
    },
  };
}
