// Keeps the Supabase Free project from being paused between Meetings
// (decision 24): a scheduled Worker run calls public.keep_alive() a few times a day.

type Input = {
  supabaseUrl: string;
  publishableKey: string;
  fetchFn?: typeof fetch;
};

/** Returns whether Supabase answered; never throws. */
export async function pingSupabase({ supabaseUrl, publishableKey, fetchFn = fetch }: Input): Promise<boolean> {
  const url = `${supabaseUrl.replace(/\/+$/, "")}/rest/v1/rpc/keep_alive`;
  try {
    const response = await fetchFn(url, {
      method: "POST",
      headers: { apikey: publishableKey, "Content-Type": "application/json" },
      body: "{}",
    });
    return response.ok;
  } catch {
    return false;
  }
}
