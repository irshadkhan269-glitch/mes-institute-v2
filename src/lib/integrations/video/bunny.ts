import "server-only";
import { serverEnv } from "@/lib/env.server";
import { invalidInput, notConfigured, type AdapterResult } from "../types";
import { bunnySignedEmbedUrl, isBunnyVideoId } from "./bunny-token";

export function isConfigured() {
  return Boolean(serverEnv.BUNNY_STREAM_LIBRARY_ID && serverEnv.BUNNY_STREAM_TOKEN_KEY);
}

/** Short-lived signed embed URL. Call only after the server has confirmed lesson access. */
export function signedEmbed(videoId: string, opts: { ttlSeconds?: number; startSeconds?: number } = {}): AdapterResult<{ url: string; expires: number }> {
  if (!isConfigured()) return notConfigured("Secure video hosting is not configured");
  if (!isBunnyVideoId(videoId)) return invalidInput("Invalid video reference");
  const expires = Math.floor(Date.now() / 1000) + (opts.ttlSeconds ?? 60 * 60 * 3);
  return {
    ok: true,
    data: {
      url: bunnySignedEmbedUrl({
        libraryId: serverEnv.BUNNY_STREAM_LIBRARY_ID!,
        videoId,
        tokenKey: serverEnv.BUNNY_STREAM_TOKEN_KEY!,
        expires,
        startSeconds: opts.startSeconds,
      }),
      expires,
    },
  };
}
