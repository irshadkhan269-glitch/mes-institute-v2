import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseHost = supabaseUrl ? new URL(supabaseUrl).host : "*.supabase.co";

// Content-Security-Policy. Script/style 'unsafe-inline' is required by Next.js hydration without
// nonce-based rendering; sources are still restricted to the services the platform integrates.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""} https://checkout.razorpay.com https://www.googletagmanager.com https://connect.facebook.net`,
  "style-src 'self' 'unsafe-inline'",
  // Broker icons on /brokers load from each broker's own site (see src/lib/data/brokers.ts).
  "img-src 'self' data: blob: https://www.facebook.com https://www.google-analytics.com https://cdn.razorpay.com https://www.angelone.in https://upstox.com https://dhan.co https://lemonn.co.in",
  "font-src 'self' data:",
  `connect-src 'self' https://${supabaseHost} wss://${supabaseHost} https://api.razorpay.com https://lumberjack.razorpay.com https://www.google-analytics.com https://region1.google-analytics.com https://*.facebook.com`,
  "frame-src https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com https://iframe.mediadelivery.net https://player.vimeo.com https://tradequest-seven.vercel.app",
  "media-src 'self' blob: https:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://checkout.razorpay.com\")" },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
    : []),
];

const nextConfig: NextConfig = {
  // Cache Components is intentionally OFF: the academy and admin read the Supabase session on almost
  // every route. Public pages use classic ISR (`export const revalidate`). See ARCHITECTURE.md.
  poweredByHeader: false,
  // Dev mode logs every Server Function call with its arguments — which would print passwords typed into the
  // sign-in and sign-up forms. Keep it off.
  logging: { serverFunctions: false },
  reactStrictMode: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
