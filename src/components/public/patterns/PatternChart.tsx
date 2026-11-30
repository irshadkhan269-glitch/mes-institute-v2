import type { Annotation, ChartPattern, Tone } from "@/content/chart-patterns";
import { buildBars, lineAt, priceDomain, type PatternBar } from "./build-bars";
import { finalFrame, type Frame } from "./timeline";

const TONE: Record<Tone, string> = { accent: "var(--brand)", info: "var(--buy)", neutral: "var(--fg)", danger: "var(--loss)" };
const BG = "var(--bg-deep)";

type Props = {
  pattern: ChartPattern;
  bars: PatternBar[];
  domain: [number, number];
  frame: Frame;
  width: number;
  height: number;
  variant?: "full" | "thumb";
  /** Poster state: draw the finished chart faintly behind the play button. */
  dim?: boolean;
  /** Show the glowing "playhead" on the newest candle. */
  live?: boolean;
  /** Keep the bottom of the picture clear for overlaid captions. */
  captionSpace?: boolean;
};

function niceTicks(lo: number, hi: number, count: number): number[] {
  const raw = (hi - lo) / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(Number(v.toFixed(6)));
  return out;
}

/**
 * Pure SVG renderer for a pattern lesson frame. No hooks, so it renders on the server for thumbnails and
 * on the client for every frame of the lesson player.
 */
