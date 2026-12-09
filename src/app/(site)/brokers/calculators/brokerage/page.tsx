import type { Metadata } from "next";
import { CalculatorPage } from "@/components/public/calculators/CalculatorPage";
import { BrokerageCalculator } from "@/components/public/calculators/BrokerageCalculator";
import { CALCULATORS } from "@/content/calculators";

const info = CALCULATORS[0];

export const metadata: Metadata = { title: info.title, description: info.short };

export default function Page() {
  return (
    <CalculatorPage info={info}>
      <BrokerageCalculator />
    </CalculatorPage>
  );
}
