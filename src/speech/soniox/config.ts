// The first (configuration) message of a Soniox real-time stream.
// Field names follow docs.soniox.com, read on 2026-12-04.

export type SonioxContext = {
  general?: { key: string; value: string }[];
  text?: string;
  terms?: string[];
};

export type SonioxStartMessage = {
  model: string;
  audio_format: "pcm_s16le";
  sample_rate: number;
  num_channels: number;
  language_hints: string[];
  enable_speaker_diarization: boolean;
  enable_endpoint_detection: boolean;
  enable_reconnect: boolean;
  context?: SonioxContext;
  client_reference_id?: string;
};

export const SONIOX_MODEL = "stt-rt-v6";
export const SAMPLE_RATE = 16_000;

/**
 * Soniox limits context to 8,000 tokens, which it equates to about 10,000
 * characters. Romanian diacritics may cost more tokens than English, so the
 * whole serialized context is kept under this many characters.
 */
export const CONTEXT_CHAR_BUDGET = 8_000;

const GENERAL_CONTEXT: SonioxContext["general"] = [
  {
    key: "domain",
    value: "Ședință de consiliu a unei organizații studențești",
  },
  { key: "organization", value: "OSUBB" },
  { key: "languages", value: "română, cu termeni în engleză" },
];

type Input = {
  /** Glossary terms in priority order: when the budget runs out, the last ones are left out. */
  glossary: readonly string[];
  clientReferenceId?: string;
};

export function buildSonioxStartMessage({
  glossary,
  clientReferenceId,
}: Input): {
  message: SonioxStartMessage;
  omittedTerms: string[];
} {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const raw of glossary) {
    const term = raw.trim();
    const key = term.toLocaleLowerCase("ro-RO");
    if (term === "" || seen.has(key)) continue;
    seen.add(key);
    unique.push(term);
  }

  const context: SonioxContext = { general: GENERAL_CONTEXT, terms: [] };
  let size = JSON.stringify(context).length;
  let kept = 0;
  for (const term of unique) {
    // Each further term adds its JSON string plus a separating comma.
    const added = JSON.stringify(term).length + (kept === 0 ? 0 : 1);
    if (size + added > CONTEXT_CHAR_BUDGET) break;
    size += added;
    kept++;
  }
  context.terms = unique.slice(0, kept);

  const message: SonioxStartMessage = {
    model: SONIOX_MODEL,
    audio_format: "pcm_s16le",
    sample_rate: SAMPLE_RATE,
    num_channels: 1,
    // Not strict: Soniox advises against strict hints for mixed-language speech.
    language_hints: ["ro", "en"],
    enable_speaker_diarization: true,
    enable_endpoint_detection: true,
    enable_reconnect: true,
    context,
  };
  if (clientReferenceId) message.client_reference_id = clientReferenceId;

  return { message, omittedTerms: unique.slice(kept) };
}
