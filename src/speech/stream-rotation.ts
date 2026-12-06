// Soniox ends a stream after 300 minutes of audio (error 413,
// max_duration_reached). The app opens a fresh stream before that, at a pause
// in speech if possible, so no words are cut.

const MIN = 60_000;

/** From here on, switch at the next endpoint. */
export const SOFT_ROTATE_AFTER_MS = 280 * MIN;
/** From here on, switch now, mid-sentence if need be. */
export const HARD_ROTATE_AFTER_MS = 290 * MIN;

export type RotationInput = { audioElapsedMs: number; atEndpoint: boolean };

/** Rotation with other thresholds; the test mode uses minutes instead of hours to rehearse a switch. */
export function rotationAfter(softMs: number, hardMs: number) {
  return ({
    audioElapsedMs,
    atEndpoint,
  }: RotationInput): "continue" | "rotate" => {
    if (audioElapsedMs >= hardMs) return "rotate";
    if (audioElapsedMs >= softMs && atEndpoint) return "rotate";
    return "continue";
  };
}

export const decideRotation = rotationAfter(
  SOFT_ROTATE_AFTER_MS,
  HARD_ROTATE_AFTER_MS,
);
