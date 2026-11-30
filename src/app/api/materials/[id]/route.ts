import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Authorised resource download. The material row is read with the student's own session, so RLS
 * decides access; files get a 60-second signed URL from the private 'materials' bucket.
 */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/materials/[id]">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: m } = await supabase.from("materials").select("id, kind, url, storage_path, file_name").eq("id", id).maybeSingle();
  if (!m) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (m.storage_path) {
    const { data, error } = await supabase.storage.from("materials").createSignedUrl(m.storage_path, 60, { download: m.file_name ?? true });
    if (error || !data) return NextResponse.json({ error: "File unavailable" }, { status: 404 });
    return NextResponse.redirect(data.signedUrl, { status: 302, headers: { "Cache-Control": "private, no-store" } });
  }
  if (m.url && m.url.startsWith("https://")) {
    return NextResponse.redirect(m.url, { status: 302, headers: { "Cache-Control": "private, no-store" } });
  }
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
