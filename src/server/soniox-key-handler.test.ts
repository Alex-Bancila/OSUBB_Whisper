import { describe, expect, it, vi } from "vitest";
import { handleSonioxKeyRequest, type SonioxKeyDeps } from "./soniox-key-handler";

function request(authorization?: string) {
  return new Request("https://app.test/api/soniox-key", {
    method: "POST",
    headers: authorization ? { Authorization: authorization } : {},
  });
}

function deps(overrides: Partial<SonioxKeyDeps> = {}): SonioxKeyDeps {
  return {
    verifyCaller: vi.fn(async () => ({ userId: "user-1", email: "ana@example.org" })),
    isAllowed: vi.fn(async () => true),
    mintKey: vi.fn(async () => ({ apiKey: "snx_temp_1", expiresAt: "2026-12-04T13:00:00Z" })),
    ...overrides,
  };
}

describe("handleSonioxKeyRequest", () => {
  it("gives an allowed, signed-in caller a short-lived key that is never cached", async () => {
    const d = deps();
    const response = await handleSonioxKeyRequest(request("Bearer token-1"), d);

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ apiKey: "snx_temp_1", expiresAt: "2026-12-04T13:00:00Z" });
    expect(d.verifyCaller).toHaveBeenCalledWith("token-1");
    expect(d.isAllowed).toHaveBeenCalledWith("token-1", "ana@example.org");
    expect(d.mintKey).toHaveBeenCalledWith("user-1");
  });

  it("refuses a request without a bearer token", async () => {
    const d = deps();
    expect((await handleSonioxKeyRequest(request(), d)).status).toBe(401);
    expect((await handleSonioxKeyRequest(request("Basic abc"), d)).status).toBe(401);
    expect(d.verifyCaller).not.toHaveBeenCalled();
  });

  it("refuses a token that does not verify", async () => {
    const d = deps({ verifyCaller: vi.fn(async () => null) });
    expect((await handleSonioxKeyRequest(request("Bearer bad"), d)).status).toBe(401);
    expect(d.mintKey).not.toHaveBeenCalled();
  });

  it("refuses a signed-in caller who is not on the allow-list", async () => {
    const d = deps({ isAllowed: vi.fn(async () => false) });
    expect((await handleSonioxKeyRequest(request("Bearer token-1"), d)).status).toBe(403);
    expect(d.mintKey).not.toHaveBeenCalled();
  });

  it("reports a failure at Soniox as a bad gateway without details", async () => {
    const d = deps({ mintKey: vi.fn(async () => Promise.reject(new Error("HTTP 401"))) });
    const response = await handleSonioxKeyRequest(request("Bearer token-1"), d);

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "speech_engine_unavailable" });
  });
});
