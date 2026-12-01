import { describe, expect, it } from "vitest";
import { parseIpoDetail, parseIpoList, upstoxErrorMessage } from "./upstox-parse";

// Sample responses from the Upstox docs (Get IPOs / Get IPO Details).
const LIST = {
  status: "success",
  data: [
    {
      id: "yaashvi-jewellers-limited-ipo",
      symbol: "YAASHVI",
      name: "Yaashvi Jewellers IPO",
      status: "open",
      isin: "INE1T6L01010",
      issue_type: "sme",
      issue_size: 44,
      industry: "Diamond & Jewellery",
      minimum_price: 83,
      maximum_price: 83,
      bidding_start_date: "2026-05-25",
      bidding_end_date: "2026-05-27",
      total_subscription: "0.0",
    },
    {
      id: "m-r-maniveni-foods-limited-ipo",
      symbol: "MANIVENI",
      name: "M R Maniveni Foods IPO",
      status: "open",
      isin: "INE0YD301010",
      issue_type: "sme",
      issue_size: 27,
      industry: "Consumer Food",
      minimum_price: 51,
      maximum_price: 52,
      bidding_start_date: "2026-05-22",
      bidding_end_date: "2026-05-26",
      total_subscription: "1.27",
    },
  ],
  meta_data: { page: { page_number: 1, total_pages: 1, records: 2, total_records: 2 } },
};

const DETAIL = {
  status: "success",
  data: {
    id: "autofurnish-limited-ipo",
    symbol: "AFLTD",
    name: "Autofurnish IPO",
    status: "open",
    isin: "INE18HI01019",
    issue_type: "sme",
    issue_size: 15,
    industry: "Automobile Two & Three Wheelers",
    minimum_price: 41,
    maximum_price: 41,
    bidding_start_date: "2026-05-21",
    bidding_end_date: "2026-05-25",
    daily_start_time: "10:00:00",
    daily_end_time: "17:00:00",
    face_value: 10,
    tick_size: null,
    lot_size: 3000,
    minimum_quantity: 6000,
    cut_off_price: 41,
    listing_price: null,
    listing_exchange: "BSE",
    rhp_url: null,
    drhp_url: "https://www.bsesme.com/download/325882/SME_IPO%20InPrinciple/DP_Autofurnish_Final_20250930195434.pdf",
    timeline: {
      pre_apply_start_date: "2026-05-20",
      application_start_date: "2026-05-21",
      application_end_date: "2026-05-25",
      allotment_start_date: "2026-05-26",
      allotment_date: "2026-05-27",
      refund_initiation_date: "2026-05-27",
      listing_date: "2026-05-29",
      mandate_end_date: "2026-07-06",
    },
    registrar_info: {
      name: "SKYLINE FINANCIAL SERVICES PRIVATE LIMITED",
      email: "virenr@skylinerta.com",
      contact_name: "Mr. Anuj Rana",
      contact_number: "+91-11-40450193-97",
      website: "https://www.skylinerta.com/",
      registrar: "SKYLINE",
    },
    total_subscription: "0.68",
  },
};

describe("parseIpoList", () => {
  it("parses the documented sample", () => {
    const r = parseIpoList(LIST)!;
    expect(r.dropped).toBe(0);
    expect(r.totalPages).toBe(1);
    expect(r.items).toHaveLength(2);
    expect(r.items[1]).toEqual({
      id: "m-r-maniveni-foods-limited-ipo",
      symbol: "MANIVENI",
      name: "M R Maniveni Foods IPO",
      status: "open",
      isin: "INE0YD301010",
      issueType: "sme",
      issueSizeCr: 27,
      industry: "Consumer Food",
      priceMin: 51,
      priceMax: 52,
      biddingStart: "2026-05-22",
      biddingEnd: "2026-05-26",
      subscription: 1.27,
    });
  });

  it("treats a 0 price band as not announced and maps regular to mainboard", () => {
    const r = parseIpoList({
      status: "success",
      data: [{ ...LIST.data[0], id: "abc-ipo", issue_type: "regular", status: "upcoming", minimum_price: 0, maximum_price: 0, bidding_start_date: "", bidding_end_date: null }],
    })!;
    expect(r.items[0]).toMatchObject({ issueType: "mainboard", priceMin: null, priceMax: null, biddingStart: null, biddingEnd: null, status: "upcoming" });
  });

  it("drops malformed items without failing the list", () => {
    const r = parseIpoList({
      status: "success",
      data: [LIST.data[0], { ...LIST.data[1], id: "../../etc/passwd" }, { ...LIST.data[1], id: "x-ipo", status: "withdrawn" }, null, { id: "only-id" }],
    })!;
    expect(r.items.map((i) => i.id)).toEqual(["yaashvi-jewellers-limited-ipo"]);
    expect(r.dropped).toBe(4);
  });

  it("rejects an error envelope", () => {
    expect(parseIpoList({ status: "error", errors: [] })).toBeNull();
    expect(parseIpoList("nope")).toBeNull();
  });
});

describe("parseIpoDetail", () => {
  it("parses the documented sample", () => {
    const d = parseIpoDetail(DETAIL)!;
    expect(d).toMatchObject({
      id: "autofurnish-limited-ipo",
      dailyStart: "10:00",
      dailyEnd: "17:00",
      faceValue: 10,
      tickSize: null,
      lotSize: 3000,
      minQuantity: 6000,
      cutOffPrice: 41,
      listingPrice: null,
      listingExchange: "BSE",
      rhpUrl: null,
      subscription: 0.68,
    });
    expect(d.drhpUrl).toMatch(/^https:\/\/www\.bsesme\.com\//);
    expect(d.timeline.listing).toBe("2026-05-29");
    expect(d.registrar).toEqual({
      name: "SKYLINE FINANCIAL SERVICES PRIVATE LIMITED",
      email: "virenr@skylinerta.com",
      contactName: "Mr. Anuj Rana",
      contactNumber: "+91-11-40450193-97",
      website: "https://www.skylinerta.com/",
    });
  });

  it("never passes through unsafe links", () => {
    const d = parseIpoDetail({
      status: "success",
      data: {
        ...DETAIL.data,
        rhp_url: "javascript:alert(1)",
        drhp_url: "http://insecure.example/doc.pdf",
        registrar_info: { ...DETAIL.data.registrar_info, website: "javascript:alert(1)", email: "<script>@x.y" },
      },
    })!;
    expect(d.rhpUrl).toBeNull();
    expect(d.drhpUrl).toBeNull();
    expect(d.registrar?.website).toBeNull();
    expect(d.registrar?.email).toBeNull();
  });

  it("adds https to a bare registrar domain", () => {
    const d = parseIpoDetail({ status: "success", data: { ...DETAIL.data, registrar_info: { name: "R", website: "www.example-rta.com" } } })!;
    expect(d.registrar?.website).toBe("https://www.example-rta.com/");
  });

  it("falls back to the lot size when minimum quantity is missing", () => {
    const d = parseIpoDetail({ status: "success", data: { ...DETAIL.data, minimum_quantity: null } })!;
    expect(d.minQuantity).toBe(3000);
  });
});

describe("upstoxErrorMessage", () => {
  it("reads the error envelope", () => {
    expect(upstoxErrorMessage({ status: "error", errors: [{ errorCode: "UDAPI100500", message: "IPO data not found for Id" }] })).toBe(
      "UDAPI100500: IPO data not found for Id",
    );
    expect(upstoxErrorMessage({})).toBeNull();
  });
});
