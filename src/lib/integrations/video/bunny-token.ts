import { createHash } from "node:crypto";

/**
 * Bunny Stream embed token authentication:
 * token = SHA256_HEX(token_security_key + video_id + expiration_unix_seconds)
 * URL   = https://iframe.mediadelivery.net/embed/{library}/{video}?token=…&expires=…
 */
export function bunnyEmbedToken(tokenKey: string, videoId: string, expires: number) {
  return createHash("sha256").update(`${tokenKey}${videoId}${expires}`).digest("hex");
}

export function bunnySignedEmbedUrl(opts: {
  libraryId: string;
  videoId: string;
  tokenKey: string;
  expires: number;
  startSeconds?: number;
}) {
  const token = bunnyEmbedToken(opts.tokenKey, opts.videoId, opts.expires);
  const params = new URLSearchParams({
    token,
    expires: String(opts.expires),
    autoplay: "false",
    preload: "true",
    responsive: "true",
  });
  if (opts.startSeconds && opts.startSeconds > 5) params.set("t", String(Math.floor(opts.startSeconds)));
  return `https://iframe.mediadelivery.net/embed/${encodeURIComponent(opts.libraryId)}/${encodeURIComponent(opts.videoId)}?${params}`;
}

/** Bunny video IDs are GUIDs. */
export function isBunnyVideoId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}
