/**
 * Parses Upstox IPO API responses into the site's IPO shape. Pure (no network), so it is unit-tested against the
 * sample responses in the Upstox docs. Lenient on purpose: one malformed item is dropped, not the whole list.
 */
import { z } from "zod";
import { IPO_ID_RE, IPO_STATUSES, type Ipo, type IpoDetail, type IpoStatus, type IssueType } from "./types";

const text = (max: number) =>
  z
    .unknown()
    .transform((v) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null));

const num = z.unknown().transform((v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
});

/** Price-like numbers: Upstox sends 0 when not announced yet. */
const price = num.transform((n) => (n !== null && n > 0 ? n : null));
const positiveInt = num.transform((n) => (n !== null && n > 0 ? Math.round(n) : null));

const date = z.unknown().transform((v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null));
const time = z.unknown().transform((v) => (typeof v === "string" && /^\d{2}:\d{2}(:\d{2})?$/.test(v) ? v.slice(0, 5) : null));

const httpsUrl = z.unknown().transform((v) => {
  if (typeof v !== "string" || v.length > 1000) return null;
  try {
    const u = new URL(v.trim());
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
});

/** Registrar sites are sometimes given without a scheme ("www.example.com"). */
const website = z.unknown().transform((v) => {
  if (typeof v !== "string" || !v.trim() || v.length > 300) return null;
  const s = v.trim();
  const candidate = /^https?:\/\//i.test(s) ? s.replace(/^http:\/\//i, "https://") : `https://${s}`;
  try {
    const u = new URL(candidate);
    return u.protocol === "https:" && u.hostname.includes(".") ? u.toString() : null;
  } catch {
    return null;
  }
});

const email = z.unknown().transform((v) => (typeof v === "string" && /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(v.trim()) && v.length <= 200 ? v.trim() : null));

const status = z.unknown().transform((v) => (typeof v === "string" && (IPO_STATUSES as readonly string[]).includes(v) ? (v as IpoStatus) : null));
const issueType = z.unknown().transform((v): IssueType | null => (v === "regular" ? "mainboard" : v === "sme" ? "sme" : null));

const baseItem = z.object({
  id: z.string().regex(IPO_ID_RE),
  symbol: text(40),
  name: z.string().trim().min(1).max(200),
  status,
  isin: text(20),
  issue_type: issueType,
  issue_size: num,
  industry: text(120),
  minimum_price: price,
  maximum_price: price,
  bidding_start_date: date,
  bidding_end_date: date,
  total_subscription: num,
});

function toIpo(raw: z.infer<typeof baseItem>): Ipo | null {
  if (!raw.status) return null;
  return {
    id: raw.id,
    symbol: raw.symbol,
    name: raw.name,
    status: raw.status,
    isin: raw.isin,
    issueType: raw.issue_type,
    issueSizeCr: raw.issue_size !== null && raw.issue_size > 0 ? raw.issue_size : null,
    industry: raw.industry,
    priceMin: raw.minimum_price ?? raw.maximum_price,
    priceMax: raw.maximum_price ?? raw.minimum_price,
    biddingStart: raw.bidding_start_date,
    biddingEnd: raw.bidding_end_date,
    subscription: raw.total_subscription !== null && raw.total_subscription >= 0 ? raw.total_subscription : null,
  };
}

const page = z
  .object({ page_number: num, total_pages: num, records: num, total_records: num })
  .partial()
  .optional();

export type ParsedIpoList = { items: Ipo[]; dropped: number; totalPages: number };

/** Parses a GET /v2/ipos response body. Returns null when the envelope itself is not a success. */
export function parseIpoList(body: unknown): ParsedIpoList | null {
  const env = z.object({ status: z.literal("success"), data: z.array(z.unknown()), meta_data: z.object({ page }).partial().optional() }).safeParse(body);
  if (!env.success) return null;
  const items: Ipo[] = [];
  let dropped = 0;
  for (const raw of env.data.data) {
    const r = baseItem.safeParse(raw);
    const ipo = r.success ? toIpo(r.data) : null;
    if (ipo) items.push(ipo);
    else dropped++;
  }
  const totalPages = env.data.meta_data?.page?.total_pages ?? 1;
  return { items, dropped, totalPages: totalPages && totalPages > 0 ? Math.min(totalPages, 1000) : 1 };
}

const detailItem = baseItem.extend({
  daily_start_time: time,
  daily_end_time: time,
  face_value: price,
  tick_size: price,
  lot_size: positiveInt,
  minimum_quantity: positiveInt,
  cut_off_price: price,
  listing_price: price,
  listing_exchange: text(40),
  rhp_url: httpsUrl,
  drhp_url: httpsUrl,
  timeline: z
    .object({
      pre_apply_start_date: date,
      application_start_date: date,
      application_end_date: date,
      allotment_start_date: date,
      allotment_date: date,
      refund_initiation_date: date,
      listing_date: date,
      mandate_end_date: date,
    })
    .partial()
    .nullish(),
  registrar_info: z
    .object({ name: text(200), email, contact_name: text(120), contact_number: text(80), website })
    .partial()
    .nullish(),
});

/** Parses a GET /v2/ipos/{id} response body. Returns null when it is not a valid IPO. */
export function parseIpoDetail(body: unknown): IpoDetail | null {
  const env = z.object({ status: z.literal("success"), data: z.unknown() }).safeParse(body);
  if (!env.success) return null;
  const r = detailItem.safeParse(env.data.data);
  if (!r.success) return null;
  const base = toIpo(r.data);
  if (!base) return null;
  const d = r.data;
  const t = d.timeline ?? {};
  const reg = d.registrar_info;
  return {
    ...base,
    dailyStart: d.daily_start_time,
    dailyEnd: d.daily_end_time,
    faceValue: d.face_value,
    tickSize: d.tick_size,
    lotSize: d.lot_size,
    minQuantity: d.minimum_quantity ?? d.lot_size,
    cutOffPrice: d.cut_off_price,
    listingPrice: d.listing_price,
    listingExchange: d.listing_exchange,
    rhpUrl: d.rhp_url,
    drhpUrl: d.drhp_url,
    timeline: {
      preApplyStart: t.pre_apply_start_date ?? null,
      applicationStart: t.application_start_date ?? base.biddingStart,
      applicationEnd: t.application_end_date ?? base.biddingEnd,
      allotmentStart: t.allotment_start_date ?? null,
      allotment: t.allotment_date ?? null,
      refundInitiation: t.refund_initiation_date ?? null,
      listing: t.listing_date ?? null,
      mandateEnd: t.mandate_end_date ?? null,
    },
    registrar: reg?.name
      ? {
          name: reg.name,
          email: reg.email ?? null,
          contactName: reg.contact_name ?? null,
          contactNumber: reg.contact_number ?? null,
          website: reg.website ?? null,
        }
      : null,
  };
}

/** Upstox error envelope: { status: "error", errors: [{ errorCode, message }] } */
export function upstoxErrorMessage(body: unknown): string | null {
  const r = z
    .object({ errors: z.array(z.object({ errorCode: z.string().optional(), error_code: z.string().optional(), message: z.string().optional() })).min(1) })
    .safeParse(body);
  if (!r.success) return null;
  const e = r.data.errors[0];
  const code = e.errorCode ?? e.error_code;
  return [code, e.message].filter(Boolean).join(": ").slice(0, 200) || null;
}
