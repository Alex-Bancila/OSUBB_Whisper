import { describe, expect, it, vi } from "vitest";
import { pingSupabase } from "./keep-alive";

describe("pingSupabase", () => {
  it("calls the keep_alive function through the Data API with the publishable key", async () => {
    const fetchFn = vi.fn(async () => Response.json(true));

    await expect(
      pingSupabase({ supabaseUrl: "https://abc.supabase.co/", publishableKey: "sb_publishable_x", fetchFn }),
    ).resolves.toBe(true);

    expect(fetchFn).toHaveBeenCalledWith("https://abc.supabase.co/rest/v1/rpc/keep_alive", {
      method: "POST",
      headers: {
        apikey: "sb_publishable_x",
        "Content-Type": "application/json",
      },
      body: "{}",
    });
  });

  it("reports failure instead of throwing, so a scheduled run never crashes", async () => {
    const failing = vi.fn(async () => new Response("paused", { status: 503 }));
    await expect(pingSupabase({ supabaseUrl: "https://abc.supabase.co", publishableKey: "k", fetchFn: failing })).resolves.toBe(false);

    const offline = vi.fn(async () => Promise.reject(new Error("offline")));
    await expect(pingSupabase({ supabaseUrl: "https://abc.supabase.co", publishableKey: "k", fetchFn: offline })).resolves.toBe(false);
  });
});
