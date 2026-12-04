// Mints a short-lived Soniox key so the browser can stream audio straight to
// Soniox (ADR 0001) without ever seeing the long-lived key.

export const SONIOX_TEMPORARY_KEY_URL = "https://api.soniox.com/v1/auth/temporary-api-key";

/** Long enough to open a stream; an open stream outlives its key. */
export const DEFAULT_TEMPORARY_KEY_SECONDS = 300;

type Input = {
  apiKey: string;
  expiresInSeconds?: number;
  clientReferenceId?: string;
  fetchFn?: typeof fetch;
};

export async function requestSonioxTemporaryKey({
  apiKey,
  expiresInSeconds = DEFAULT_TEMPORARY_KEY_SECONDS,
  clientReferenceId,
  fetchFn = fetch,
}: Input): Promise<{ apiKey: string; expiresAt: string }> {
  if (!Number.isInteger(expiresInSeconds) || expiresInSeconds < 1 || expiresInSeconds > 3600) {
    throw new Error("expiresInSeconds must be a whole number from 1 to 3600.");
  }

  const body: Record<string, unknown> = {
    usage_type: "transcribe_websocket",
    expires_in_seconds: expiresInSeconds,
  };
  if (clientReferenceId) body.client_reference_id = clientReferenceId;

  const response = await fetchFn(SONIOX_TEMPORARY_KEY_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`Soniox refused the temporary key request (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as { api_key?: unknown; expires_at?: unknown };
  if (typeof data.api_key !== "string") throw new Error("Soniox returned no temporary key.");
  return { apiKey: data.api_key, expiresAt: String(data.expires_at ?? "") };
}
