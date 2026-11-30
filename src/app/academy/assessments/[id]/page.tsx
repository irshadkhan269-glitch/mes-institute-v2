import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AcademyHeader } from "@/components/academy/ui";
import { QuizRunner, type QuizData } from "@/components/academy/QuizRunner";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Assessment" };

export default async function AssessmentPage({ params }: PageProps<"/academy/assessments/[id]">) {
  const { id } = await params;
  await requireStudent(`/academy/assessments/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("assessment_for_attempt", { p_assessment: id });
  if (error || !data) {
    return (
      <div className="space-y-8">
        <AcademyHeader eyebrow="Assessment" title="Not available" />
        <Alert tone="info">This assessment isn&apos;t available to you. <Link href="/academy/assessments" className="underline underline-offset-4">Back to assessments</Link></Alert>
      </div>
    );
  }
  const quiz = data as unknown as QuizData;
  quiz.questions = (quiz.questions ?? []).map((q) => ({ ...q, options: Array.isArray(q.options) ? q.options.map(String) : [] }));
  return (
    <div className="space-y-10">
      <AcademyHeader eyebrow={quiz.passed ? "Assessment · passed" : "Assessment"} title={quiz.title} lede={quiz.description ?? undefined} />
      <QuizRunner quiz={quiz} backHref="/academy/assessments" />
    </div>
  );
}
