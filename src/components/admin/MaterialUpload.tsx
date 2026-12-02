"use client";

import { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { FormNotice } from "@/components/admin/forms";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import type { ActionState, AdminAction } from "@/lib/admin/types";

const MAX_BYTES = 50 * 1024 * 1024;

/**
 * Uploads straight from the browser to the private `materials` bucket (storage RLS allows only
 * academic staff), then registers the file through a server action that re-checks permissions.
 */
export function MaterialUpload({ courseId, lessonId, register }: { courseId: string; lessonId: string; register: AdminAction }) {
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<ActionState>(null);
  const formRef = useRef<HTMLFormElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const file = (form.elements.namedItem("file") as HTMLInputElement).files?.[0];
    const title = (form.elements.namedItem("title") as HTMLInputElement).value.trim();
    if (!file) return setState({ ok: false, message: "Choose a file to upload.", at: Date.now() });
    if (file.size > MAX_BYTES) return setState({ ok: false, message: "Files must be 50 MB or smaller.", at: Date.now() });
    if (title.length < 2) return setState({ ok: false, message: "Add a title (at least 2 characters).", at: Date.now() });

    setBusy(true);
    setState(null);
    try {
      const safe = file.name.normalize("NFKD").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/-+/g, "-").slice(-120) || "file";
      const path = `courses/${courseId}/lessons/${lessonId}/${Date.now()}-${safe}`;
      const supabase = createClient();
      const { error } = await supabase.storage.from("materials").upload(path, file, { contentType: file.type || undefined, upsert: false });
      if (error) {
        setState({ ok: false, message: error.message.includes("row-level security") ? "You don't have permission to upload materials." : `Upload failed: ${error.message}`, at: Date.now() });
        return;
      }
      const fd = new FormData();
      fd.set("lesson_id", lessonId);
      fd.set("title", title);
      fd.set("storage_path", path);
      fd.set("file_name", file.name.slice(0, 200));
      fd.set("file_size", String(file.size));
      fd.set("mime_type", (file.type || "").slice(0, 120));
      const result = await register(null, fd);
      setState(result);
      if (result?.ok) formRef.current?.reset();
    } catch {
      setState({ ok: false, message: "Upload failed. Check your connection and try again.", at: Date.now() });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
      <div>
        <label htmlFor="up-title" className="mb-1.5 block text-[12.5px] font-medium text-fg/85">
          File title
        </label>
        <Input id="up-title" name="title" required minLength={2} maxLength={160} className="h-10 rounded-lg px-3 text-[14px]" />
      </div>
      <div>
        <label htmlFor="up-file" className="mb-1.5 block text-[12.5px] font-medium text-fg/85">
          File (max 50 MB)
        </label>
        <input
          id="up-file"
          name="file"
          type="file"
          required
          className="block h-10 w-full cursor-pointer rounded-lg border border-line-strong bg-[color-mix(in_srgb,var(--bg-deep)_60%,transparent)] text-[13px] text-muted file:mr-3 file:h-full file:cursor-pointer file:border-0 file:bg-ink/[0.06] file:px-3 file:text-fg"
        />
      </div>
      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-accent px-3.5 text-[12.5px] font-medium text-accent-ink hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)] disabled:opacity-50"
      >
        {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Upload className="size-3.5" aria-hidden />}
        Upload
      </button>
      <div className="md:col-span-3">
        <FormNotice state={state} />
      </div>
    </form>
  );
}
