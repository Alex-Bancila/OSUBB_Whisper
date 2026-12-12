// The reminder for a Meeting someone may have forgotten to end. It only warns;
// it never ends the Meeting by itself.

/** No new words for this long while listening. */
export const QUIET_MS = 30 * 60_000;
/** A Meeting this old gets a reminder even if words keep coming. */
export const LONG_MEETING_MS = 10 * 60 * 60_000;
/** After Continuă on a long Meeting, the next reminder comes this much later. */
export const LONG_SNOOZE_MS = 2 * 60 * 60_000;

export type ReminderReason = "quiet" | "long";

export type ReminderLimits = {
  quietMs: number;
  longMs: number;
  snoozeMs: number;
};

export const DEFAULT_LIMITS: ReminderLimits = {
  quietMs: QUIET_MS,
  longMs: LONG_MEETING_MS,
  snoozeMs: LONG_SNOOZE_MS,
};

export function reminderDue({
  now,
  startedAt,
  listening,
  lastWordAt,
  dismissedAt,
  limits = DEFAULT_LIMITS,
}: {
  now: number;
  /** When the Meeting started. */
  startedAt: number;
  /** Listening, not in a Pause. */
  listening: boolean;
  /** When the last words arrived (or listening began or resumed). */
  lastWordAt: number;
  /** When the Operator last pressed Continuă on a reminder. */
  dismissedAt: number | null;
  /** Shorter limits for rehearsals; the defaults otherwise. */
  limits?: ReminderLimits;
}): ReminderReason | null {
  const { quietMs, longMs, snoozeMs } = limits;
  if (
    listening &&
    now - Math.max(lastWordAt, dismissedAt ?? -Infinity) >= quietMs
  )
    return "quiet";
  if (
    now - startedAt >= longMs &&
    (dismissedAt === null || now - dismissedAt >= snoozeMs)
  )
    return "long";
  return null;
}
