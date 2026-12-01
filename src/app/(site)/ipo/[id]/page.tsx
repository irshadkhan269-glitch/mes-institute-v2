import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { IpoAlertsProvider, IpoReminderButton } from "@/components/public/ipo/IpoAlerts";
import { IpoDisclaimer } from "@/components/public/ipo/ipo-ui";
import * as upstox from "@/lib/integrations/ipo/upstox";
import { findIpo } from "@/lib/ipo/board";
import {
  canRemind,
  ipoDate,
  ipoWeekday,
  issueSizeLabel,
  issueTypeLabel,
  minimumAmount,
  priceBandLabel,
  rupees,
  STATUS_LABEL,
  subscriptionLabel,
  timingNote,
  istToday,
} from "@/lib/ipo/format";
import { IPO_ID_RE, type Ipo, type IpoDetail } from "@/lib/ipo/types";

export const revalidate = 600;

// Pages are built on first visit and cached (no Upstox calls at build time).
export async function generateStaticParams() {
  return [];
}

/** Only IPOs currently on the board get a page, so made-up addresses never reach Upstox. */
async function load(id: string): Promise<{ ipo: Ipo; detail: IpoDetail | null } | null> {
  if (!IPO_ID_RE.test(id)) return null;
  const ipo = await findIpo(id);
  if (!ipo) return null;
  const d = await upstox.getIpo(id);
  return { ipo, detail: d.ok ? d.data : null };
}

export async function generateMetadata(props: PageProps<"/ipo/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const data = await load(id);
  if (!data) return { title: "IPO not found" };
  const { ipo } = data;
  const dates = ipo.biddingStart ? `, bidding ${ipoDate(ipo.biddingStart, false)} – ${ipoDate(ipo.biddingEnd)}` : "";
  return {
    title: ipo.name,
    description: `${ipo.name}: price band ${priceBandLabel(ipo)}${dates}. Lot size, timeline, registrar and documents.`,
  };
}

function Fact({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-card/60 p-5">
      <dt className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">{label}</dt>
      <dd className="mt-2 font-display text-[22px] leading-tight tracking-[-0.02em] text-fg tabular-nums">{value}</dd>
      {hint && <p className="mt-1.5 text-[12.5px] text-muted">{hint}</p>}
    </div>
  );
}

