/**
 * Learning Resources — original, plain-language explainers written for MES Institute.
 * Educational content only: no recommendations, no tips, no performance claims.
 */
export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "callout"; title: string; text: string };

export type Article = {
  slug: string;
  title: string;
  summary: string;
  category: "Chart reading" | "Technical analysis" | "Risk management" | "Market structure";
  readingMinutes: number;
  module: string;
  body: ArticleBlock[];
};

export const ARTICLES: Article[] = [
  {
    slug: "reading-a-candlestick",
    title: "Reading a candlestick: four prices, one story",
    summary:
      "Every candle on a chart compresses a period of trading into four numbers. Learn to read the body, the wicks and what they hint about who was in control.",
    category: "Chart reading",
    readingMinutes: 6,
    module: "Module 03 · Candlestick Reading",
    body: [
      {
        type: "p",
        text: "A candlestick chart is the most common way traders and analysts look at price. Each candle summarises one period — a minute, a day, a week — using four prices: where trading opened, the highest price reached, the lowest price reached, and where it closed. Those four numbers are often written as OHLC.",
      },
      { type: "h2", text: "The anatomy of a candle" },
      {
        type: "ul",
        items: [
          "The body is the rectangle between the open and the close. It shows how far price travelled from the start of the period to the end.",
          "The wicks (or shadows) are the thin lines above and below the body. The top of the upper wick is the high; the bottom of the lower wick is the low.",
          "The colour tells you direction. On most platforms a candle that closed above its open is drawn in green (or hollow), and one that closed below its open is drawn in red (or filled). Colours are a display setting, not a rule — always check the chart's legend.",
        ],
      },
      { type: "h2", text: "What the shape can suggest" },
      {
        type: "p",
        text: "A single candle is a small piece of evidence, not a verdict. Still, its proportions tell you something about the tug-of-war between buyers and sellers during that period.",
      },
      {
        type: "ul",
        items: [
          "A long body with short wicks: price moved steadily in one direction and stayed there by the close.",
          "A long upper wick: price was pushed higher during the period but could not hold those levels by the close.",
          "A long lower wick: price fell during the period but recovered much of the decline before the close.",
          "A very small body (a doji): the open and close were nearly the same — neither side gained much ground over the period.",
        ],
      },
      {
        type: "callout",
        title: "Context first",
        text: "The same candle can mean different things depending on where it appears — after a long rise, near a well-watched price level, or in the middle of a quiet range. In the bootcamp we always read candles together with trend and key levels, never in isolation.",
      },
      { type: "h2", text: "Timeframes change the picture" },
      {
        type: "p",
        text: "A daily candle that looks calm can contain a very volatile hour inside it. Switching timeframes is like zooming a map: the broad route stays the same, but the detail changes. A useful habit is to note the timeframe before you describe any pattern.",
      },
      { type: "h2", text: "Practice prompt" },
      {
        type: "ol",
        items: [
          "Open the Trading Practice Lab and pick any five consecutive candles on the simulated chart.",
          "For each one, write down the open, high, low and close from the readout.",
          "Describe each candle in one sentence without using pattern names — just what price did.",
        ],
      },
    ],
  },
  {
    slug: "support-and-resistance-explained",
    title: "Support and resistance, explained without the jargon",
    summary:
      "Why price often reacts near levels it has visited before, how to mark those zones, and why a level is a zone of interest rather than a guarantee.",
    category: "Technical analysis",
    readingMinutes: 7,
    module: "Module 04 · Technical Analysis",
    body: [
      {
        type: "p",
        text: "Look at almost any chart and you will see price pausing, turning or speeding up near certain levels again and again. Analysts call a level where falling price has tended to stop support, and a level where rising price has tended to stall resistance.",
      },
      { type: "h2", text: "Why levels can matter" },
      {
        type: "p",
        text: "Markets have memory because people do. Participants remember where they bought, where they sold and where they hesitated. Orders tend to cluster around round numbers, previous highs and lows, and areas where a lot of trading happened before. When price returns to those areas, that cluster of decisions can show up as a reaction.",
      },
      { type: "h2", text: "Zones, not lines" },
      {
        type: "p",
        text: "Beginners often draw a single thin line and expect price to respect it to the paisa. In practice, reactions happen across a band. Marking a zone — for example, from the lowest close to the lowest wick of a cluster of candles — usually describes real behaviour better.",
      },
      { type: "h2", text: "How to mark a level" },
      {
        type: "ol",
        items: [
          "Start on a higher timeframe so you see the major turning points first.",
          "Find at least two clear reactions near the same area. One touch is an observation; repeated touches are a pattern worth noting.",
          "Draw a zone around the bodies and wicks of those reactions.",
          "Write down why the level matters (previous swing high, consolidation area, round number). If you can't say why, it may not be a level.",
        ],
      },
      { type: "h2", text: "When roles flip" },
      {
        type: "p",
        text: "When price moves decisively through resistance and later returns to it, that old resistance sometimes behaves like support — and vice versa. This is often called a breakout and retest. It is a frequently discussed idea, and also a frequently failed one, which is exactly why we study it with many examples instead of a single perfect chart.",
      },
      {
        type: "callout",
        title: "A level is a question, not an answer",
        text: "Support and resistance tell you where to pay attention. They do not tell you what will happen next. Every decision still needs a plan for being wrong — which is the subject of risk management.",
      },
    ],
  },
  {
    slug: "position-sizing-and-the-one-percent-idea",
    title: "Position sizing and the “1% idea”",
    summary:
      "An introduction to how traders think about risk per decision, why sizing matters more than any single entry, and how the arithmetic of losses works.",
    category: "Risk management",
    readingMinutes: 8,
    module: "Module 06 · Risk Management",
    body: [
      {
        type: "p",
        text: "Most beginners spend their time asking where to enter. Experienced practitioners spend at least as much time asking how much to risk. Position sizing is the part of a plan that decides how large a position is, given how much you are prepared to lose if the idea turns out to be wrong.",
      },
      { type: "h2", text: "Risk per decision" },
      {
        type: "p",
        text: "A common teaching framework expresses risk as a small, fixed percentage of the capital set aside for trading — figures such as 1% are often used in textbooks as an example. The point is not the exact number; it is the discipline of deciding the maximum loss before the position exists.",
      },
      { type: "h3", text: "The arithmetic, step by step" },
      {
        type: "ol",
        items: [
          "Decide the capital you are using for the exercise — say ₹1,00,000 in a practice account.",
          "Decide the maximum you would accept losing on one idea — in the 1% example, ₹1,000.",
          "Decide where the idea is proven wrong (your stop level). Suppose that is ₹20 below your planned entry.",
          "Divide the risk amount by the risk per share: ₹1,000 ÷ ₹20 = 50 shares.",
        ],
      },
      {
        type: "p",
        text: "Notice that the stop level comes from the chart, and the position size comes from the arithmetic. You do not move the stop to fit a bigger position.",
      },
      { type: "h2", text: "Why losses compound against you" },
      {
        type: "p",
        text: "Losses and recoveries are not symmetrical. A 10% drawdown needs about an 11% gain to get back to where you started; a 50% drawdown needs a 100% gain. Keeping individual losses small is what keeps the recovery maths manageable.",
      },
      {
        type: "callout",
        title: "Education only",
        text: "The figures above are a worked example for learning the arithmetic. They are not a recommendation of any percentage, instrument or strategy. Your circumstances, costs, taxes and risk tolerance are your own, and real markets can gap past a stop level.",
      },
      { type: "h2", text: "Risk to reward" },
      {
        type: "p",
        text: "Once risk is defined, you can compare it with the distance to a realistic target. If an idea risks ₹20 per share and the nearest logical target is ₹50 away, the planned risk-to-reward is 1 : 2.5. Planning this before entry helps you avoid ideas where the potential outcome doesn't justify the risk.",
      },
    ],
  },
  {
    slug: "trend-structure-higher-highs-higher-lows",
    title: "Trend structure: higher highs and higher lows",
    summary:
      "A simple, repeatable way to describe whether a market is trending up, trending down or moving sideways — using nothing but swing points.",
    category: "Market structure",
    readingMinutes: 5,
    module: "Module 04 · Technical Analysis",
    body: [
      {
        type: "p",
        text: "“The trend is up” is one of the most used — and least defined — phrases in market commentary. Structure gives it a definition you can check on any chart.",
      },
      { type: "h2", text: "Swing highs and swing lows" },
      {
        type: "p",
        text: "A swing high is a peak with lower prices on both sides; a swing low is a trough with higher prices on both sides. Join the swings together and the chart becomes a zig-zag that is much easier to describe than individual candles.",
      },
      { type: "h2", text: "Three states" },
      {
        type: "ul",
        items: [
          "Uptrend: each swing high is above the previous one (higher highs) and each swing low is above the previous one (higher lows).",
          "Downtrend: lower highs and lower lows.",
          "Range: swings overlap without making consistent progress in either direction.",
        ],
      },
      { type: "h2", text: "When structure changes" },
      {
        type: "p",
        text: "An uptrend is said to be in question when price makes a lower low — it breaks below the most recent swing low. That doesn't automatically mean a downtrend has begun; it means the definition of an uptrend is no longer being met, and the analyst should reassess.",
      },
      {
        type: "callout",
        title: "Try it in the Lab",
        text: "Turn on the Higher Highs pattern guide in the Trading Practice Lab. The simulated chart highlights the swing points so you can check each one against the definition above.",
      },
      { type: "h2", text: "Common mistakes" },
      {
        type: "ul",
        items: [
          "Mixing timeframes: a downtrend on a 15-minute chart can sit inside an uptrend on a daily chart.",
          "Counting every small wiggle as a swing. Decide in advance how significant a swing must be.",
          "Treating structure as a prediction. It describes what has happened, which is the starting point for a plan — not a forecast.",
        ],
      },
    ],
  },
];

export function getArticle(slug: string) {
  return ARTICLES.find((a) => a.slug === slug) ?? null;
}
