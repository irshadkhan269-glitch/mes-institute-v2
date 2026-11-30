import { buildSetup, FORWARD_COUNT, HISTORY_COUNT } from "./trade-plan-data";

/**
 * Static fallback for devices without WebGL: the same trade plan drawn in SVG (history, entry,
 * reward and risk zones, the candles that reached the target), so the hero never looks empty.
 */
export function HeroFallback() {
  const s = buildSetup(11, "target");
  const all = [...s.history, ...s.forward];
  const W = 1200;
  const H = 700;
  const lo = s.stop - 1.6;
  const hi = s.target + 0.9;
  const y = (v: number) => H - 90 - ((v - lo) / (hi - lo)) * (H - 210);
  const step = 19;
  const x0 = 640;
  const x = (i: number) => x0 + i * step;
  const zoneX0 = x(HISTORY_COUNT) - 9;
  const zoneX1 = x(HISTORY_COUNT + FORWARD_COUNT) + 14;
  const label = (text: string, yy: number, color: string) => (
    <text x={zoneX1 + 14} y={yy + 4} fill={color} fontSize="12" letterSpacing="1.5" style={{ fontFamily: "var(--font-jetbrains-mono), ui-monospace, monospace" }}>
      {text}
    </text>
  );
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <pattern id="fb-grid" width="48" height="48" patternUnits="userSpaceOnUse">
          <path d="M48 0H0V48" fill="none" stroke="color-mix(in srgb, var(--accent) 7%, transparent)" strokeWidth="1" />
        </pattern>
        <radialGradient id="fb-fade" cx="70%" cy="50%" r="60%">
          <stop offset="0" stopColor="var(--card)" />
          <stop offset="1" stopColor="var(--bg-deep)" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#fb-fade)" />
      <rect width={W} height={H} fill="url(#fb-grid)" />
      <rect x={zoneX0} y={y(s.target)} width={zoneX1 - zoneX0} height={y(s.entry) - y(s.target)} fill="color-mix(in srgb, var(--accent) 12%, transparent)" />
      <rect x={zoneX0} y={y(s.entry)} width={zoneX1 - zoneX0} height={y(s.stop) - y(s.entry)} fill="color-mix(in srgb, var(--loss) 12%, transparent)" />
      <line x1={zoneX0} x2={zoneX1} y1={y(s.target)} y2={y(s.target)} stroke="var(--brand)" strokeWidth="1.5" />
      <line x1={zoneX0} x2={zoneX1} y1={y(s.entry)} y2={y(s.entry)} stroke="var(--fg)" strokeWidth="1.2" />
      <line x1={zoneX0} x2={zoneX1} y1={y(s.stop)} y2={y(s.stop)} stroke="var(--loss)" strokeWidth="1.5" />
      {label("TARGET · 2R", y(s.target), "var(--brand)")}
      {label("ENTRY", y(s.entry), "var(--fg)")}
      {label("STOP-LOSS · 1R", y(s.stop), "var(--loss)")}
      {all.map((c, i) => {
        const up = c.c >= c.o;
        const top = y(Math.max(c.o, c.c));
        const bot = y(Math.min(c.o, c.c));
        return (
          <g key={i} opacity={i < HISTORY_COUNT ? 0.55 + (i / HISTORY_COUNT) * 0.45 : 1}>
            <line x1={x(i) + 5} x2={x(i) + 5} y1={y(c.h)} y2={y(c.l)} stroke="var(--muted)" strokeWidth="1.2" />
            <rect x={x(i)} y={top} width="10" height={Math.max(bot - top, 2)} rx="1.5" fill={up ? "var(--profit)" : "var(--loss)"} />
          </g>
        );
      })}
    </svg>
  );
}
