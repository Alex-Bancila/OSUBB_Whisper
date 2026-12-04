import { describe, expect, it, vi } from "vitest";
import { requestSonioxTemporaryKey, SONIOX_TEMPORARY_KEY_URL } from "./soniox-temporary-key";

describe("requestSonioxTemporaryKey", () => {
  it("asks Soniox for a short-lived streaming key with the long-lived key", async () => {
    const fetchFn = vi.fn(async () =>
      Response.json({ api_key: "snx_temp_abc", expires_at: "2026-12-04T13:00:00Z" }),
    );

    const result = await requestSonioxTemporaryKey({
      apiKey: "long-lived",
      expiresInSeconds: 300,
      clientReferenceId: "user-1",
      fetchFn,
    });

    expect(result).toEqual({ apiKey: "snx_temp_abc", expiresAt: "2026-12-04T13:00:00Z" });
    expect(fetchFn).toHaveBeenCalledWith(SONIOX_TEMPORARY_KEY_URL, {
      method: "POST",
      headers: { Authorization: "Bearer long-lived", "Content-Type": "application/json" },
      body: JSON.stringify({
        usage_type: "transcribe_websocket",
        expires_in_seconds: 300,
        client_reference_id: "user-1",
      }),
    });
  });

  it("fails without revealing the long-lived key when Soniox refuses", async () => {
    const fetchFn = vi.fn(async () => new Response("nope", { status: 401 }));

    const attempt = requestSonioxTemporaryKey({ apiKey: "long-lived-secret", fetchFn });
    await expect(attempt).rejects.toThrow("Soniox refused the temporary key request (HTTP 401)");
    await expect(attempt).rejects.not.toThrow(/long-lived-secret/);
  });

  it("rejects lifetimes Soniox does not accept", async () => {
    const fetchFn = vi.fn();
    await expect(requestSonioxTemporaryKey({ apiKey: "k", expiresInSeconds: 0, fetchFn })).rejects.toThrow();
    await expect(requestSonioxTemporaryKey({ apiKey: "k", expiresInSeconds: 3601, fetchFn })).rejects.toThrow();
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
