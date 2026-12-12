import { describe, expect, it } from "vitest";
import {
  LONG_MEETING_MS,
  LONG_SNOOZE_MS,
  QUIET_MS,
  reminderDue,
} from "./reminder";

const MIN = 60_000;
const H = 60 * MIN;
const base = {
  startedAt: 0,
  listening: true,
  lastWordAt: 0,
  dismissedAt: null,
};

describe("reminderDue", () => {
  it("stays quiet while words keep coming in a normal-length Meeting", () => {
    expect(
      reminderDue({ ...base, now: 3 * H, lastWordAt: 3 * H - MIN }),
    ).toBeNull();
  });

  it("reminds after 30 minutes without words while listening", () => {
    expect(
      reminderDue({ ...base, now: H, lastWordAt: H - QUIET_MS + 1 }),
    ).toBeNull();
    expect(reminderDue({ ...base, now: H, lastWordAt: H - QUIET_MS })).toBe(
      "quiet",
    );
  });

  it("does not count quiet time during a Pause", () => {
    expect(reminderDue({ ...base, now: 2 * H, listening: false })).toBeNull();
  });

  it("after Continuă, waits another 30 quiet minutes", () => {
    const dismissedAt = H;
    expect(reminderDue({ ...base, now: H + 29 * MIN, dismissedAt })).toBeNull();
    expect(reminderDue({ ...base, now: H + 30 * MIN, dismissedAt })).toBe(
      "quiet",
    );
  });

  it("reminds once the Meeting is 10 hours old, even in a Pause, then every 2 hours", () => {
    const words = { lastWordAt: LONG_MEETING_MS - MIN };
    expect(
      reminderDue({ ...base, ...words, now: LONG_MEETING_MS - MIN }),
    ).toBeNull();
    expect(reminderDue({ ...base, ...words, now: LONG_MEETING_MS })).toBe(
      "long",
    );
    expect(
      reminderDue({ ...base, listening: false, now: LONG_MEETING_MS }),
    ).toBe("long");
    const dismissedAt = LONG_MEETING_MS;
    const later = (ms: number) => ({
      ...base,
      lastWordAt: dismissedAt + ms - MIN,
      dismissedAt,
      now: dismissedAt + ms,
    });
    expect(reminderDue(later(LONG_SNOOZE_MS - MIN))).toBeNull();
    expect(reminderDue(later(LONG_SNOOZE_MS))).toBe("long");
  });

  it("names the quiet reason first when both apply", () => {
    expect(reminderDue({ ...base, now: 11 * H })).toBe("quiet");
  });
});
