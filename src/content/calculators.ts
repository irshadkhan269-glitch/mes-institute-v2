export type CalculatorInfo = { slug: string; href: string; title: string; short: string; lede: string };

export const CALCULATORS: CalculatorInfo[] = [
  {
    slug: "brokerage",
    href: "/brokers/calculators/brokerage",
    title: "Brokerage Calculator",
    short: "Brokerage, STT, GST, stamp duty and exchange charges on a trade, and what is left after them.",
    lede: "Enter a trade and your broker's fee to see every charge on it, your net profit or loss, and the move you need to break even.",
  },
  {
    slug: "mtf-interest",
    href: "/brokers/calculators/mtf-interest",
    title: "MTF Interest Calculator",
    short: "What it costs to hold shares bought with Margin Trading Facility funding.",
    lede: "Work out how much the broker funds on an MTF position and the interest you pay for the days you hold it.",
  },
  {
    slug: "sip",
    href: "/brokers/calculators/sip",
    title: "Lumpsum & SIP Calculator",
    short: "How a monthly SIP or a one-time investment could grow at a return you assume.",
    lede: "See how a monthly SIP or a one-time investment grows over time at a yearly return you choose.",
  },
];