export default async function IpoDetailPage(props: PageProps<"/ipo/[id]">) {
  const { id } = await props.params;
  const data = await load(id);
  if (!data) notFound();
  const { ipo, detail } = data;
  const d = detail;
  const today = istToday();
  const note = timingNote(ipo, today);
  const sub = subscriptionLabel(ipo);
  const min = d ? minimumAmount(d) : null;
  const type = issueTypeLabel(ipo.issueType);

  const timeline = d
    ? ([
        ["Bidding opens", d.timeline.applicationStart],
        ["Bidding closes", d.timeline.applicationEnd],
        ["Allotment finalised", d.timeline.allotment],
        ["Refunds start", d.timeline.refundInitiation],
        ["Listing", d.timeline.listing],
        ["UPI mandate ends", d.timeline.mandateEnd],
      ] as const).filter(([, v]) => v)
    : [];

  return (
    <IpoAlertsProvider>
      <section className="relative overflow-hidden border-b border-line bg-bg pb-14 pt-36 md:pb-20 md:pt-44">
        <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
        <div className="container-x relative">
          <Link href="/ipo" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-fg">
            <ArrowLeft className="size-3.5" aria-hidden /> All IPOs
          </Link>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Badge variant={ipo.status === "open" ? "accent" : ipo.status === "upcoming" ? "warn" : "default"}>{STATUS_LABEL[ipo.status]}</Badge>
            {type && <Badge>{type}</Badge>}
            {d?.listingExchange && <Badge>{d.listingExchange.replace(/,/g, " · ")}</Badge>}
          </div>
          <h1 className="display-2 mt-5 max-w-4xl">{ipo.name}</h1>
          <p className="mono mt-3 text-[12.5px] text-muted">{[ipo.symbol, ipo.isin, ipo.industry].filter(Boolean).join(" · ")}</p>
          {note && <p className="mt-5 text-[15px] font-medium text-brand">{note}</p>}
          {canRemind(ipo, today) && (
            <div className="mt-7">
              <IpoReminderButton ipoId={ipo.id} ipoName={ipo.name} size="md" />
              <p className="mt-2 text-[12.5px] text-muted">
                {ipo.status === "open" ? "Get an email on the last bidding day." : "Get an email the morning it opens and on its last bidding day."}
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="bg-bg-deep py-14 md:py-20">
        <div className="container-x space-y-12">
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Fact label="Price band" value={priceBandLabel(ipo)} hint={d?.faceValue ? `Face value ${rupees(d.faceValue)} per share` : undefined} />
            <Fact label="Lot size" value={d?.lotSize ? `${d.lotSize.toLocaleString("en-IN")} shares` : "Not announced"} hint={d?.minQuantity && d.minQuantity !== d.lotSize ? `Minimum ${d.minQuantity.toLocaleString("en-IN")} shares` : undefined} />
            <Fact label="Minimum amount" value={min ? rupees(min) : "Not announced"} hint={min ? "Minimum quantity × upper price" : undefined} />
            <Fact label="Issue size" value={issueSizeLabel(ipo.issueSizeCr)} />
            <Fact
              label="Bidding"
              value={ipo.biddingStart ? `${ipoDate(ipo.biddingStart, false)} – ${ipoDate(ipo.biddingEnd, false)}` : "Not announced"}
              hint={d?.dailyStart && d.dailyEnd ? `${d.dailyStart}–${d.dailyEnd} IST each day` : undefined}
            />
            <Fact label="Subscription" value={sub ?? "Not started"} hint={sub ? "Overall, all investor categories" : undefined} />
            {d?.cutOffPrice ? <Fact label="Cut-off price" value={rupees(d.cutOffPrice)} /> : null}
            {d?.listingPrice ? <Fact label="Listing price" value={rupees(d.listingPrice)} hint={d.timeline.listing ? `Listed ${ipoDate(d.timeline.listing)}` : undefined} /> : null}
          </dl>

          {!d && <p className="text-[14px] text-muted">More details for this IPO aren&apos;t available right now. Please check back later.</p>}

          {timeline.length > 0 && (
            <div>
              <h2 className="font-display text-[22px] tracking-[-0.02em]">Timeline</h2>
              <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {timeline.map(([label, date]) => {
                  const past = date! < today;
                  return (
                    <li key={label} className="flex items-center justify-between gap-4 rounded-2xl border border-line px-5 py-4">
                      <span className={past ? "text-muted" : "text-fg/90"}>{label}</span>
                      <span className={`mono text-[13px] ${date === today ? "text-brand" : past ? "text-muted" : "text-fg"}`}>{ipoWeekday(date)}</span>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-3 text-[12.5px] text-muted">Dates after bidding are the schedule published for the issue and can move.</p>
            </div>
          )}

          {(d?.rhpUrl || d?.drhpUrl || d?.registrar) && (
            <div className="grid gap-4 lg:grid-cols-2">
              {(d?.rhpUrl || d?.drhpUrl) && (
                <div className="panel p-6">
                  <h2 className="font-display text-[20px] tracking-[-0.02em]">Offer documents</h2>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted">
                    The prospectus describes the business, its finances, the risks and how the money raised will be used.
                  </p>
                  <ul className="mt-4 space-y-2">
                    {d?.rhpUrl && (
                      <li>
                        <a href={d.rhpUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 text-[14px] text-brand hover:underline">
                          <FileText className="size-4" aria-hidden /> Red herring prospectus (RHP) <ExternalLink className="size-3.5" aria-hidden />
                        </a>
                      </li>
                    )}
                    {d?.drhpUrl && (
                      <li>
                        <a href={d.drhpUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 text-[14px] text-brand hover:underline">
                          <FileText className="size-4" aria-hidden /> Draft red herring prospectus (DRHP) <ExternalLink className="size-3.5" aria-hidden />
                        </a>
                      </li>
                    )}
                  </ul>
                </div>
              )}
              {d?.registrar && (
                <div className="panel p-6">
                  <h2 className="font-display text-[20px] tracking-[-0.02em]">Registrar</h2>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted">The registrar handles allotment. Check your allotment status with them after allotment is finalised.</p>
                  <dl className="mt-4 space-y-1.5 text-[14px]">
                    <div>
                      <dt className="sr-only">Name</dt>
                      <dd className="text-fg">{d.registrar.name}</dd>
                    </div>
                    {d.registrar.website && (
                      <div>
                        <dt className="sr-only">Website</dt>
                        <dd>
                          <a href={d.registrar.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 text-brand hover:underline">
                            {new URL(d.registrar.website).hostname.replace(/^www\./, "")} <ExternalLink className="size-3.5" aria-hidden />
                          </a>
                        </dd>
                      </div>
                    )}
                    {d.registrar.email && (
                      <div>
                        <dt className="sr-only">Email</dt>
                        <dd className="text-fg/85">{d.registrar.email}</dd>
                      </div>
                    )}
                    {d.registrar.contactNumber && (
                      <div>
                        <dt className="sr-only">Phone</dt>
                        <dd className="mono text-[13px] text-fg/85">{d.registrar.contactNumber}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              )}
            </div>
          )}

          <IpoDisclaimer fetchedAt={new Date().toISOString()} />
        </div>
      </section>
    </IpoAlertsProvider>
  );
}
