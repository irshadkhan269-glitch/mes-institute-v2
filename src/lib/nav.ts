export type NavLink = { label: string; href: string; description?: string };
export type NavItem = NavLink & { children?: NavLink[] };

/** Main navigation: Home · Courses · Trading Lab · Brokers · About (with Resources) · Student Login */
export const MAIN_NAV: NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "Courses",
    href: "/courses",
    children: [
      { label: "Courses & Bootcamps", href: "/courses", description: "The catalogue, with delivery mode and eligibility up front" },
      { label: "Live Classes & Events", href: "/live-classes", description: "Batches, schedules and live sessions" },
      { label: "Student Academy", href: "/student-academy", description: "Your learning dashboard, lessons and certificates" },
    ],
  },
  {
    label: "Trading Lab",
    href: "/trading-lab",
    children: [
      { label: "Trading Lab", href: "/trading-lab", description: "What the Lab is, why practice matters and where to start" },
      { label: "Trading Practice Lab", href: "/trading-lab/practice-lab", description: "Interactive chart, indicators and exercises on simulated data" },
      { label: "Practice Simulator", href: "/trading-lab/simulator", description: "Virtual orders, stops, position sizing and a trade journal" },
      { label: "TradeQuest", href: "/trading-lab/tradequest", description: "Paper trading game with practice money on NSE prices" },
      { label: "Who Wants to Be a Trader", href: "/trading-lab/who-wants-to-be-a-trader", description: "Quiz game on how markets work, played with virtual money" },
    ],
  },
  {
    label: "Brokers",
    href: "/brokers",
    children: [
      { label: "All Brokers", href: "/brokers", description: "The brokers MES Institute works with, and how to open a demat account" },
      { label: "Compare Brokers", href: "/brokers/compare", description: "Charges and facilities side by side" },
      { label: "Broker Finder", href: "/brokers/finder", description: "Ten questions to shortlist the broker that fits you" },
      { label: "Calculators", href: "/brokers/calculators", description: "Brokerage, MTF interest and Lumpsum & SIP calculators" },
      { label: "IPO Dashboard", href: "/ipo", description: "Open, upcoming, closed and listed IPOs in one place" },
    ],
  },
  {
    label: "About",
    href: "/about",
    children: [
      { label: "About MES Institute", href: "/about", description: "How and why we teach" },
      { label: "Learning Resources & Blog", href: "/resources", description: "Plain-language explainers on market concepts" },
      { label: "Student Stories & Reviews", href: "/stories", description: "Verified experiences from MES learners" },
      { label: "FAQs & Help Center", href: "/help", description: "Answers about courses, access and support" },
      { label: "Contact & Enquiry", href: "/contact", description: "Talk to our admissions team" },
      { label: "Legal & Policies", href: "/legal", description: "Terms, privacy, refunds and disclaimers" },
    ],
  },
];

export const FOOTER_NAV: { title: string; links: NavLink[] }[] = [
  {
    title: "Learn",
    links: [
      { label: "Courses & Bootcamps", href: "/courses" },
      { label: "30-Day Bootcamp", href: "/courses/30-day-bootcamp" },
      { label: "Live Classes & Events", href: "/live-classes" },
      { label: "Trading Lab", href: "/trading-lab" },
      { label: "Trading Practice Lab", href: "/trading-lab/practice-lab" },
      { label: "Practice Simulator", href: "/trading-lab/simulator" },
      { label: "TradeQuest", href: "/trading-lab/tradequest" },
      { label: "Who Wants to Be a Trader", href: "/trading-lab/who-wants-to-be-a-trader" },
      { label: "Broker Comparison", href: "/brokers" },
      { label: "Broker Finder", href: "/brokers/finder" },
      { label: "Calculators", href: "/brokers/calculators" },
      { label: "IPO Dashboard", href: "/ipo" },
    ],
  },
  {
    title: "Academy",
    links: [
      { label: "Student Academy", href: "/student-academy" },
      { label: "Student Login", href: "/login" },
      { label: "Create an account", href: "/register" },
      { label: "Verify a certificate", href: "/verify-certificate" },
    ],
  },
  {
    title: "Institute",
    links: [
      { label: "About MES Institute", href: "/about" },
      { label: "Learning Resources", href: "/resources" },
      { label: "Student Stories", href: "/stories" },
      { label: "FAQs & Help Center", href: "/help" },
      { label: "Contact & Enquiry", href: "/contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of Use", href: "/legal#terms" },
      { label: "Privacy Policy", href: "/legal#privacy" },
      { label: "Refund Policy", href: "/legal#refunds" },
      { label: "Education Disclaimer", href: "/legal#disclaimer" },
    ],
  },
];
