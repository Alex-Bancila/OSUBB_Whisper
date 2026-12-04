/** Meetings happen in Romania; all clock times in the Transcript use this zone. */
export const MEETING_TIME_ZONE = "Europe/Bucharest";

const clockFormats = new Map<string, Intl.DateTimeFormat>();
const dateFormats = new Map<string, Intl.DateTimeFormat>();

/** "14:32" */
export function formatClock(at: number, timeZone = MEETING_TIME_ZONE): string {
  let f = clockFormats.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("ro-RO", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    clockFormats.set(timeZone, f);
  }
  return f.format(at);
}

/** "4 decembrie 2026" */
export function formatDate(at: number, timeZone = MEETING_TIME_ZONE): string {
  let f = dateFormats.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("ro-RO", { timeZone, day: "numeric", month: "long", year: "numeric" });
    dateFormats.set(timeZone, f);
  }
  return f.format(at);
}

/** "sub 1 min", "45 min", "1 h 05 min" */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.max(0, Math.round(ms / 60_000));
  if (totalMinutes === 0) return "sub 1 min";
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = String(totalMinutes % 60).padStart(2, "0");
  return `${hours} h ${minutes} min`;
}
