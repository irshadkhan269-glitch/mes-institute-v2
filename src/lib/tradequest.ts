/**
 * TradeQuest is a separate web app (its own code, design and deployment) that the MES site embeds in the
 * Trading Lab. It is planned to become a standalone app; when its address changes, update it here and in the
 * `frame-src` list in next.config.ts.
 */
export const TRADEQUEST_APP_URL = "https://tradequest-seven.vercel.app/app";

/** Where the app lives on this site. */
export const TRADEQUEST_PATH = "/trading-lab/tradequest";
