import { describe, expect, it } from "vitest";
import { readActivatedEffect } from "../src/app/useExclusiveEffectMode";

const inactive = { morph: false, splat: false, webcam: false } as const;

describe("exclusive effect mode", () => {
  it.each([
    ["morph", { ...inactive, morph: true }],
    ["splat", { ...inactive, splat: true }],
    ["webcam", { ...inactive, webcam: true }],
  ] as const)("detects a newly activated %s effect", (expected, current) => {
    expect(readActivatedEffect(inactive, current)).toBe(expected);
  });

  it("does not retrigger an effect that was already active", () => {
    const active = { ...inactive, morph: true };

    expect(readActivatedEffect(active, active)).toBeNull();
  });

  it("preserves the existing splat-first priority for simultaneous activation", () => {
    expect(readActivatedEffect(inactive, { morph: true, splat: true, webcam: true })).toBe("splat");
  });
});
