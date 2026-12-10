/** Typed content configuration for the homepage stacked-card experience. */
export type StackedVisual = "bootcamp" | "technical" | "live" | "lab" | "academy";

export type StackedCardConfig = {
  id: string;
  index: string;
  title: string;
  tag: string;
  headline: string;
  description: string;
  points: string[];
  cta: { label: string; href: string };
  visual: StackedVisual;
};

export const STACKED_CARDS: StackedCardConfig[] = [
  {
    id: "bootcamp",
    index: "01",
    title: "30-Day Practical Stock Market Bootcamp",
    tag: "Flagship programme",
    headline: "Your Market Learning Journey Starts Here.",
    description:
      "One structured month that takes you from how markets work to disciplined, practical chart observation — module by module, with live sessions and recorded lessons.",
    points: ["Structured modules", "Live + recorded", "Completion assessment"],
    cta: { label: "Explore Bootcamp", href: "/courses/30-day-bootcamp" },
    visual: "bootcamp",
  },
  {
    id: "technical-analysis",
    index: "02",
    title: "Technical Analysis",
    tag: "Core skill",
    headline: "Understand the Logic Behind Every Chart.",
    description:
      "Read structure before signals. Learn why price reacts at support and resistance, how trends form, and what volume confirms — then test the idea on the chart.",
    points: ["Trend structure", "Support & resistance", "Volume confirmation"],
    cta: { label: "Explore Technical Analysis", href: "/courses/30-day-bootcamp#curriculum" },
    visual: "technical",
  },
  {
    id: "live-learning",
    index: "03",
    title: "Live Learning",
    tag: "Interactive sessions",
    headline: "Learn Through Interactive Sessions.",
    description:
      "Scheduled classes with your batch: concepts explained on live charts, questions answered in the room, and every session on your class calendar.",
    points: ["Batch schedules", "Ask in real time", "Attendance tracked"],
    cta: { label: "View Live Classes", href: "/live-classes" },
    visual: "live",
  },
  {
    id: "practice-lab",
    index: "04",
    title: "Trading Practice Lab",
    tag: "Simulated practice",
    headline: "Practice Your Market Knowledge.",
    description:
      "A demonstration terminal on simulated data. Place practice orders, watch positions move and learn the mechanics — without risking a rupee or touching a real market.",
    points: ["Simulated data", "Practice orders", "Zero real trades"],
    cta: { label: "Explore Practice Lab", href: "/trading-lab/practice-lab" },
    visual: "lab",
  },
  {
    id: "academy",
    index: "05",
    title: "Student Academy",
    tag: "Your learning hub",
    headline: "Your Complete Learning Experience.",
    description:
      "Courses, progress, live classes, assessments and certificates in one dashboard — pick up any lesson exactly where you left it.",
    points: ["Resume any lesson", "Assessments", "MES certificates"],
    cta: { label: "Explore Academy", href: "/student-academy" },
    visual: "academy",
  },
];

/** Course data passed from the server so the bootcamp visual reflects the real catalogue. */
export type BootcampPreview = {
  title: string;
  deliveryLabel: string | null;
  durationLabel: string | null;
  modules: string[];
};
