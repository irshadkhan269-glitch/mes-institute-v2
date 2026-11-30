import { describe, expect, it } from "vitest";
import { buildCourseLineItems, digitalShippingResponse, DIGITAL_DELIVERY } from "../payments/magic-checkout";

describe("buildCourseLineItems", () => {
  const base = { slug: "30-day-bootcamp", pricingId: "p-1", title: "30-Day Bootcamp", amountPaise: 499900, siteUrl: "https://mesinstitute.com/" };

  it("builds one line item whose offer price is the charged amount", () => {
    const o = buildCourseLineItems(base);
    expect(o.line_items).toHaveLength(1);
    expect(o.line_items[0]).toMatchObject({ sku: "30-day-bootcamp", variant_id: "p-1", price: 499900, offer_price: 499900, quantity: 1 });
    expect(o.line_items_total).toBe(499900);
    expect(o.line_items[0].product_url).toBe("https://mesinstitute.com/courses/30-day-bootcamp");
    expect(o.line_items[0].image_url).toBe("https://mesinstitute.com/opengraph-image");
  });

  it("uses the compare-at price as list price only when it is higher", () => {
    expect(buildCourseLineItems({ ...base, compareAtPaise: 599900 }).line_items[0].price).toBe(599900);
    expect(buildCourseLineItems({ ...base, compareAtPaise: 100 }).line_items[0].price).toBe(499900);
    expect(buildCourseLineItems({ ...base, compareAtPaise: 599900 }).line_items_total).toBe(499900);
  });

  it("rejects invalid amounts", () => {
    expect(() => buildCourseLineItems({ ...base, amountPaise: 0 })).toThrow();
    expect(() => buildCourseLineItems({ ...base, amountPaise: 10.5 })).toThrow();
  });
});

describe("digitalShippingResponse", () => {
  it("marks every address serviceable with free digital delivery and no COD", () => {
    const r = digitalShippingResponse([{ id: "a1", zipcode: "560001", country: "in" }, { id: "a2", zipcode: "110001", country: "in" }]);
    expect(r.addresses).toHaveLength(2);
    for (const a of r.addresses) {
      expect(a.shipping_methods).toEqual([DIGITAL_DELIVERY]);
      expect(a.shipping_methods[0]).toMatchObject({ serviceable: true, shipping_fee: 0, cod: false, cod_fee: 0 });
    }
  });
  it("still answers when no addresses are sent", () => {
    expect(digitalShippingResponse([]).addresses).toHaveLength(1);
  });
});
