import { ImageResponse } from "next/og";
import { generateSeries } from "@/components/home/hero/market-data";

export const alt = "MES Institute — Build Skills. Develop Discipline. Master Trading.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const series = generateSeries(28, 11);
  const lo = Math.min(...series.map((c) => c.l));
  const hi = Math.max(...series.map((c) => c.h));
  const y = (v: number) => 290 - ((v - lo) / (hi - lo)) * 230;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "linear-gradient(135deg, #1C1F26 0%, #171A20 45%, #0E1014 100%)",
          color: "#E7E9EC",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ position: "absolute", left: 640, top: 0, width: 560, height: 630, display: "flex" }}>
          {series.map((c, i) => {
            const top = y(Math.max(c.o, c.c));
            const bot = y(Math.min(c.o, c.c));
            return (
              <div key={i} style={{ position: "absolute", left: 20 + i * 19, top, width: 11, height: Math.max(bot - top, 3), borderRadius: 3, background: c.c >= c.o ? "#2FBF78" : "#F0565F", opacity: 0.35 + (i / series.length) * 0.65 }} />
            );
          })}
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 72, width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 22, letterSpacing: 6, color: "#9AA3AE" }}>
            <div style={{ width: 12, height: 12, borderRadius: 12, background: "#39E27A" }} />
            MES INSTITUTE
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 24, fontSize: 68, lineHeight: 1.02, letterSpacing: -2.5 }}>
            <span>Build Skills.</span>
            <span>Develop Discipline.</span>
            <span style={{ color: "#39E27A" }}>Master Trading.</span>
          </div>
          <div style={{ marginTop: 28, fontSize: 26, color: "#9AA3AE" }}>Stock market education · practical learning, market analysis, technology</div>
        </div>
      </div>
    ),
    size,
  );
}
