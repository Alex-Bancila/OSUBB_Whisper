import type { EngineToken } from "@/domain/transcript";

// Messages Soniox sends on a real-time stream, mapped to engine-neutral form.

export type SonioxServerMessage =
  | { kind: "tokens"; tokens: EngineToken[]; finished: boolean }
  | { kind: "error"; code: number; type: string; message: string }
  | { kind: "pong" }
  | { kind: "unknown" };

type RawToken = {
  text?: unknown;
  start_ms?: unknown;
  end_ms?: unknown;
  is_final?: unknown;
  speaker?: unknown;
};

export function parseSonioxMessage(raw: string): SonioxServerMessage {
  let data: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null)
      return { kind: "unknown" };
    data = parsed as Record<string, unknown>;
  } catch {
    return { kind: "unknown" };
  }

  if (data.error_code !== undefined) {
    return {
      kind: "error",
      code: Number(data.error_code),
      type: String(data.error_type ?? ""),
      message: String(data.error_message ?? ""),
    };
  }
  if (data.type === "pong") return { kind: "pong" };
  if (!Array.isArray(data.tokens)) return { kind: "unknown" };

  return {
    kind: "tokens",
    tokens: mapSonioxTokens(data.tokens as RawToken[]),
    finished: data.finished === true,
  };
}

/** Maps Soniox tokens (raw, or as the SDK delivers them) to engine tokens. */
export function mapSonioxTokens(raw: readonly RawToken[]): EngineToken[] {
  const tokens: EngineToken[] = [];
  for (const t of raw) {
    const text = String(t.text ?? "");
    if (text === "<end>") {
      tokens.push({ kind: "endpoint" });
      continue;
    }
    if (text === "<fin>") continue;
    const speaker =
      t.speaker === undefined || t.speaker === null ? null : Number(t.speaker);
    tokens.push({
      kind: "word",
      text,
      startMs: Number(t.start_ms ?? 0),
      endMs: Number(t.end_ms ?? 0),
      isFinal: t.is_final === true,
      speaker: speaker === null || Number.isNaN(speaker) ? null : speaker,
    });
  }
  return tokens;
}
