import type { TranscriptEntry } from "@/domain/transcript";
import type { EntryStorage } from "./entry-saver";

// The browser's copy of Transcript entries the database has not accepted yet
// (see EntrySaver). Each copy is tied to the person who made it, so another
// person signing in on the same laptop is never shown it, and signing out
// saves or removes it.

const PREFIX = "transcriere:nesalvate:";

type Store = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem" | "key" | "length"
>;

const keyFor = (userId: string, meetingId: string) =>
  `${PREFIX}${userId}:${meetingId}`;

export function localEntryStorage(
  userId: string,
  meetingId: string,
  store: Store = localStorage,
): EntryStorage {
  const key = keyFor(userId, meetingId);
  return {
    load() {
      try {
        const raw = store.getItem(key);
        return raw ? (JSON.parse(raw) as TranscriptEntry[]) : [];
      } catch {
        return [];
      }
    },
    store(entries) {
      try {
        if (entries.length === 0) store.removeItem(key);
        else store.setItem(key, JSON.stringify(entries));
      } catch {
        // Storage full or blocked: the database save still goes ahead.
      }
    },
  };
}

export type LocalCopy = { meetingId: string; entries: TranscriptEntry[] };

/** Every unsaved copy this person left in this browser. */
export function localCopiesOf(
  userId: string,
  store: Store = localStorage,
): LocalCopy[] {
  const prefix = `${PREFIX}${userId}:`;
  const copies: LocalCopy[] = [];
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i);
    if (!key?.startsWith(prefix)) continue;
    const meetingId = key.slice(prefix.length);
    const entries = localEntryStorage(userId, meetingId, store).load();
    if (entries.length > 0) copies.push({ meetingId, entries });
  }
  return copies;
}

/**
 * Before signing out: tries to save each copy, removes the ones that were
 * saved, and returns how many entries could not be saved and are still here.
 */
export async function saveLocalCopies(
  userId: string,
  save: (meetingId: string, entries: TranscriptEntry[]) => Promise<void>,
  store: Store = localStorage,
): Promise<number> {
  let left = 0;
  for (const copy of localCopiesOf(userId, store)) {
    try {
      await save(copy.meetingId, copy.entries);
      store.removeItem(keyFor(userId, copy.meetingId));
    } catch {
      left += copy.entries.length;
    }
  }
  return left;
}

/** Removes this person's copies, whatever they hold. */
export function removeLocalCopies(
  userId: string,
  store: Store = localStorage,
): void {
  for (const { meetingId } of localCopiesOf(userId, store))
    store.removeItem(keyFor(userId, meetingId));
}
