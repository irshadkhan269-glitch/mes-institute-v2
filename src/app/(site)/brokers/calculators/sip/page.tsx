import type { Metadata } from "next";
import { CalculatorPage } from "@/components/public/calculators/CalculatorPage";
import { SipCalculator } from "@/components/public/calculators/SipCalculator";
import { CALCULATORS } from "@/content/calculators";

const info = CALCULATORS[2];

export const metadata: Metadata = { title: info.title, description: info.short };

export default function Page() {
  return (
    <CalculatorPage info={info}>
      <SipCalculator />
    </CalculatorPage>
  );
}
