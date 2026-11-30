import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Analytics } from "@/components/site/Analytics";
import { ThemeScript } from "@/components/site/ThemeScript";
import { isPrimarySite, publicEnv } from "@/lib/env";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
  title: {
    default: "MES Institute — Stock Market Education",
    template: "%s · MES Institute",
  },
  description:
    "MES Institute is a technology-driven stock market education institute. Practical learning, market analysis and hands-on practice — from beginner to advanced.",
  applicationName: "MES Institute",
  openGraph: {
    type: "website",
    siteName: "MES Institute",
    title: "MES Institute — Build Skills. Develop Discipline. Master Trading.",
    description:
      "A new standard in stock market education through practical learning, market analysis and technology.",
  },
  twitter: { card: "summary_large_image" },
  // Indexable only on mesinstitute.com, so the vercel.app address never competes with the real domain.
  robots: isPrimarySite() ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EEF0F3" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1014" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-IN"
      // data-theme is set before paint by the boot script below, so the server HTML can't know it.
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} antialiased`}
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-dvh bg-bg-deep text-fg">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink"
        >
          Skip to content
        </a>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
