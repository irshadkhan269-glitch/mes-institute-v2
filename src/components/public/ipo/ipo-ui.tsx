import { Info } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

/** Shown on every IPO page: what this information is, and what it is not. */
export function IpoDisclaimer({ fetchedAt }: { fetchedAt?: string }) {
  return (
    <aside className="panel flex gap-3 p-5 text-[13.5px] leading-relaxed text-muted md:p-6" aria-label="About this information">
      <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
      <div className="space-y-2">
        <p>
          <span className="text-fg/90">For information and learning only.</span> MES Institute does not recommend applying for, or avoiding, any
          IPO, does not take IPO applications and is not a broker. Read the red herring prospectus (RHP) and check the details with your broker or
          the exchange before you decide.
        </p>
        <p>
          IPO data from Upstox{fetchedAt ? `, last refreshed ${formatDateTime(fetchedAt)} IST` : ""}. It refreshes about every 10 minutes and can
          differ from the exchange during the day.
        </p>
      </div>
    </aside>
  );
}

export function IpoUnavailable() {
  return (
    <div className="panel p-6 text-[14.5px] leading-relaxed text-muted md:p-8">
      IPO information isn&apos;t available right now. Please check back a little later.
    </div>
  );
}
