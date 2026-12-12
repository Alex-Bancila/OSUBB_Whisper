import { describe, expect, it, vi } from "vitest";
import {
  createGoogleDoc,
  exportAsGoogleDocs,
  GoogleExportError,
  multipartBody,
  partName,
  splitIntoParts,
} from "./google-doc";

describe("splitIntoParts", () => {
  it("keeps short text whole", () => {
    expect(splitIntoParts("abc\n\ndef", 100)).toEqual(["abc\n\ndef"]);
  });

  it("breaks at blank lines and never exceeds the limit", () => {
    const blocks = Array.from(
      { length: 50 },
      (_, i) => `[10:${i}] Vorbitor 1: ${"x".repeat(i)}`,
    );
    const text = blocks.join("\n\n");
    const parts = splitIntoParts(text, 200);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(200);
    // Nothing lost: the blank lines removed at each break account for the rest.
    expect(parts.join("\n\n")).toBe(text);
    // Each part starts at the beginning of a block.
    for (const p of parts) expect(p.startsWith("[10:")).toBe(true);
  });

  it("falls back to a space, then to a hard cut", () => {
    expect(splitIntoParts("unu doi trei", 7)).toEqual(["unu doi", "trei"]);
    expect(splitIntoParts("abcdefghij", 4)).toEqual(["abcd", "efgh", "ij"]);
  });
});

describe("partName", () => {
  it("adds the part number only when there are several", () => {
    expect(partName("Ședința CD", 0, 1)).toBe("Ședința CD");
    expect(partName("Ședința CD", 1, 3)).toBe("Ședința CD (partea 2 din 3)");
  });
});

describe("multipartBody", () => {
  it("puts the metadata first and asks Drive to convert to a Google Doc", () => {
    const body = multipartBody({
      name: "Ședința",
      folderId: "f1",
      text: "Bună ziua",
      boundary: "B",
    });
    const [, meta, media] = body.split("--B");
    expect(meta).toContain("application/json");
    expect(JSON.parse(meta.split("\r\n\r\n")[1])).toEqual({
      name: "Ședința",
      mimeType: "application/vnd.google-apps.document",
      parents: ["f1"],
    });
    expect(media).toContain("text/plain; charset=UTF-8\r\n\r\nBună ziua");
    expect(body.endsWith("--B--\r\n")).toBe(true);
  });

  it("leaves out parents for My Drive", () => {
    const body = multipartBody({
      name: "x",
      folderId: null,
      text: "",
      boundary: "B",
    });
    expect(body).not.toContain("parents");
  });
});

const ok = (body: object) =>
  new Response(JSON.stringify(body), { status: 200 });
const fail = (status: number, message: string) =>
  new Response(JSON.stringify({ error: { message } }), { status });

describe("createGoogleDoc", () => {
  it("uploads to shared drives too and returns the Doc's link", async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValue(ok({ id: "d1", name: "S", webViewLink: "https://l" }));
    const doc = await createGoogleDoc({
      accessToken: "t",
      name: "S",
      folderId: "f",
      text: "a",
      fetchFn,
      boundary: "B",
    });
    expect(doc).toEqual({ id: "d1", name: "S", webViewLink: "https://l" });
    const [url, init] = fetchFn.mock.calls[0];
    expect(String(url)).toContain("uploadType=multipart");
    expect(String(url)).toContain("supportsAllDrives=true");
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      "Bearer t",
    );
  });

  it("classifies errors", async () => {
    const run = (status: number, folderId: string | null) =>
      createGoogleDoc({
        accessToken: "t",
        name: "S",
        folderId,
        text: "a",
        fetchFn: vi.fn<typeof fetch>().mockResolvedValue(fail(status, "nope")),
      }).catch((e: GoogleExportError) => [e.kind, e.message]);
    expect(await run(401, "f")).toEqual(["auth", "nope"]);
    expect(await run(404, "f")).toEqual(["folder", "nope"]);
    expect(await run(403, "f")).toEqual(["folder", "nope"]);
    expect(await run(403, null)).toEqual(["other", "nope"]);
    expect(await run(500, "f")).toEqual(["other", "nope"]);
  });
});

describe("exportAsGoogleDocs", () => {
  it("creates one Doc per part, in order, with numbered names", async () => {
    const names: string[] = [];
    const fetchFn = vi.fn<typeof fetch>(async (_url, init) => {
      const meta = JSON.parse(
        String(init?.body).split("\r\n\r\n")[1].split("\r\n")[0],
      ) as { name: string };
      names.push(meta.name);
      return ok({
        id: `d${names.length}`,
        name: meta.name,
        webViewLink: `https://l/${names.length}`,
      });
    });
    const created: string[] = [];
    const docs = await exportAsGoogleDocs({
      accessToken: "t",
      title: "CD",
      folderId: "f",
      text: "aaaa\n\nbbbb\n\ncccc",
      maxChars: 5,
      fetchFn,
      onCreated: (d) => created.push(d.id),
    });
    expect(names).toEqual([
      "CD (partea 1 din 3)",
      "CD (partea 2 din 3)",
      "CD (partea 3 din 3)",
    ]);
    expect(docs.map((d) => d.id)).toEqual(["d1", "d2", "d3"]);
    expect(created).toEqual(["d1", "d2", "d3"]);
  });
});
