import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabasePublishableKey, supabaseUrl } from "./env";

// The session lives in the browser (no proxy.ts, which is experimental on
// Cloudflare). Server routes receive the access token as a Bearer header.

let client: SupabaseClient | null = null;

export function browserSupabase(): SupabaseClient {
  client ??= createClient(supabaseUrl(), supabasePublishableKey(), {
    auth: {
      flowType: "pkce",
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return client;
}
