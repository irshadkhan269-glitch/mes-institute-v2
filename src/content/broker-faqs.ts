export type BrokerFaq = { q: string; a: string };

/** General questions shown on the Broker Comparison page. */
export const BROKER_FAQS: BrokerFaq[] = [
  {
    q: "What is a demat account and why do I need one?",
    a: "A demat account holds your shares and other securities in electronic form. You need one, together with a trading account, to buy and sell on NSE and BSE. A broker opens both for you in a single application.",
  },
  {
    q: "How do I open a demat account from this site?",
    a: "Log in or create a free MES account, then tap Open Demat next to the broker you prefer. You are taken to that broker's own site or app, where you complete the application and KYC. An MES team member may call you to help you finish it.",
  },
  {
    q: "Does MES Institute charge anything for this?",
    a: "No. MES Institute does not charge you for comparing brokers or for opening an account through these links. The broker's own charges, such as brokerage and account maintenance, still apply.",
  },
  {
    q: "What documents are usually needed?",
    a: "Brokers generally ask for your PAN, Aadhaar linked to your mobile number, bank account details, a signature and a selfie. For futures and options they also ask for proof of income. The exact list is shown on the broker's application.",
  },
  {
    q: "Where do the charges shown here come from?",
    a: "From each broker's own published pricing pages. Charges can change and can depend on the plan you choose, so always confirm them on the broker's site before you open an account.",
  },
  {
    q: "What is the difference between brokerage and other charges?",
    a: "Brokerage is the broker's fee for executing your order. On top of it every trade carries statutory and exchange charges such as STT, exchange transaction charges, SEBI fees, stamp duty and GST, which are the same whichever broker you use. Our Brokerage Calculator shows them all.",
  },
  {
    q: "Can I have accounts with more than one broker?",
    a: "Yes. You can hold demat accounts with several brokers at the same time, each linked to your PAN.",
  },
  {
    q: "How does the Broker Finder choose a broker for me?",
    a: "It asks ten questions about how you trade or invest and ranks the listed brokers by how many of the features you asked for each one offers. It is a shortlist to start from, not investment advice.",
  },
];

/** Questions shown on each broker's own page. */
export function brokerPageFaqs(name: string): BrokerFaq[] {
  return [
    {
      q: `How do I open a demat account with ${name}?`,
      a: `Log in to your MES account and tap Open Demat on this page. You continue on ${name}'s own site or app, where you fill in the application and complete KYC.`,
    },
    {
      q: `Where can I confirm ${name}'s latest charges?`,
      a: `On ${name}'s official pricing page, linked on this page. Charges can change and can depend on the plan you choose.`,
    },
    {
      q: `Does MES Institute charge me for opening a ${name} account?`,
      a: `No. MES Institute does not charge you. MES Institute is a partner of ${name} and may earn from accounts opened through this link.`,
    },
    {
      q: "Will someone help me if I get stuck?",
      a: "Yes. After you tap Open Demat, an MES team member may call you on your registered number to help you complete the application.",
    },
  ];
}
