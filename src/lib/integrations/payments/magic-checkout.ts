/**
 * Razorpay Magic Checkout (1-click) helpers for a DIGITAL product (online courses).
 * Docs: https://razorpay.com/docs/payments/magic-checkout/web/
 *
 * - Orders become Magic Checkout orders only when `line_items_total` + `line_items` are sent;
 *   without them Razorpay falls back to Standard Checkout.
 * - Magic Checkout asks the merchant's "shipping info" API which delivery methods apply. Courses are
 *   not shipped, so we always answer with one free, serviceable "Digital access" method and no COD.
 */

export type MagicLineItem = {
  sku: string;
  variant_id: string;
  price: number; // paise, list price (MRP)
  offer_price: number; // paise, the amount actually charged
  quantity: number;
  name: string;
  description: string;
  image_url: string;
  product_url: string;
};

export type MagicOrderFields = { line_items_total: number; line_items: MagicLineItem[] };

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

/** One course = one line item. `offer_price` is what's charged; `price` shows the list price if higher. */
export function buildCourseLineItems(input: {
  slug: string;
  pricingId: string;
  title: string;
  summary?: string | null;
  amountPaise: number;
  compareAtPaise?: number | null;
  siteUrl: string;
}): MagicOrderFields {
  if (!Number.isInteger(input.amountPaise) || input.amountPaise <= 0) throw new Error("amountPaise must be a positive integer");
  const site = input.siteUrl.replace(/\/+$/, "");
  const listPrice = input.compareAtPaise && input.compareAtPaise > input.amountPaise ? input.compareAtPaise : input.amountPaise;
  const item: MagicLineItem = {
    sku: clip(input.slug, 60),
    variant_id: input.pricingId,
    price: listPrice,
    offer_price: input.amountPaise,
    quantity: 1,
    name: clip(input.title, 120),
    description: clip(input.summary?.trim() || "Online course from MES Institute — digital access, nothing is shipped.", 250),
    image_url: `${site}/opengraph-image`,
    product_url: `${site}/courses/${encodeURIComponent(input.slug)}`,
  };
  return { line_items_total: item.offer_price * item.quantity, line_items: [item] };
}

export type ShippingAddress = { id?: string | number; zipcode?: string; state_code?: string; country?: string };

export const DIGITAL_DELIVERY = {
  id: "digital-access",
  name: "Digital access",
  description: "Instant online access in the MES Student Academy. Nothing is shipped.",
  serviceable: true,
  shipping_fee: 0,
  cod: false,
  cod_fee: 0,
} as const;

/** Shipping-info API response: every address is serviceable with free digital delivery, never COD. */
export function digitalShippingResponse(addresses: ShippingAddress[]) {
  const list = addresses.length ? addresses : [{}];
  return {
    addresses: list.slice(0, 20).map((a) => ({
      id: a.id ?? "0",
      zipcode: a.zipcode ?? "",
      state_code: a.state_code ?? "",
      country: a.country ?? "in",
      shipping_methods: [DIGITAL_DELIVERY],
    })),
  };
}
