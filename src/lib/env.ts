import { z } from "zod";

/**
 * Public (browser-safe) environment. Validated once at import time.
 * Server-only secrets live in `env.server.ts` so they can never be bundled for the client.
 */
const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_GA_MEASUREMENT_ID: z.string().regex(/^G-[A-Z0-9]+$/).optional().or(z.literal("")),
  NEXT_PUBLIC_META_PIXEL_ID: z.string().regex(/^\d{6,20}$/).optional().or(z.literal("")),
  NEXT_PUBLIC_CONTACT_EMAIL: z.email().optional().or(z.literal("")),
});

export const publicEnv = publicSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  // Production sets NEXT_PUBLIC_SITE_URL explicitly. Vercel preview deployments fall back to their own
  // deployment URL (exposed by Vercel at build time) so links and auth redirects point at the preview.
  NEXT_PUBLIC_SITE_URL:
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NEXT_PUBLIC_VERCEL_URL ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}` : undefined),
  NEXT_PUBLIC_GA_MEASUREMENT_ID: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
  NEXT_PUBLIC_META_PIXEL_ID: process.env.NEXT_PUBLIC_META_PIXEL_ID,
  NEXT_PUBLIC_CONTACT_EMAIL: process.env.NEXT_PUBLIC_CONTACT_EMAIL,
});

/** The site's real domain. Only there may search engines index pages; vercel.app and local copies ask not to. */
export const PRIMARY_HOSTS = ["mesinstitute.com", "www.mesinstitute.com"] as const;
export const isPrimarySite = (siteUrl: string = publicEnv.NEXT_PUBLIC_SITE_URL) =>
  (PRIMARY_HOSTS as readonly string[]).includes(new URL(siteUrl).hostname);
