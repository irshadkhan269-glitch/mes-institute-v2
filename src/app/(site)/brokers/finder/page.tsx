import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";
import { BrokerFinder } from "@/components/public/brokers/BrokerFinder";
import { BrokerDisclosure } from "@/components/public/brokers/broker-ui";
import { requireUser } from "@/lib/auth";
import { listBrokers, showDraftFigures, toFinderBroker } from "@/lib/data/brokers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Broker Finder",
  description: "Answer ten short questions and see which of the brokers MES Institute works with fits the way you trade or invest.",
  robots: { index: false },
};

export default async function BrokerFinderPage() {
  // Signed-in accounts only: the answers are saved so the MES team can help with the account opening.
  await requireUser("/brokers/finder");
  const brokers = (await listBrokers()).map(toFinderBroker);

  return (
    <>
      <PageHero
        eyebrow="Broker Comparison · Broker Finder"
        title={
          <>
            Find your broker. <span className="text-muted">Ten quick questions.</span>
          </>
        }
        lede="Tell us how you trade or invest and we will shortlist the brokers that fit, ranked by how well they match your answers."
      />
      <section aria-label="Broker Finder" className="bg-bg py-12 md:py-16">
        <div className="container-x">
          <BrokerFinder brokers={brokers} draft={showDraftFigures()} />
          <BrokerDisclosure
            className="mt-8"
            extra="The shortlist is based only on your answers and the broker features listed on this site. It is not investment advice, and your answers are saved to your MES account so our team can assist you."
          />
        </div>
      </section>
    </>
  );
}
