import type { MetadataRoute } from "next";
import { isPrimarySite, publicEnv } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/academy", "/admin", "/api"] }],
    // Crawling stays allowed everywhere so crawlers can read the pages' noindex tag; the sitemap is offered only
    // on mesinstitute.com (see isPrimarySite).
    ...(isPrimarySite() ? { sitemap: `${publicEnv.NEXT_PUBLIC_SITE_URL}/sitemap.xml` } : {}),
  };
}
