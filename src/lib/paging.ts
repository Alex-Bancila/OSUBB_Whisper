// Supabase's API returns at most `max_rows` rows per request (1,000 by default),
// silently cutting off the rest. Lists that can grow, such as a long Meeting's
// Transcript, are therefore read page by page. The query must have a stable,
// unique order so pages neither overlap nor skip rows.

export const PAGE_SIZE = 1_000;

/**
 * Reads every row. `fetchPage(from, to)` returns rows `from`..`to` inclusive.
 * It stops at an empty page rather than a short one, so it stays correct even
 * if the server's row cap is lower than `pageSize`.
 */
export async function fetchAllPages<T>(
  fetchPage: (from: number, to: number) => Promise<T[]>,
  pageSize = PAGE_SIZE,
): Promise<T[]> {
  const all: T[] = [];
  for (;;) {
    const page = await fetchPage(all.length, all.length + pageSize - 1);
    if (page.length === 0) return all;
    all.push(...page);
  }
}
