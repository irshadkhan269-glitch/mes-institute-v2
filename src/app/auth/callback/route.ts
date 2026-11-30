import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/utils";

/**
 * Handles PKCE / token-hash redirects from Supabase Auth (older emails and magic links). New sign-up and reset
 * emails use /auth/confirm, which works in any browser. A PKCE link only works in the browser that requested it.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNext(url.searchParams.get("next"), "/academy");
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const supabase = await createClient();

  let ok = false;
  let reason = "link_invalid";
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
    if (error && /verifier|flow.?state/i.test(`${error.message} ${error.code ?? ""}`)) reason = "link_other_browser";
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    ok = !error;
  }

  const target = new URL(ok ? (type === "recovery" ? "/reset-password" : next) : `/login?error=${reason}`, url.origin);
  return NextResponse.redirect(target);
}
