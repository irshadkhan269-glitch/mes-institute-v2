"use server";

import { headers } from "next/headers";
import { createEmailLinkClient } from "@/lib/supabase/email-link";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { safeNext } from "@/lib/utils";
import { getFeatureFlags } from "@/lib/data/catalogue";
import {
  emailOtpRequestSchema,
  emailOtpVerifySchema,
  forgotSchema,
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
  registerSchema,
  resetSchema,
} from "@/components/auth/schemas";

export type ActionResult =
  | { ok: true; redirectTo?: string; message?: string; state?: "confirm_email" | "otp_sent" }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

async function limited(action: string, limit: number, windowMs: number) {
  const ip = clientIp(await headers());
  return rateLimit(`${action}:${ip}`, limit, windowMs);
}

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}

/** Maps Supabase Auth errors to safe, helpful copy. */
function authMessage(err: { message?: string; code?: string; status?: number } | null, fallback: string) {
  if (!err) return fallback;
  const code = err.code ?? "";
  const msg = (err.message ?? "").toLowerCase();
  if (code === "invalid_credentials" || msg.includes("invalid login credentials")) return "That email and password don't match. Please try again.";
  if (code === "email_not_confirmed" || msg.includes("email not confirmed")) return "Please confirm your email first — check your inbox for the link we sent.";
  if (code === "user_already_exists" || msg.includes("already registered")) return "An account with this email already exists. Try signing in instead.";
  if (code.includes("rate_limit") || err.status === 429) return "Too many attempts. Please wait a minute and try again.";
  if (code === "weak_password") return err.message ?? "Please choose a stronger password.";
  if (code === "otp_expired" || msg.includes("expired")) return "That code has expired. Request a new one.";
  if (code === "phone_provider_disabled" || msg.includes("phone") && msg.includes("disabled")) return "Mobile OTP sign-in isn't available yet. Please use email.";
  // Supabase's built-in email service only delivers to the project's team until custom SMTP is configured.
  if (msg.includes("sending") && msg.includes("email") || msg.includes("not authorized") || code === "email_address_not_authorized")
    return "We couldn't send a confirmation email to that address right now. Please try again later or contact admissions.";
  if (err.status && err.status >= 400 && err.status < 500 && err.message && err.message.length < 160) return err.message;
  return fallback;
}

async function destinationFor(supabase: Awaited<ReturnType<typeof createClient>>, next?: string) {
  if (next && safeNext(next, "") !== "") return safeNext(next);
  const { data } = await supabase.rpc("my_access");
  const access = (data ?? {}) as { is_staff?: boolean };
  return access.is_staff ? "/admin" : "/academy";
}

export async function loginAction(input: unknown): Promise<ActionResult> {
  const rl = await limited("login", 8, 60_000);
  if (!rl.ok) return { ok: false, error: `Too many attempts. Try again in ${rl.retryAfter}s.` };
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error.issues) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error) return { ok: false, error: authMessage(error, "We couldn't sign you in. Please try again.") };
  return { ok: true, redirectTo: await destinationFor(supabase, parsed.data.next) };
}

