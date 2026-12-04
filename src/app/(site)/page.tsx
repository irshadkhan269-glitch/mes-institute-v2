import { PlanHero } from "@/components/home/hero/PlanHero";
import { StackedExperienceSection } from "@/components/home/stacked/StackedExperienceSection";
import { ApproachSection, ClosingCta, FlagshipSection, TrustSection } from "@/components/home/HomeSections";
import { PatternLibrarySection } from "@/components/home/PatternLibrarySection";
import { TradeQuestSection } from "@/components/home/TradeQuestSection";
import { getCourseOutline, listCourses, listOpenCohorts, primaryPricing } from "@/lib/data/catalogue";
import { DELIVERY_LABEL } from "@/lib/utils";

// Catalogue-driven sections are statically rendered and refreshed every 5 minutes.
export const revalidate = 300;

export default async function HomePage() {
  const courses = await listCourses();
  const flagship = courses.find((c) => c.is_flagship) ?? courses[0] ?? null;
  const [outline, batches] = flagship
    ? await Promise.all([getCourseOutline(flagship.id), listOpenCohorts(flagship.id)])
    : [[], []];

  const bootcamp = flagship
    ? {
        title: flagship.title,
        deliveryLabel: flagship.delivery ? DELIVERY_LABEL[flagship.delivery] : null,
        durationLabel: flagship.duration_label,
        modules: outline.map((m) => m.title),
      }
    : null;

  return (
    <>
      <PlanHero />
      <StackedExperienceSection bootcamp={bootcamp} />
      <ApproachSection />
      <PatternLibrarySection />
      <TradeQuestSection />
      {flagship && (
        <FlagshipSection
          course={flagship}
          pricing={primaryPricing(flagship.course_pricing)}
          moduleCount={outline.length || flagship.course_modules.length}
          nextBatch={batches[0] ?? null}
        />
      )}
      <TrustSection />
      <ClosingCta />
    </>
  );
}
