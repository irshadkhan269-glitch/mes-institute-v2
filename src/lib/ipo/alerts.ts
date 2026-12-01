/**
 * IPO alert rules and email content. Pure (no I/O) so the rules are unit-tested.
 *
 * Who gets what on a given IST date:
 *   • "opens_today": everyone subscribed to the daily email (SME issues only if they opted in), plus anyone who set
 *     a reminder for that IPO.
 *   • "closes_today": only people who set a reminder for that IPO. A one-day IPO gets the opening email only.
 */
import { ipoDate, ipoWeekday, issueTypeLabel, minimumAmount, priceBandLabel, rupees, uniqueById } from "./format";
import type { Ipo, IpoDetail } from "./types";

export type AlertKind = "opens_today" | "closes_today";
export type Recipient = { userId: string; email: string; digest: boolean; includeSme: boolean; watched: string[] };
export type PlannedAlert = { ipoId: string; kind: AlertKind };
export type AlertPlan = { opensToday: Ipo[]; closesToday: Ipo[]; byUser: Map<string, PlannedAlert[]> };

export function planAlerts(ipos: Ipo[], recipients: Recipient[], today: string): AlertPlan {
  const live = uniqueById(ipos).filter((i) => i.status === "open" || i.status === "upcoming");
  const opensToday = live.filter((i) => i.biddingStart === today);
  const closesToday = live.filter((i) => i.biddingEnd === today && i.biddingStart !== today);
  const byUser = new Map<string, PlannedAlert[]>();
  for (const r of recipients) {
    const watched = new Set(r.watched);
    const alerts: PlannedAlert[] = [];
    for (const ipo of opensToday) {
      const wantsDaily = r.digest && (ipo.issueType !== "sme" || r.includeSme);
      if (wantsDaily || watched.has(ipo.id)) alerts.push({ ipoId: ipo.id, kind: "opens_today" });
    }
    for (const ipo of closesToday) if (watched.has(ipo.id)) alerts.push({ ipoId: ipo.id, kind: "closes_today" });
    if (alerts.length) byUser.set(r.userId, alerts);
  }
  return { opensToday, closesToday, byUser };
}

export type EmailItem = { kind: AlertKind; ipo: Ipo; detail?: IpoDetail | null };
export type ComposedEmail = { subject: string; text: string; html: string };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function facts(item: EmailItem): string[] {
  const { ipo, detail } = item;
  const lines: string[] = [];
  const band = priceBandLabel(ipo);
  const parts = [`Price band: ${band}`];
  if (detail?.lotSize) parts.push(`Lot: ${detail.lotSize.toLocaleString("en-IN")} shares`);
  const min = detail ? minimumAmount(detail) : null;
  if (min) parts.push(`Minimum at the upper price: ${rupees(min)}`);
  lines.push(parts.join(" · "));
  if (ipo.biddingStart || ipo.biddingEnd) {
    const hours = detail?.dailyStart && detail?.dailyEnd ? `, ${detail.dailyStart}–${detail.dailyEnd} IST` : "";
    lines.push(`Bidding: ${ipoDate(ipo.biddingStart, false)} – ${ipoDate(ipo.biddingEnd)}${hours}`);
  }
  return lines;
}

function title(ipo: Ipo) {
  const type = issueTypeLabel(ipo.issueType);
  return type ? `${ipo.name} (${type})` : ipo.name;
}

export function composeAlertEmail(items: EmailItem[], opts: { siteUrl: string; today: string }): ComposedEmail {
  const base = opts.siteUrl.replace(/\/$/, "");
  const opens = items.filter((i) => i.kind === "opens_today");
  const closes = items.filter((i) => i.kind === "closes_today");
  const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

  let subject: string;
  if (items.length === 1) subject = `${items[0].ipo.name} ${items[0].kind === "opens_today" ? "opens" : "closes"} today`;
  else {
    const bits = [];
    if (opens.length) bits.push(`${opens.length} ${plural(opens.length, "IPO opens", "IPOs open")} today`);
    if (closes.length) bits.push(`${closes.length} ${plural(closes.length, "closes", "close")} today`);
    subject = `IPO alert: ${bits.join(", ")}`;
  }
  subject = subject.slice(0, 180);

  const link = (ipo: Ipo) => `${base}/ipo/${ipo.id}`;
  const manage = `${base}/ipo#alerts`;
  const disclaimer =
    "This is information, not advice. MES Institute does not recommend applying for, or avoiding, any IPO and does not take IPO applications. Read the red herring prospectus (RHP) and check the details with your broker or the exchange before you decide. IPO data: Upstox.";
  const why = "You're getting this because you turned on IPO alerts or set an IPO reminder on mesinstitute.com.";

  const section = (heading: string, list: EmailItem[]) =>
    list.length ? [heading.toUpperCase(), "", ...list.flatMap((i) => [title(i.ipo), ...facts(i).map((l) => `  ${l}`), `  Details: ${link(i.ipo)}`, ""])] : [];
  const text = [
    `IPO alert for ${ipoWeekday(opts.today)}`,
    "",
    ...section("Opens today", opens),
    ...section("Closes today (your reminder)", closes),
    disclaimer,
    "",
    `${why} Manage or turn off alerts: ${manage}`,
  ].join("\n");

  const htmlItem = (i: EmailItem) => `
    <tr><td style="padding:14px 0;border-top:1px solid #e5e7eb">
      <a href="${esc(link(i.ipo))}" style="color:#0b6b4d;font-weight:600;font-size:16px;text-decoration:none">${esc(title(i.ipo))}</a>
      ${facts(i)
        .map((l) => `<div style="color:#374151;font-size:14px;line-height:1.6">${esc(l)}</div>`)
        .join("")}
    </td></tr>`;
  const htmlSection = (heading: string, list: EmailItem[]) =>
    list.length
      ? `<tr><td style="padding:18px 0 4px;font:600 12px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.12em;text-transform:uppercase;color:#6b7280">${esc(heading)}</td></tr>${list.map(htmlItem).join("")}`
      : "";
  const html = `<!doctype html><html><body style="margin:0;background:#f5f7fa;font-family:-apple-system,Segoe UI,Inter,Arial,sans-serif;color:#111827">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7fa;padding:24px 12px"><tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;padding:24px 28px">
    <tr><td style="font-size:13px;color:#6b7280">MES Institute · IPO Alerts</td></tr>
    <tr><td style="padding-top:6px;font-size:22px;font-weight:600;color:#07111f">IPO alert for ${esc(ipoWeekday(opts.today))}</td></tr>
    ${htmlSection("Opens today", opens)}
    ${htmlSection("Closes today (your reminder)", closes)}
    <tr><td style="padding-top:18px;border-top:1px solid #e5e7eb;font-size:12.5px;line-height:1.6;color:#6b7280">${esc(disclaimer)}</td></tr>
    <tr><td style="padding-top:10px;font-size:12.5px;line-height:1.6;color:#6b7280">${esc(why)} <a href="${esc(manage)}" style="color:#0b6b4d">Manage or turn off alerts</a>.</td></tr>
  </table></td></tr></table></body></html>`;

  return { subject, text, html };
}
