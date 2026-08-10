import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SHADER_SOURCE_PATH = "src/morphEffects/morphMaskModifier.ts";

describe("morph mask modifier shader source", () => {
  it("keeps Fractal Reveals staged across the whole timeline", () => {
    const source = readFileSync(SHADER_SOURCE_PATH, "utf8");

    expect(source).toContain("float morphLabRevealCoverage");
    expect(source).toContain("float morphLabRevealFillStage");
    expect(source).toContain("float morphLabRevealPatternThreshold");
    expect(source).toContain("float fillMask = smoothstep");
    expect(source).toContain("completionBlend = smoothstep(0.96, 1.0");
    expect(source).not.toContain("morphLabRevealCurve");
  });
});
