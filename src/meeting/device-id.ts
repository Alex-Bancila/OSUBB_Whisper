// Identifies this browser on this laptop, so a Meeting runs on one laptop at a
// time and another laptop has to take it over explicitly.

const KEY = "transcriere:dispozitiv";

export function deviceId(): string {
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}