export async function registerAction(input: unknown): Promise<ActionResult> {
  const rl = await limited("register", 5, 10 * 60_000);
  if (!rl.ok) return { ok: false, error: `Too many sign-ups from this network. Try again in ${Math.ceil(rl.retryAfter / 60)} min.` };
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error.issues) };

  const { fullName, email, mobile, password, next } = parsed.data;
  const normalisedMobile = mobile ? "+91" + mobile.replace(/[\s-]/g, "").slice(-10) : "";
  const nextPath = safeNext(next, "/academy");
  // Confirmation link works in whichever browser opens it (see email-link.ts).
  const { data, error } = await createEmailLinkClient().auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, mobile: normalisedMobile },
      emailRedirectTo: `${publicEnv.NEXT_PUBLIC_SITE_URL}/auth/confirm?next=${encodeURIComponent(nextPath)}`,
    },
  });
  if (error) {
    // No personal data in the log — just what failed.
    console.error("[auth] sign-up failed", { status: error.status, code: error.code, message: error.message });
    return { ok: false, error: authMessage(error, "We couldn't create your account right now. Please try again.") };
  }
  // Supabase returns a user with no identities when the email is already registered (anti-enumeration).
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    // Supabase sends nothing for an address that already has a confirmed account. Email a sign-in code instead,
    // so the code box on the next screen works and the owner of the address gets into their existing account.
    const { error: codeError } = await (await createClient()).auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (codeError) console.error("[auth] code for an existing account not sent", { status: codeError.status, code: codeError.code, message: codeError.message });
    return { ok: true, state: "confirm_email", message: email };
  }
  if (!data.session) return { ok: true, state: "confirm_email", message: email };
  // Email confirmation switched off in Supabase: start the session in this browser's cookies.
  const supabase = await createClient();
  const { error: sessionError } = await supabase.auth.setSession({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
  if (sessionError) return { ok: true, redirectTo: `/login?next=${encodeURIComponent(nextPath)}` };
  return { ok: true, redirectTo: nextPath };
}

async function otpEnabled() {
  const flags = await getFeatureFlags();
  return Boolean(flags["auth.mobile_otp"]);
}

export async function requestOtpAction(input: unknown): Promise<ActionResult> {
  if (!(await otpEnabled())) return { ok: false, error: "Mobile OTP sign-in is coming soon. Please use email for now." };
  const rl = await limited("otp", 4, 10 * 60_000);
  if (!rl.ok) return { ok: false, error: `Too many code requests. Try again in ${Math.ceil(rl.retryAfter / 60)} min.` };
  const parsed = otpRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check your number.", fieldErrors: fieldErrors(parsed.error.issues) };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ phone: parsed.data.mobile });
  if (error) return { ok: false, error: authMessage(error, "We couldn't send a code right now. Please use email sign-in.") };
  return { ok: true, state: "otp_sent", message: parsed.data.mobile };
}

export async function verifyOtpAction(input: unknown): Promise<ActionResult> {
  if (!(await otpEnabled())) return { ok: false, error: "Mobile OTP sign-in is coming soon." };
  const rl = await limited("otp-verify", 8, 10 * 60_000);
  if (!rl.ok) return { ok: false, error: `Too many attempts. Try again in ${Math.ceil(rl.retryAfter / 60)} min.` };
  const parsed = otpVerifySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check the code.", fieldErrors: fieldErrors(parsed.error.issues) };
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ phone: parsed.data.mobile, token: parsed.data.token, type: "sms" });
  if (error) return { ok: false, error: authMessage(error, "That code didn't work. Please try again.") };
  return { ok: true, redirectTo: await destinationFor(supabase, parsed.data.next) };
}

// ─── Google sign-in ───

/**
 * Starts "Continue with Google". Returns Google's address for the browser to open; Google sends the visitor back
 * to /auth/callback on the same site they started from (live site or a preview), which signs them in.
 * A first-time Google visitor gets an MES student account automatically, with the name from their Google account.
 */
export async function googleSignInAction(input: { next?: string }): Promise<ActionResult> {
  const rl = await limited("google", 10, 60_000);
  if (!rl.ok) return { ok: false, error: `Too many attempts. Try again in ${rl.retryAfter}s.` };
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const origin = host ? `${h.get("x-forwarded-proto") ?? "https"}://${host}` : publicEnv.NEXT_PUBLIC_SITE_URL;
  const next = safeNext(typeof input?.next === "string" ? input.next : undefined, "/academy");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data?.url) {
    console.error("[auth] Google sign-in not started", { status: error?.status, code: error?.code, message: error?.message });
    return { ok: false, error: "Google sign-in isn't available right now. Please use email." };
  }
  return { ok: true, redirectTo: data.url };
}

// ─── Email OTP: a one-time code sent to the email address ───

