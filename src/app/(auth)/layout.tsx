import Link from "next/link";
import { Logo } from "@/components/site/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="relative flex min-h-dvh flex-col overflow-hidden bg-bg-deep">
      <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_10%,transparent_65%)]" />
      <div aria-hidden className="pointer-events-none absolute -top-48 left-1/2 h-96 w-[56rem] -translate-x-1/2 rounded-full bg-accent/[0.08] blur-3xl" />
      <header className="container-x relative flex h-20 items-center justify-between">
        <Logo />
        <Link href="/" className="text-[13.5px] text-muted transition-colors hover:text-fg">
          ← Back to site
        </Link>
      </header>
      <div className="container-x relative flex flex-1 items-start justify-center pb-16 pt-6 md:items-center md:pt-0">
        <div className="w-full max-w-[460px]">{children}</div>
      </div>
      <footer className="container-x relative pb-8 text-center text-[12px] text-muted">
        Education only — MES Institute does not provide investment advice.{" "}
        <Link href="/legal" className="underline underline-offset-4 hover:text-fg">
          Terms &amp; privacy
        </Link>
      </footer>
    </main>
  );
}
