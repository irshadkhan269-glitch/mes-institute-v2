import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const bodySchema = z.object({
  lessonId: z.uuid(),
  position: z.number().int().min(0).max(36000).optional(),
  watched: z.number().int().min(0).max(36000).optional(),
});

/** Playback resume + "lesson opened" tracking. RLS-checked RPCs run as the signed-in student. */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.nextUrl.host) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { lessonId, position, watched } = parsed.data;
  const { error } =
    position == null
      ? await supabase.rpc("touch_lesson", { p_lesson_id: lessonId })
      : await supabase.rpc("save_lesson_position", { p_lesson: lessonId, p_position: position, p_watched: watched ?? position });
  if (error) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  return NextResponse.json({ ok: true });
}
