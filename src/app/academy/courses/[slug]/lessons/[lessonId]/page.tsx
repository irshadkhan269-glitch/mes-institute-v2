import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, MonitorPlay } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CompleteButton } from "@/components/academy/ActionButtons";
import { LessonPlayer } from "@/components/academy/LessonPlayer";
import { signedEmbed } from "@/lib/integrations/video/bunny";

export const metadata: Metadata = { title: "Lesson" };

/** Renders lesson text safely: paragraphs, "## " headings and "- " bullet lists. No raw HTML. */
function LessonBody({ body }: { body: string }) {
  const blocks = body.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="prose-mes">
      {blocks.map((b, i) => {
        if (b.startsWith("## ")) return <h2 key={i}>{b.slice(3)}</h2>;
        if (b.startsWith("### ")) return <h3 key={i}>{b.slice(4)}</h3>;
        const lines = b.split("\n");
        if (lines.every((l) => /^[-*] /.test(l))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>;
        return <p key={i}>{lines.map((l, j) => <span key={j}>{l}{j < lines.length - 1 && <br />}</span>)}</p>;
      })}
    </div>
  );
}

function vimeoEmbed(ref: string, start: number) {
  const m = /^(\d{6,12})(?::([0-9a-f]{6,20}))?$/i.exec(ref.trim());
  if (!m) return null;
  const params = new URLSearchParams({ dnt: "1", title: "0", byline: "0", portrait: "0" });
  if (m[2]) params.set("h", m[2]);
  return `https://player.vimeo.com/video/${m[1]}?${params}${start > 5 ? `#t=${Math.floor(start)}s` : ""}`;
}

