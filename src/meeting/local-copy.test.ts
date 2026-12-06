import { describe, expect, it } from "vitest";
import type { Paragraph } from "@/domain/transcript";
import {
  localCopiesOf,
  localEntryStorage,
  removeLocalCopies,
  saveLocalCopies,
} from "./local-copy";

function memoryStore() {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    map,
  };
}

const para = (id: string): Paragraph => ({
  kind: "paragraph",
  id,
  startedAt: 0,
  endedAt: 1,
  speaker: 1,
  text: "x",
});

describe("local copies", () => {
  it("are kept apart per person", () => {
    const store = memoryStore();
    localEntryStorage("ana", "m1", store).store([para("a")]);
    localEntryStorage("bogdan", "m1", store).store([para("b")]);
    expect(localEntryStorage("bogdan", "m1", store).load()).toEqual([
      para("b"),
    ]);
    expect(localCopiesOf("ana", store)).toEqual([
      { meetingId: "m1", entries: [para("a")] },
    ]);
  });

  it("are saved and removed before signing out, and the unsaved ones are counted", async () => {
    const store = memoryStore();
    localEntryStorage("ana", "m1", store).store([para("a")]);
    localEntryStorage("ana", "m2", store).store([para("b"), para("c")]);
    const left = await saveLocalCopies(
      "ana",
      async (meetingId) => {
        if (meetingId === "m2") throw new Error("offline");
      },
      store,
    );
    expect(left).toBe(2);
    expect(localCopiesOf("ana", store).map((c) => c.meetingId)).toEqual(["m2"]);

    removeLocalCopies("ana", store);
    expect(store.map.size).toBe(0);
  });
});
