"use client";

import dynamic from "next/dynamic";

/** The simulator keeps progress in localStorage, so it renders in the browser only. */
const TradingSimulator = dynamic(() => import("./TradingSimulator"), {
  ssr: false,
  loading: () => (
    <div className="panel flex h-[480px] items-center justify-center text-[14px] text-muted" role="status">
      Loading the simulator…
    </div>
  ),
});

export function SimulatorLoader() {
  return <TradingSimulator />;
}