export default async function LessonPage({ params }: PageProps<"/academy/courses/[slug]/lessons/[lessonId]">) {
  const { slug, lessonId } = await params;
  const access = await requireStudent(`/academy/courses/${slug}/lessons/${lessonId}`);
  if (!/^[0-9a-f-]{36}$/i.test(lessonId)) notFound();
  const supabase = await createClient();

  // RLS: a lesson row is only visible if the student can open it (published + access).
  const { data: lesson } = await supabase.from("lessons").select("*, courses(id, slug, title)").eq("id", lessonId).maybeSingle();
  const course = lesson?.courses as { id: string; slug: string; title: string } | null | undefined;
  if (!lesson || !course || course.slug !== slug) notFound();

  const [modulesRes, lessonsRes, progressRes, materialsRes] = await Promise.all([
    supabase.from("course_modules").select("id, position, title").eq("course_id", course.id).order("position"),
    supabase.from("lessons").select("id, module_id, position, title, duration_seconds").eq("course_id", course.id).eq("status", "published").order("position"),
    supabase.from("lesson_progress").select("lesson_id, completed_at, last_position_seconds").eq("student_id", access.userId),
    supabase.from("materials").select("id, title, kind").eq("lesson_id", lessonId).eq("is_published", true),
  ]);

  const modules = modulesRes.data ?? [];
  const ordered = modules.flatMap((m) => (lessonsRes.data ?? []).filter((l) => l.module_id === m.id));
  const idx = ordered.findIndex((l) => l.id === lessonId);
  const prev = idx > 0 ? ordered[idx - 1] : null;
  const next = idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1] : null;
  const progress = new Map((progressRes.data ?? []).map((p) => [p.lesson_id, p]));
  const mine = progress.get(lessonId);
  const completed = Boolean(mine?.completed_at);
  const start = mine?.last_position_seconds ?? 0;
  const base = `/academy/courses/${slug}`;
  const currentModule = modules.find((m) => m.id === lesson.module_id);

  let player: React.ReactNode = null;
  if (lesson.video_provider && lesson.video_ref) {
    let src: string | null = null;
    let provider: "bunny" | "vimeo" | null = null;
    if (lesson.video_provider === "bunny") {
      const r = signedEmbed(lesson.video_ref, { startSeconds: start });
      if (r.ok) {
        src = r.data.url;
        provider = "bunny";
      }
    } else if (lesson.video_provider === "vimeo") {
      src = vimeoEmbed(lesson.video_ref, start);
      provider = src ? "vimeo" : null;
    }
    player =
      src && provider ? (
        <LessonPlayer lessonId={lessonId} src={src} title={lesson.title} provider={provider} />
      ) : (
        <div className="flex aspect-video flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-line-strong bg-ink/[0.02] p-6 text-center">
          <MonitorPlay className="size-8 text-muted" aria-hidden />
          <p className="max-w-sm text-[14px] text-muted">Video will appear here once secure hosting is configured.</p>
        </div>
      );
  }

  return (
    <div className="grid gap-10 xl:grid-cols-[1fr_300px]">
      <article className="min-w-0 space-y-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
          <Link href="/academy/courses" className="hover:text-fg">My courses</Link>
          <span aria-hidden>/</span>
          <Link href={base} className="hover:text-fg">{course.title}</Link>
        </nav>
        <header>
          {currentModule && <p className="mono text-[11px] uppercase tracking-[0.18em] text-brand">Module {String(currentModule.position).padStart(2, "0")} · {currentModule.title}</p>}
          <h1 className="mt-3 font-display text-[clamp(28px,3vw,40px)] leading-[1.05] tracking-[-0.035em]">{lesson.title}</h1>
          {lesson.summary && <p className="mt-3 text-[15.5px] leading-relaxed text-muted">{lesson.summary}</p>}
        </header>

        {player}
        {lesson.body ? <LessonBody body={lesson.body} /> : !player && <p className="text-[15px] text-muted">This lesson&apos;s content is being prepared.</p>}

        {(materialsRes.data ?? []).length > 0 && (
          <div className="panel p-5">
            <p className="eyebrow">Lesson resources</p>
            <ul className="mt-3 space-y-2">
              {(materialsRes.data ?? []).map((m) => (
                <li key={m.id}><a href={`/api/materials/${m.id}`} className="text-[14.5px] text-fg underline-offset-4 hover:text-brand hover:underline" target={m.kind === "file" ? undefined : "_blank"} rel="noopener noreferrer">{m.title}</a></li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-col gap-6 border-t border-line pt-8 sm:flex-row sm:items-start sm:justify-between">
          <CompleteButton lessonId={lessonId} completed={completed} path={`${base}/lessons/${lessonId}`} nextHref={next ? `${base}/lessons/${next.id}` : null} />
          <div className="flex gap-2">
            {prev && <Button asChild variant="secondary" size="sm"><Link href={`${base}/lessons/${prev.id}`}><ArrowLeft className="size-4" aria-hidden /> Previous</Link></Button>}
            {next && <Button asChild variant="secondary" size="sm"><Link href={`${base}/lessons/${next.id}`}>Next <ArrowRight className="size-4" aria-hidden /></Link></Button>}
          </div>
        </div>
      </article>

      <aside aria-label="Course navigation" className="xl:sticky xl:top-8 xl:self-start">
        <div className="panel max-h-[80vh] overflow-y-auto p-3">
          <p className="eyebrow px-3 pb-2 pt-2">Modules</p>
          {modules.map((m) => {
            const ml = ordered.filter((l) => l.module_id === m.id);
            if (ml.length === 0) return null;
            return (
              <div key={m.id} className="mt-2">
                <p className="px-3 py-2 text-[12.5px] font-medium text-fg/80">{String(m.position).padStart(2, "0")} · {m.title}</p>
                <ul>
                  {ml.map((l) => {
                    const active = l.id === lessonId;
                    const isDone = Boolean(progress.get(l.id)?.completed_at);
                    return (
                      <li key={l.id}>
                        <Link href={`${base}/lessons/${l.id}`} aria-current={active ? "page" : undefined} className={cn("flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] transition-colors", active ? "bg-accent/10 text-fg" : "text-muted hover:bg-ink/[0.03] hover:text-fg")}>
                          {isDone ? <CheckCircle2 className="size-4 shrink-0 text-brand" aria-label="Completed" /> : <Circle className="size-4 shrink-0 opacity-50" aria-hidden />}
                          <span className="flex-1">{l.title}</span>
                          {l.duration_seconds ? <span className="mono text-[11px]">{formatDuration(l.duration_seconds)}</span> : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
