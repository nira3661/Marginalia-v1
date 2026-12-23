import { describe, expect, it } from "vitest";

import { getScoreTargetVolume } from "./audio-mix";

describe("recitation ducking", () => {
  it("lowers the score to 20% while the spoken recitation plays", () => {
    expect(getScoreTargetVolume(1, true)).toBe(0.2);
  });

  it("restores the selected score volume when the recitation pauses", () => {
    expect(getScoreTargetVolume(0.65, false)).toBe(0.65);
  });
});