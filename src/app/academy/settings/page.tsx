import type { Metadata } from "next";
import { requireStudent } from "@/lib/auth";
import { AcademyHeader } from "@/components/academy/ui";
import { ChangePasswordForm } from "@/components/academy/AccountForms";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const access = await requireStudent("/academy/settings");
  return (
    <div className="space-y-12">
      <AcademyHeader eyebrow="Account" title="Settings" lede={access.email ? `Signed in as ${access.email}` : undefined} />
      <section aria-labelledby="pw" className="space-y-5">
        <h2 id="pw" className="font-display text-[20px] tracking-[-0.02em]">Change password</h2>
        <ChangePasswordForm />
      </section>
      <section aria-labelledby="sessions" className="space-y-4 border-t border-line pt-10">
        <h2 id="sessions" className="font-display text-[20px] tracking-[-0.02em]">Sessions</h2>
        <p className="max-w-xl text-[14px] leading-relaxed text-muted">Signed in on a shared or lost device? Sign out everywhere to end every session on all devices.</p>
        <div className="flex flex-wrap gap-2">
          <form action="/auth/signout" method="post"><Button type="submit" variant="secondary">Sign out</Button></form>
          <form action="/auth/signout" method="post"><input type="hidden" name="scope" value="global" /><Button type="submit" variant="outline">Sign out everywhere</Button></form>
        </div>
      </section>
      <section aria-labelledby="data" className="space-y-3 border-t border-line pt-10">
        <h2 id="data" className="font-display text-[20px] tracking-[-0.02em]">Your data</h2>
        <p className="max-w-xl text-[14px] leading-relaxed text-muted">To request a copy of your data or account deletion, contact our team through the <a href="/contact" className="text-fg underline underline-offset-4">Contact page</a>. See the <a href="/legal#privacy" className="text-fg underline underline-offset-4">Privacy Policy</a>.</p>
      </section>
    </div>
  );
}
