import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { bunnyEmbedToken, bunnySignedEmbedUrl, isBunnyVideoId } from "../video/bunny-token";

describe("bunny stream token auth", () => {
  const key = "4742a81b-bf15-42fe-8b1c-8d2a1b2c3d4e";
  const vid = "a1b2c3d4-e5f6-4711-8899-aabbccddeeff";
  it("token = sha256(key + videoId + expires)", () => {
    const expected = createHash("sha256").update(`${key}${vid}1735689600`).digest("hex");
    expect(bunnyEmbedToken(key, vid, 1735689600)).toBe(expected);
  });
  it("builds a signed embed url", () => {
    const url = new URL(bunnySignedEmbedUrl({ libraryId: "12345", videoId: vid, tokenKey: key, expires: 1735689600, startSeconds: 90 }));
    expect(url.origin).toBe("https://iframe.mediadelivery.net");
    expect(url.pathname).toBe(`/embed/12345/${vid}`);
    expect(url.searchParams.get("expires")).toBe("1735689600");
    expect(url.searchParams.get("token")).toBe(bunnyEmbedToken(key, vid, 1735689600));
    expect(url.searchParams.get("t")).toBe("90");
  });
  it("validates video ids", () => {
    expect(isBunnyVideoId(vid)).toBe(true);
    expect(isBunnyVideoId("../../etc")).toBe(false);
  });
});
