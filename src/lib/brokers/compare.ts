/** Plain data for the comparison tools. Safe to pass to client components. */
export type CompareCell = { text: string; draft: boolean };
export type CompareColumn = { id: string; label: string; group: string };
export type CompareBroker = { slug: string; name: string; tagline: string | null; logo_url: string | null; cells: Record<string, CompareCell> };
export type CompareData = { columns: CompareColumn[]; brokers: CompareBroker[] };
export type BrokerOption = Pick<CompareBroker, "slug" | "name">;

/** Address of the comparison page for a set of brokers. */
export function compareHref(slugs: string[]): string {
  const picked = slugs.filter(Boolean);
  return picked.length ? `/brokers/compare?${picked.map((s) => `b=${encodeURIComponent(s)}`).join("&")}` : "/brokers/compare";
}
