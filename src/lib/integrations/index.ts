import "server-only";
import { serverEnv } from "@/lib/env.server";
import * as razorpay from "./payments/razorpay";
import * as bunny from "./video/bunny";
import * as crm from "./crm/webhook";
import * as resend from "./email/resend";
import * as msg91 from "./sms/msg91";
import { externalProvider } from "./market-data";
import * as upstoxIpo from "./ipo/upstox";
import { isGaConfigured, isMetaPixelConfigured } from "./analytics";
import { narrationCoverage, narrationVoices } from "@/content/pattern-narration";
import { isSharedRateLimit } from "@/lib/rate-limit";

export type IntegrationStatus = { key: string; label: string; configured: boolean; requiredEnv: string[]; note?: string };

/** Summary for the admin Settings page. Shows configuration presence only — never secret values. */
export function integrationStatus(): IntegrationStatus[] {
  const voice = narrationCoverage();
  const voices = narrationVoices();
  const hinglish = narrationCoverage("hinglish");
  const hinglishVoices = narrationVoices("hinglish");
  return [
    {
      key: "payments",
      label: "Payment gateway (Razorpay)",
      configured: razorpay.isConfigured(),
      requiredEnv: ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "SUPABASE_SERVICE_ROLE_KEY"],
      note: razorpay.isConfigured() ? (razorpay.isTestMode() ? "Test mode" : "Live mode") : undefined,
    },
    { key: "payments_webhook", label: "Payment webhooks", configured: razorpay.isWebhookConfigured(), requiredEnv: ["RAZORPAY_WEBHOOK_SECRET", "SUPABASE_SERVICE_ROLE_KEY"] },
    {
      key: "rate_limit",
      label: "Shared rate limiting (Postgres)",
      configured: isSharedRateLimit(),
      requiredEnv: ["SUPABASE_SERVICE_ROLE_KEY"],
      note: isSharedRateLimit() ? "Limits hold across all server instances" : "Per-instance memory fallback until the service-role key is set",
    },
    { key: "auth_email", label: "Email sign-in (Supabase Auth)", configured: true, requiredEnv: [], note: "Configure custom SMTP in Supabase for production email delivery" },
    { key: "auth_otp", label: "Mobile OTP sign-in", configured: false, requiredEnv: [], note: "Enable an SMS provider under Supabase Auth → Phone, then turn on the auth.mobile_otp flag" },
    { key: "video", label: "Secure video hosting (Bunny Stream)", configured: bunny.isConfigured(), requiredEnv: ["BUNNY_STREAM_LIBRARY_ID", "BUNNY_STREAM_TOKEN_KEY"] },
    { key: "live", label: "Live classroom provider", configured: Boolean(serverEnv.LIVE_CLASS_PROVIDER), requiredEnv: ["LIVE_CLASS_PROVIDER"], note: "Join links are added per session" },
    { key: "crm", label: "External CRM forwarding", configured: crm.isConfigured(), requiredEnv: ["CRM_WEBHOOK_URL"], note: "Enquiries are always stored in the built-in CRM" },
    { key: "ga", label: "Google Analytics", configured: isGaConfigured(), requiredEnv: ["NEXT_PUBLIC_GA_MEASUREMENT_ID"] },
    { key: "meta_pixel", label: "Meta Pixel", configured: isMetaPixelConfigured(), requiredEnv: ["NEXT_PUBLIC_META_PIXEL_ID"] },
    { key: "email", label: "Email notifications (Resend)", configured: resend.isConfigured(), requiredEnv: ["RESEND_API_KEY", "EMAIL_FROM"] },
    { key: "sms", label: "SMS notifications (MSG91)", configured: msg91.isConfigured(), requiredEnv: ["MSG91_AUTH_KEY", "MSG91_TEMPLATE_ID"] },
    { key: "calendar", label: "Calendar (ICS export)", configured: true, requiredEnv: [], note: "Google Calendar sync optional: GOOGLE_CALENDAR_CREDENTIALS_JSON" },
    {
      key: "voiceover",
      label: "AI voice-over · Chart Pattern Library",
      configured: voice.total > 0 && voice.done === voice.total,
      requiredEnv: ["build-time only: none for Kokoro · GEMINI_API_KEY (Google AI Studio), ELEVENLABS_API_KEY or SARVAM_API_KEY to switch"],
      note: `English: ${voice.done} of ${voice.total} clips${voices.length ? ` (${voices.join("; ")})` : ""}. Hinglish: ${hinglish.done} of ${hinglish.total} clips${hinglishVoices.length ? ` (${hinglishVoices.join("; ")})` : ""}. Run npm run narration:generate [-- --lang hinglish]; lessons play with captions until then.`,
    },
    {
      key: "ipo_data",
      label: "IPO data (Upstox IPO API)",
      configured: upstoxIpo.isConfigured(),
      requiredEnv: ["UPSTOX_ANALYTICS_TOKEN"],
      note: "Read-only Analytics Token from Upstox → Developer Apps → Analytics; valid for 1 year. The IPO Alerts page shows “unavailable” until it is set.",
    },
    {
      key: "ipo_alerts",
      label: "IPO email alerts (daily job)",
      configured: upstoxIpo.isConfigured() && resend.isConfigured() && Boolean(serverEnv.SUPABASE_SERVICE_ROLE_KEY) && Boolean(serverEnv.CRON_SECRET),
      requiredEnv: ["UPSTOX_ANALYTICS_TOKEN", "RESEND_API_KEY", "EMAIL_FROM", "SUPABASE_SERVICE_ROLE_KEY", "CRON_SECRET"],
      note: "Vercel Cron runs it daily at about 08:00 IST (production only). Switch off with the ipo.email_alerts flag.",
    },
    { key: "market_data", label: "Market data API", configured: externalProvider.isConfigured(), requiredEnv: ["MARKET_DATA_PROVIDER", "MARKET_DATA_API_KEY"], note: "Trading Lab uses simulated data until configured" },
  ];
}
