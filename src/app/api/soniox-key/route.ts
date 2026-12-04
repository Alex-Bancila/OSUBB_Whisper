import { isAllowed, verifyCaller } from "@/lib/supabase/server";
import { handleSonioxKeyRequest } from "@/server/soniox-key-handler";
import { requestSonioxTemporaryKey } from "@/server/soniox-temporary-key";

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.SONIOX_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "not_configured" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  return handleSonioxKeyRequest(request, {
    verifyCaller,
    isAllowed,
    mintKey: (userId) =>
      requestSonioxTemporaryKey({ apiKey, clientReferenceId: userId }),
  });
}
