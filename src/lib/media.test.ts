import { describe, expect, it } from "vitest";

import { MAX_AUDIO_BYTES, MAX_COVER_BYTES, isValidAudioUrl } from "./music";

describe("uploaded archive media", () => {
  it("keeps music and recitation uploads within the 50 MB bucket limit", () => {
    expect(MAX_AUDIO_BYTES).toBe(50 * 1024 * 1024);
  });

  it("keeps cover artwork within the 10 MB bucket limit", () => {
    expect(MAX_COVER_BYTES).toBe(10 * 1024 * 1024);
  });

  it("accepts only complete HTTP audio links", () => {
    expect(isValidAudioUrl("https://audio.example/poem.mp3")).toBe(true);
    expect(isValidAudioUrl("ftp://audio.example/poem.mp3")).toBe(false);
    expect(isValidAudioUrl("not a link")).toBe(false);
  });
});