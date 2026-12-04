// POST /api/soniox-key: a signed-in person on the allow-list gets a short-lived
// Soniox key for opening one stream. Dependencies are injected so the rules
// can be tested without Supabase or Soniox.

export type Caller = { userId: string; email: string };

export type SonioxKeyDeps = {
  /** Verifies the Supabase access token; null if it is invalid or expired. */
  verifyCaller: (accessToken: string) => Promise<Caller | null>;
  /** Whether the caller's email is on the allow-list. */
  isAllowed: (accessToken: string, email: string) => Promise<boolean>;
  mintKey: (userId: string) => Promise<{ apiKey: string; expiresAt: string }>;
};

function json(status: number, body: unknown): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function handleSonioxKeyRequest(request: Request, deps: SonioxKeyDeps): Promise<Response> {
  const header = request.headers.get("Authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/.exec(header);
  if (!match) return json(401, { error: "not_signed_in" });
  const token = match[1];

  const caller = await deps.verifyCaller(token);
  if (!caller) return json(401, { error: "not_signed_in" });
  if (!(await deps.isAllowed(token, caller.email))) return json(403, { error: "not_allowed" });

  try {
    return json(200, await deps.mintKey(caller.userId));
  } catch {
    return json(502, { error: "speech_engine_unavailable" });
  }
}
