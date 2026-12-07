import { describe, expect, it, vi } from "vitest";
import { fetchAllPages } from "./paging";

const rows = Array.from({ length: 2_345 }, (_, i) => i);

/** A server that returns at most `cap` rows per request, like PostgREST's max_rows. */
const server = (cap: number) =>
  vi.fn(async (from: number, to: number) =>
    rows.slice(from, Math.min(to + 1, from + cap)),
  );

describe("fetchAllPages", () => {
  it("reads past the 1,000-row cap", async () => {
    const fetchPage = server(1_000);
    expect(await fetchAllPages(fetchPage)).toEqual(rows);
    expect(fetchPage).toHaveBeenCalledTimes(4);
  });

  it("still reads everything when the server's cap is lower than the page size", async () => {
    expect(await fetchAllPages(server(300))).toEqual(rows);
  });

  it("returns an empty list after one request when there are no rows", async () => {
    const fetchPage = vi.fn(async () => [] as number[]);
    expect(await fetchAllPages(fetchPage)).toEqual([]);
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });
});