/** Sign-in: emails a code to an existing account. Same reply whether or not the account exists. */
export async function requestEmailOtpAction(input: unknown): Promise<ActionResult> {
  const rl = await limited("email-otp", 4, 10 * 60_000);
  if (!rl.ok) return { ok: false, error: `Too many code requests. Try again in ${Math.ceil(rl.retryAfter / 60)} min.` };
  const parsed = emailOtpRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter a valid email address.", fieldErrors: fieldErrors(parsed.error.issues) };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email: parsed.data.email, options: { shouldCreateUser: false } });
  if (error) {
    console.error("[auth] email code not sent", { status: error.status, code: error.code, message: error.message });
    if (error.status === 429 || (error.code ?? "").includes("rate_limit")) return { ok: false, error: "Please wait a minute before asking for another code." };
  }
  return { ok: true, state: "otp_sent", message: parsed.data.email };
}

/** Checks the emailed code. Used for sign-in and for confirming a new account. */
export async function verifyEmailOtpAction(input: unknown): Promise<ActionResult> {
  const rl = await limited("email-otp-verify", 8, 10 * 60_000);
  if (!rl.ok) return { ok: false, error: `Too many attempts. Try again in ${Math.ceil(rl.retryAfter / 60)} min.` };
  const parsed = emailOtpVerifySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check the code.", fieldErrors: fieldErrors(parsed.error.issues) };
  const { email, token, next } = parsed.data;
  const supabase = await createClient();
  let { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  // A brand-new account's code is a sign-up confirmation on some Supabase versions.
  if (error) ({ error } = await supabase.auth.verifyOtp({ email, token, type: "signup" }));
  if (error) return { ok: false, error: authMessage(error, "That code didn't work. Check it and try again, or request a new one.") };
  return { ok: true, redirectTo: await destinationFor(supabase, next) };
}

/** Sends the sign-up confirmation email (with its code) again. */
export async function resendSignupCodeAction(input: unknown): Promise<ActionResult> {
  const rl = await limited("signup-resend", 3, 10 * 60_000);
  if (!rl.ok) return { ok: false, error: `Too many requests. Try again in ${Math.ceil(rl.retryAfter / 60)} min.` };
  const parsed = emailOtpRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter a valid email address." };
  // One call covers both cases: an unconfirmed address gets the sign-up confirmation email again, and an
  // address that already has an account gets a sign-in code. No new account is created here.
  const { error } = await (await createClient()).auth.signInWithOtp({ email: parsed.data.email, options: { shouldCreateUser: false } });
  if (error) {
    console.error("[auth] sign-up code not resent", { status: error.status, code: error.code, message: error.message });
    if (error.status === 429 || (error.code ?? "").includes("rate_limit")) return { ok: false, error: "Please wait a minute before asking for another code." };
  }
  return { ok: true, state: "otp_sent", message: parsed.data.email };
}

export async function forgotPasswordAction(input: unknown): Promise<ActionResult> {
  const rl = await limited("forgot", 4, 10 * 60_000);
  if (!rl.ok) return { ok: false, error: `Too many requests. Try again in ${Math.ceil(rl.retryAfter / 60)} min.` };
  const parsed = forgotSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter a valid email address.", fieldErrors: fieldErrors(parsed.error.issues) };
  // Reset link works in whichever browser opens it (see email-link.ts).
  const { error } = await createEmailLinkClient().auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${publicEnv.NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/reset-password`,
  });
  if (error) console.error("[auth] reset email failed", { status: error.status, code: error.code, message: error.message });
  // Same response whether or not the account exists (no account enumeration), except for rate limits.
  if (error && (error.status === 429 || (error.code ?? "").includes("rate_limit"))) {
    return { ok: false, error: "Too many requests. Please wait a minute and try again." };
  }
  return { ok: true, message: "If an account exists for that email, a reset link is on its way." };
}

export async function resetPasswordAction(input: unknown): Promise<ActionResult> {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error.issues) };
  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return { ok: false, error: "Your reset link has expired. Request a new one." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, error: authMessage(error, "We couldn't update your password. Please try again.") };
  return { ok: true, redirectTo: await destinationFor(supabase) };
}
