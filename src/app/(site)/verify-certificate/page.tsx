import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";
import { CertificateVerifier } from "@/components/public/CertificateVerifier";

export const metadata: Metadata = {
  title: "Verify a certificate",
  description: "Check that an MES Institute certificate of completion is genuine using its certificate number.",
};

export default async function VerifyCertificatePage(props: PageProps<"/verify-certificate">) {
  const sp = await props.searchParams;
  const initial = typeof sp.no === "string" ? sp.no.slice(0, 40) : undefined;
  return (
    <>
      <PageHero
        eyebrow="Certificate verification"
        title={
          <>
            Verify an MES Institute <span className="text-muted">certificate.</span>
          </>
        }
        lede="Every certificate carries a unique number. Enter it below to confirm who it was issued to, for which course, and when."
      />
      <section className="bg-bg-deep py-16 md:py-24">
        <div className="container-x max-w-3xl">
          <CertificateVerifier initial={initial} />
        </div>
      </section>
    </>
  );
}
