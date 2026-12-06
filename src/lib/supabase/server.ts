import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Caller } from "@/server/soniox-key-handler";
import { supabasePublishableKey, supabaseUrl } from "./env";

/** A client that acts as the caller, so Row Level Security applies to every query. */
export function supabaseAsCaller(accessToken: string): SupabaseClient {
  return createClient(supabaseUrl(), supabasePublishableKey(), {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/** Verifies the access token; with asymmetric signing keys this needs no call to Supabase. */
export async function verifyCaller(
  accessToken: string,
): Promise<Caller | null> {
  const { data, error } =
    await supabaseAsCaller(accessToken).auth.getClaims(accessToken);
  if (error || !data) return null;
  const { sub, email } = data.claims;
  if (typeof sub !== "string" || typeof email !== "string" || email === "")
    return null;
  return { userId: sub, email };
}

/**
 * The allow-list row for the caller's own email is the only one Row Level
 * Security lets a non-Admin read, so finding it means the caller is allowed.
 */
export async function isAllowed(
  accessToken: string,
  email: string,
): Promise<boolean> {
  const { data, error } = await supabaseAsCaller(accessToken)
    .from("allowed_users")
    .select("email")
    .eq("email", email.toLowerCase())
    .maybeSingle();
  return !error && data !== null;
}
