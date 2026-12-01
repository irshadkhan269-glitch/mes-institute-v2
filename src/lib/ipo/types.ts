/**
 * IPO data as shown on the IPO Alerts page. Read from the Upstox IPO API (GET /v2/ipos and /v2/ipos/{id})
 * and normalised: prices of 0 ("not announced yet") become null, links must be https, dates are IST calendar
 * dates (YYYY-MM-DD) exactly as Upstox sends them.
 */
export const IPO_STATUSES = ["open", "upcoming", "closed", "listed"] as const;
export type IpoStatus = (typeof IPO_STATUSES)[number];
export type IssueType = "mainboard" | "sme";

/** Upstox IPO ids are slugs such as "autofurnish-limited-ipo". Same rule as the database check. */
export const IPO_ID_RE = /^[a-z0-9][a-z0-9-]{1,119}$/;

export type Ipo = {
  id: string;
  symbol: string | null;
  name: string;
  status: IpoStatus;
  isin: string | null;
  issueType: IssueType | null;
  /** Total issue size in ₹ crore */
  issueSizeCr: number | null;
  industry: string | null;
  priceMin: number | null;
  priceMax: number | null;
  biddingStart: string | null;
  biddingEnd: string | null;
  /** Overall subscription multiple, e.g. 1.27 means 1.27× subscribed */
  subscription: number | null;
};

export type IpoTimeline = {
  preApplyStart: string | null;
  applicationStart: string | null;
  applicationEnd: string | null;
  allotmentStart: string | null;
  allotment: string | null;
  refundInitiation: string | null;
  listing: string | null;
  mandateEnd: string | null;
};

export type IpoRegistrar = {
  name: string;
  email: string | null;
  contactName: string | null;
  contactNumber: string | null;
  website: string | null;
};

export type IpoDetail = Ipo & {
  /** HH:MM (IST) */
  dailyStart: string | null;
  dailyEnd: string | null;
  faceValue: number | null;
  tickSize: number | null;
  lotSize: number | null;
  minQuantity: number | null;
  cutOffPrice: number | null;
  listingPrice: number | null;
  listingExchange: string | null;
  rhpUrl: string | null;
  drhpUrl: string | null;
  timeline: IpoTimeline;
  registrar: IpoRegistrar | null;
};

export type IpoBoard = {
  open: Ipo[];
  upcoming: Ipo[];
  closed: Ipo[];
  listed: Ipo[];
};
