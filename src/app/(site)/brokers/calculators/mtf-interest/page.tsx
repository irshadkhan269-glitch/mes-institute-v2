import type { Metadata } from "next";
import { CalculatorPage } from "@/components/public/calculators/CalculatorPage";
import { MtfCalculator } from "@/components/public/calculators/MtfCalculator";
import { CALCULATORS } from "@/content/calculators";

const info = CALCULATORS[1];

export const metadata: Metadata = { title: info.title, description: info.short };

export default function Page() {
  return (
    <CalculatorPage info={info}>
      <MtfCalculator />
    </CalculatorPage>
  );
}
