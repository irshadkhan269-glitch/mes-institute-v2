import type { MetadataRoute } from "next";
import { ARTICLES } from "@/content/articles";
import { CHART_PATTERNS } from "@/content/chart-patterns";
import { listCourses } from "@/lib/data/catalogue";
import { publicEnv } from "@/lib/env";

export const revalidate = 3600;

const STATIC = [
  "", "/about", "/courses", "/student-academy", "/trading-lab", "/trading-lab/simulator", "/trading-lab/tradequest", "/chart-patterns", "/brokers", "/brokers/compare", "/brokers/calculators", "/brokers/calculators/brokerage", "/brokers/calculators/mtf-interest", "/brokers/calculators/sip", "/ipo", "/live-classes", "/resources",
  "/stories", "/help", "/contact", "/legal", "/verify-certificate",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const courses = await listCourses();
  const now = new Date();
  return [
    ...STATIC.map((p) => ({ url: `${base}${p}`, lastModified: now, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...courses.map((c) => ({ url: `${base}/courses/${c.slug}`, lastModified: new Date(c.updated_at), changeFrequency: "weekly" as const, priority: 0.9 })),
    ...CHART_PATTERNS.map((p) => ({ url: `${base}/chart-patterns/${p.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...ARTICLES.map((a) => ({ url: `${base}/resources/${a.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
