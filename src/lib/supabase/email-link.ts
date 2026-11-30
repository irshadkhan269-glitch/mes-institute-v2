import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";

/**
 * Client used only to SEND email links (sign-up confirmation, password reset).
 *
 * It uses Supabase's implicit flow, so the link carries the session in the URL fragment and works in any
 * browser that opens it. The default PKCE flow ties the link to the exact browser that asked for the email
 * (its code verifier lives in that browser's cookies), which fails whenever someone requests a reset in one
 * browser and opens Gmail in another. The fragment never reaches a server; /auth/confirm reads it in the
 * browser and starts the session there. Nothing is persisted by this client.
 */
export function createEmailLinkClient() {
  return createClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