export function PatternChart({ pattern, bars, domain, frame, width, height, variant = "full", dim = false, live = false, captionSpace = true }: Props) {
  const thumb = variant === "thumb";
  const compact = !thumb && width < 560;
  const padL = thumb ? 6 : compact ? 8 : 16;
  const padR = thumb ? 6 : compact ? 40 : 58;
  const padT = thumb ? 10 : compact ? (captionSpace ? 58 : 44) : 70;
  const volH = thumb ? 0 : Math.round(height * (compact ? 0.1 : 0.12));
  const reserve = captionSpace ? (compact ? 52 : 60) : 8;
  const padB = thumb ? 10 : reserve + 6 + volH;
  const plotW = width - padL - padR;
  const plotBottom = height - padB;
  const barW = plotW / pattern.bars;
  const [lo, hi] = domain;
  const x = (i: number) => padL + (i + 0.5) * barW;
  const y = (p: number) => padT + ((hi - p) / (hi - lo)) * (plotBottom - padT);
  const fs = compact ? 10 : 11.5;

  const shown = Math.min(bars.length, Math.floor(frame.visibleBars));
  const frac = frame.visibleBars - shown;
  const visible = bars.slice(0, Math.min(bars.length, shown + (frac > 0.02 ? 1 : 0)));
  const maxV = Math.max(...bars.map((b) => b.v));
  const step = pattern.steps[frame.step];
  const ann = pattern.annotations;
  const p = (a: Annotation) => frame.annotations[a.id] ?? 0;
  const halo = { paintOrder: "stroke" as const, stroke: BG, strokeWidth: 4, strokeLinejoin: "round" as const };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={thumb ? undefined : height}
      className="block select-none"
      aria-hidden
      preserveAspectRatio="xMidYMid meet"
    >
      <g opacity={dim ? 0.32 : 1}>
        {/* grid + axis */}
        {!thumb &&
          niceTicks(lo, hi, compact ? 4 : 5).map((v) => (
            <g key={v}>
              <line x1={padL} x2={width - padR} y1={y(v)} y2={y(v)} stroke="color-mix(in srgb, var(--fg) 5.5%, transparent)" />
              <text x={width - padR + 8} y={y(v) + 3.5} fill="var(--faint)" fontSize={compact ? 9 : 10} className="mono">
                {v.toFixed(v % 1 ? 1 : 0)}
              </text>
            </g>
          ))}
        {!thumb && (
          <text
            x={padL + plotW / 2}
            y={padT + (plotBottom - padT) / 2 + 12}
            textAnchor="middle"
            fill="color-mix(in srgb, var(--fg) 3%, transparent)"
            fontSize={compact ? 26 : 50}
            fontWeight="600"
            letterSpacing="-0.04em"
          >
            SIMULATED DATA
          </text>
        )}

        {/* zones */}
        {ann.map((a) => {
          if (a.kind !== "zone" || p(a) <= 0) return null;
          const x0 = x(a.range[0]) - barW / 2;
          const w = (a.range[1] - a.range[0] + 1) * barW;
          const color = a.tone === "neutral" ? "color-mix(in srgb, var(--fg) 3.5%, transparent)" : `${TONE[a.tone]}12`;
          return (
            <g key={a.id} opacity={p(a)}>
              <rect x={x0} y={padT - (thumb ? 4 : 14)} width={w} height={plotBottom - padT + (thumb ? 8 : 22)} fill={color} rx={thumb ? 3 : 8} />
              {!thumb && (
                <text x={x0 + 8} y={padT + 2} fill={a.tone === "neutral" ? "var(--muted)" : TONE[a.tone]} fontSize={fs - 1} className="mono" letterSpacing="0.12em">
                  {a.label.toUpperCase()}
                </text>
              )}
            </g>
          );
        })}

        {/* step spotlight */}
        {step.focus && frame.focus > 0 && (
          <rect
            x={x(step.focus[0]) - barW / 2}
            y={padT - 14}
            width={(step.focus[1] - step.focus[0] + 1) * barW}
            height={plotBottom - padT + 22}
            rx="10"
            fill="color-mix(in srgb, var(--accent) 5%, transparent)"
            stroke="color-mix(in srgb, var(--accent) 45%, transparent)"
            strokeDasharray="4 5"
            opacity={frame.focus}
          />
        )}

        {/* volume */}
        {!thumb &&
          visible.map((b) => {
            const h = (b.v / maxV) * (volH - 4);
            const o = b.i === shown ? frac : 1;
            return (
              <rect
                key={`v${b.i}`}
                x={x(b.i) - Math.max(1, barW * 0.3)}
                y={height - reserve - h}
                width={Math.max(1.5, barW * 0.6)}
                height={h}
                fill={b.c >= b.o ? "color-mix(in srgb, var(--profit) 30%, transparent)" : "color-mix(in srgb, var(--loss) 26%, transparent)"}
                opacity={o}
              />
            );
          })}

        {/* candles */}
        {visible.map((b) => {
          const up = b.c >= b.o;
          const top = y(Math.max(b.o, b.c));
          const bh = Math.max(1.2, Math.abs(y(b.o) - y(b.c)));
          const bw = Math.max(1.6, barW * 0.62);
          return (
            <g key={b.i} opacity={b.i === shown ? frac : 1}>
              <line x1={x(b.i)} x2={x(b.i)} y1={y(b.h)} y2={y(b.l)} stroke={up ? "var(--profit)" : "var(--loss)"} strokeOpacity="0.85" strokeWidth={thumb ? 0.8 : 1} />
              <rect
                x={x(b.i) - bw / 2}
                y={top}
                width={bw}
                height={bh}
                rx={Math.min(1.5, bw / 4)}
                fill={up ? "var(--profit)" : "var(--loss)"}
                stroke="none"
                strokeOpacity="0.6"
                strokeWidth={thumb ? 0.6 : 1}
              />
            </g>
          );
        })}

        {/* lines */}
        {ann.map((a) => {
          if (a.kind !== "line" || p(a) <= 0) return null;
          const endI = a.extendTo ?? a.to[0];
          const x1 = x(a.from[0]);
          const y1 = y(a.from[1]);
          const x2f = x(endI);
          const y2f = y(lineAt(a.from, a.to, endI));
          const t = p(a);
          const x2 = x1 + (x2f - x1) * t;
          const y2 = y1 + (y2f - y1) * t;
          const color = TONE[a.tone];
          return (
            <g key={a.id}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={color}
                strokeWidth={thumb ? (a.thick ? 2 : 1.1) : a.thick ? 3 : 1.6}
                strokeOpacity={a.dashed ? 0.75 : 0.95}
                strokeDasharray={a.dashed ? (thumb ? "3 3" : "6 6") : undefined}
                strokeLinecap="round"
              />
              {!thumb && a.label && t > 0.7 && (
                <text
                  x={x2f}
                  y={y2f - 9}
                  textAnchor="end"
                  fill={color}
                  fontSize={fs - 0.5}
                  className="mono"
                  letterSpacing="0.1em"
                  opacity={(t - 0.7) / 0.3}
                  {...halo}
                >
                  {a.label.toUpperCase()}
                </text>
              )}
            </g>
          );
        })}

        {/* measured moves */}
        {ann.map((a) => {
          if (a.kind !== "measure" || p(a) <= 0) return null;
          const t = p(a);
          const color = TONE[a.tone];
          const xm = x(a.at);
          const y0 = y(a.from);
          const y1 = y(a.from + (a.to - a.from) * t);
          const dir = a.to > a.from ? -1 : 1;
          const tick = thumb ? 4 : 7;
          return (
            <g key={a.id}>
              <line x1={xm - tick} x2={xm + tick} y1={y0} y2={y0} stroke={color} strokeWidth={thumb ? 1 : 1.5} />
              <line x1={xm} x2={xm} y1={y0} y2={y1} stroke={color} strokeWidth={thumb ? 1 : 1.5} strokeDasharray={thumb ? undefined : "2 4"} />
              {t > 0.95 && (
                <>
                  <line x1={xm - tick} x2={xm + tick} y1={y1} y2={y1} stroke={color} strokeWidth={thumb ? 1 : 1.5} />
                  <path d={`M${xm - (thumb ? 3 : 5)} ${y1 - dir * (thumb ? 5 : 8)} L${xm} ${y1} L${xm + (thumb ? 3 : 5)} ${y1 - dir * (thumb ? 5 : 8)}`} fill="none" stroke={color} strokeWidth={thumb ? 1 : 1.5} />
                </>
              )}
              {!thumb && t > 0.6 && (
                <text
                  x={xm + 12}
                  y={(y0 + y(a.to)) / 2 + 4}
                  fill={color}
                  fontSize={fs - 0.5}
                  className="mono"
                  letterSpacing="0.08em"
                  opacity={(t - 0.6) / 0.4}
                  {...halo}
                >
                  {a.label.toUpperCase()}
                </text>
              )}
            </g>
          );
        })}

        {/* markers */}
        {ann.map((a) => {
          if (a.kind !== "marker" || p(a) <= 0) return null;
          const t = p(a);
          const color = TONE[a.tone];
          const cx = x(a.at[0]);
          const cy = y(a.at[1]);
          const below = a.tone === "danger";
          return (
            <g key={a.id} opacity={t}>
              <circle cx={cx} cy={cy} r={(thumb ? 5 : 11) * (1.6 - 0.6 * t)} fill={color} opacity={0.14} />
              <circle cx={cx} cy={cy} r={thumb ? 2.2 : 4.5} fill={BG} stroke={color} strokeWidth={thumb ? 1.2 : 2} />
              {!thumb && (
                <text x={cx + 12} y={below ? cy + 20 : cy - 12} fill={color} fontSize={fs} className="mono" letterSpacing="0.1em" {...halo}>
                  {a.label.toUpperCase()}
                </text>
              )}
            </g>
          );
        })}

        {/* labels */}
        {!thumb &&
          ann.map((a) => {
            if (a.kind !== "label" || p(a) <= 0) return null;
            const t = p(a);
            const b = bars[a.at];
            const above = a.place === "above";
            const tipY = above ? y(b.h) - 4 : y(b.l) + 4;
            const boxH = compact ? 20 : 24;
            const boxW = a.text.length * (compact ? 6.1 : 7) + (compact ? 14 : 20);
            const gap = compact ? 10 : 14;
            const by = above ? tipY - gap - boxH : tipY + gap;
            const bx = Math.min(Math.max(x(a.at) - boxW / 2, padL), width - padR - boxW);
            return (
              <g key={a.id} opacity={t} transform={`translate(0 ${(1 - t) * (above ? 6 : -6)})`}>
                <line x1={x(a.at)} x2={x(a.at)} y1={tipY} y2={above ? by + boxH : by} stroke="var(--fg)" strokeOpacity="0.35" />
                <rect x={bx} y={by} width={boxW} height={boxH} rx={boxH / 2} fill="color-mix(in srgb, var(--card) 92%, transparent)" stroke="color-mix(in srgb, var(--fg) 18%, transparent)" />
                <text x={bx + boxW / 2} y={by + boxH / 2 + (compact ? 3.5 : 4)} textAnchor="middle" fill="var(--fg)" fontSize={compact ? 10.5 : 12}>
                  {a.text}
                </text>
              </g>
            );
          })}

        {/* playhead */}
        {live && visible.length > 0 && (
          <g>
            <circle cx={x(visible[visible.length - 1].i)} cy={y(visible[visible.length - 1].c)} r="10" fill="var(--brand)" opacity="0.14" />
            <circle cx={x(visible[visible.length - 1].i)} cy={y(visible[visible.length - 1].c)} r="3" fill="var(--brand)" />
          </g>
        )}
      </g>
    </svg>
  );
}

/** Static finished-chart thumbnail for cards (server-renderable). */
export function PatternThumb({ pattern }: { pattern: ChartPattern }) {
  const bars = buildBars(pattern);
  return (
    <PatternChart pattern={pattern} bars={bars} domain={priceDomain(pattern, bars)} frame={finalFrame(pattern)} width={320} height={180} variant="thumb" />
  );
}
