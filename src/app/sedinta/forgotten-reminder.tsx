"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatDuration } from "@/domain/time";
import {
  DEFAULT_LIMITS,
  reminderDue,
  type ReminderLimits,
  type ReminderReason,
} from "@/meeting/reminder";

const TICK_MS = 15_000;

/**
 * Warns when a Meeting may have been forgotten: no words for a while, or a
 * very long Meeting. Plays a short sound and marks the tab title. It never
 * ends the Meeting; the Operator chooses Continuă or Încheie.
 */
export function ForgottenMeetingReminder({
  startedAt,
  listening,
  entries,
  provisional,
  limits = DEFAULT_LIMITS,
  onEnd,
}: {
  startedAt: number;
  /** Listening, not in a Pause. */
  listening: boolean;
  /** The Transcript's entries and the text still being heard: new words change one of them. */
  entries: unknown;
  provisional: unknown;
  limits?: ReminderLimits;
  onEnd: () => void;
}) {
  const lastWordAt = useRef(0);
  const dismissedAt = useRef<number | null>(null);
  const [due, setDue] = useState<{
    reason: ReminderReason;
    forMs: number;
  } | null>(null);

  // New words, or listening starting or resuming, restart the quiet count.
  useEffect(() => {
    lastWordAt.current = Date.now();
  }, [entries, provisional, listening]);

  const check = useCallback(() => {
    const now = Date.now();
    const reason = reminderDue({
      now,
      startedAt,
      listening,
      lastWordAt: lastWordAt.current,
      dismissedAt: dismissedAt.current,
      limits,
    });
    setDue(
      reason && {
        reason,
        forMs: now - (reason === "quiet" ? lastWordAt.current : startedAt),
      },
    );
  }, [startedAt, listening, limits]);

  useEffect(() => {
    const timer = setInterval(check, Math.min(TICK_MS, limits.quietMs / 4));
    return () => clearInterval(timer);
  }, [check, limits.quietMs]);

  const reason = due?.reason ?? null;
  const shown = reason !== null;
  useEffect(() => {
    if (!shown) return;
    playChime();
    const title = document.title;
    document.title = "⚠ Ședința mai rulează";
    return () => {
      document.title = title;
    };
  }, [shown]);

  if (!due) return null;

  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-md border-2 border-amber-500 bg-amber-50 px-4 py-3 text-amber-950 dark:bg-amber-950 dark:text-amber-100"
    >
      <p className="text-lg font-semibold">Ședința mai rulează. O închei?</p>
      <p className="text-sm">
        {reason === "quiet"
          ? `Nu s-a transcris nimic în ultimele ${formatDuration(due.forMs)}.`
          : `Ședința a început acum ${formatDuration(due.forMs)}.`}{" "}
        Dacă ședința s-a terminat, apasă Încheie; altfel, Continuă.
      </p>
      <div className="flex gap-2">
        <button
          className="btn btn-primary"
          onClick={() => {
            dismissedAt.current = Date.now();
            setDue(null);
          }}
        >
          Continuă
        </button>
        <button className="btn btn-danger" onClick={onEnd}>
          Încheie
        </button>
      </div>
    </div>
  );
}

/** Three short beeps, made in the browser (no sound file). */
function playChime() {
  try {
    const ctx = new AudioContext();
    const gain = ctx.createGain();
    gain.gain.value = 0.15;
    gain.connect(ctx.destination);
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      osc.frequency.value = 880;
      osc.connect(gain);
      const at = ctx.currentTime + i * 0.35;
      osc.start(at);
      osc.stop(at + 0.2);
    }
    setTimeout(() => void ctx.close(), 1_500);
  } catch {
    // No sound available; the warning is still on screen.
  }
}
