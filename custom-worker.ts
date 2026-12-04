// The Worker entry point. The OpenNext adapter generates a Worker with only a
// fetch handler; this file adds the scheduled run that keeps Supabase awake.
// See https://opennext.js.org/cloudflare/howtos/custom-worker
//
// It is bundled by Wrangler, not Next.js, and is excluded from tsconfig because
// `.open-next/worker.js` only exists after `opennextjs-cloudflare build`.

import { default as handler } from "./.open-next/worker.js";
import { pingSupabase } from "./src/server/keep-alive";

type Env = {
  NEXT_PUBLIC_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
};

type Context = { waitUntil(promise: Promise<unknown>): void };

const worker = {
  fetch: handler.fetch,

  async scheduled(_controller: unknown, env: Env, ctx: Context) {
    const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!supabaseUrl || !publishableKey) {
      console.error("keep-alive: Supabase settings are missing on the Worker.");
      return;
    }
    ctx.waitUntil(
      pingSupabase({ supabaseUrl, publishableKey }).then((ok) => {
        if (!ok) console.error("keep-alive: Supabase did not answer.");
      }),
    );
  },
};

export default worker;
