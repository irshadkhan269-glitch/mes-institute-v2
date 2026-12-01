import "server-only";
import { z } from "zod";

/**
 * Server-only secrets. Every integration is OPTIONAL: when its credentials are missing, the
 * matching provider adapter reports itself as "not configured" and the feature is disabled
 * instead of pretending to work. Never simulate a successful external operation in production.
 */
const optional = z.string().trim().optional().transform((v) => (v ? v : undefined));

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: optional,

  // Payments (Razorpay)
  RAZORPAY_KEY_ID: optional,
  RAZORPAY_KEY_SECRET: optional,
  RAZORPAY_WEBHOOK_SECRET: optional,

  // Secure video hosting (Bunny Stream signed embeds)
  BUNNY_STREAM_LIBRARY_ID: optional,
  BUNNY_STREAM_TOKEN_KEY: optional,

  // Live classroom provider (zoom | google_meet | custom): join links are stored per session
  LIVE_CLASS_PROVIDER: optional,

  // CRM / lead forwarding (optional webhook in addition to the built-in CRM tables)
  CRM_WEBHOOK_URL: optional,
  CRM_WEBHOOK_SECRET: optional,

  // Email notifications (Resend)
  RESEND_API_KEY: optional,
  EMAIL_FROM: optional,

  // SMS notifications (MSG91)
  MSG91_AUTH_KEY: optional,
  MSG91_SENDER_ID: optional,
  MSG91_TEMPLATE_ID: optional,

  // Market data API (education/demo only; never used for order execution)
  MARKET_DATA_PROVIDER: optional,
  MARKET_DATA_API_KEY: optional,

  // Calendar scheduling (ICS feeds are generated locally; Google Calendar sync is optional)
  GOOGLE_CALENDAR_CREDENTIALS_JSON: optional,

  // IPO data (Upstox IPO API with the read-only Analytics Token). Never used for orders or IPO applications.
  UPSTOX_ANALYTICS_TOKEN: optional,
  // Points the Upstox adapter at a local mock server. Ignored in production builds.
  UPSTOX_API_BASE: optional,

  // Shared secret Vercel Cron sends as "Authorization: Bearer <CRON_SECRET>" to scheduled routes
  CRON_SECRET: optional,
});

export const serverEnv = serverSchema.parse(process.env);
