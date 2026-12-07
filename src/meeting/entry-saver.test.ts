import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Paragraph, TranscriptEntry } from "@/domain/transcript";
import { EntrySaver, type EntryStorage } from "./entry-saver";

const para = (id: string, text: string): Paragraph => ({
  kind: "paragraph",
  id,
  startedAt: 0,
  endedAt: 1,
  speaker: 1,
  text,
});

function memoryStorage(
  initial: TranscriptEntry[] = [],
): EntryStorage & { value: TranscriptEntry[] } {
  const s = {
    value: initial,
    load: () => s.value,
    store: (entries: TranscriptEntry[]) => {
      s.value = entries;
    },
  };
  return s;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("EntrySaver", () => {
  it("batches changes and saves only the newest version of each entry", async () => {
    const save = vi.fn(async () => {});
    const saver = new EntrySaver({ save, flushDelayMs: 100 });
    saver.put([para("a", "Bună")]);
    saver.put([para("a", "Bună ziua"), para("b", "Da")]);
    await vi.advanceTimersByTimeAsync(100);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith([
      para("a", "Bună ziua"),
      para("b", "Da"),
    ]);
    expect(saver.unsaved).toEqual([]);
  });

  it("keeps a local copy until the database accepts it, and retries", async () => {
    const storage = memoryStorage();
    let fail = true;
    const save = vi.fn(async () => {
      if (fail) throw new Error("offline");
    });
    const states: string[] = [];
    const saver = new EntrySaver({
      save,
      storage,
      flushDelayMs: 100,
      retryDelayMs: 1_000,
      onState: (s) => states.push(s),
    });

    saver.put([para("a", "Bună")]);
    await vi.advanceTimersByTimeAsync(100);
    expect(storage.value).toEqual([para("a", "Bună")]);
    expect(states.at(-1)).toBe("failing");

    fail = false;
    await vi.advanceTimersByTimeAsync(1_000);
    expect(save).toHaveBeenCalledTimes(2);
    expect(storage.value).toEqual([]);
    expect(states.at(-1)).toBe("saved");
  });

  it("sends entries left in the local copy by an earlier run", async () => {
    const save = vi.fn(async () => {});
    const saver = new EntrySaver({
      save,
      storage: memoryStorage([para("x", "Rămas")]),
    });
    expect(saver.unsaved).toEqual([para("x", "Rămas")]);
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledWith([para("x", "Rămas")]);
  });

  it("keeps an entry that changed while its earlier version was being saved", async () => {
    let release!: () => void;
    const save = vi.fn(
      () => new Promise<void>((resolve) => (release = resolve)),
    );
    const saver = new EntrySaver({ save, flushDelayMs: 100 });
    saver.put([para("a", "Bună")]);
    await vi.advanceTimersByTimeAsync(100);
    saver.put([para("a", "Bună ziua")]);
    release();
    await vi.advanceTimersByTimeAsync(0);
    expect(saver.unsaved).toEqual([para("a", "Bună ziua")]);
    await vi.advanceTimersByTimeAsync(100);
    release();
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenLastCalledWith([para("a", "Bună ziua")]);
    expect(saver.unsaved).toEqual([]);
  });

  it("flush saves at once and reports failure to the caller", async () => {
    const save = vi.fn(async () => {
      throw new Error("offline");
    });
    const saver = new EntrySaver({ save, flushDelayMs: 10_000 });
    saver.put([para("a", "Bună")]);
    await expect(saver.flush()).rejects.toThrow("offline");
    expect(saver.unsaved).toHaveLength(1);
  });
});
