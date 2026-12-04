// Soniox ends a stream after 300 minutes of audio (error 413,
// max_duration_reached). The app opens a fresh stream before that, at a pause
// in speech if possible, so no words are cut.

const MIN = 60_000;

/** From here on, switch at the next endpoint. */
export const SOFT_ROTATE_AFTER_MS = 280 * MIN;
/** From here on, switch now, mid-sentence if need be. */
export const HARD_ROTATE_AFTER_MS = 290 * MIN;

export function decideRotation({
  audioElapsedMs,
  atEndpoint,
}: {
  audioElapsedMs: number;
  atEndpoint: boolean;
}): "continue" | "rotate" {
  if (audioElapsedMs >= HARD_ROTATE_AFTER_MS) return "rotate";
  if (audioElapsedMs >= SOFT_ROTATE_AFTER_MS && atEndpoint) return "rotate";
  return "continue";
}
