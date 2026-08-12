import { describe, expect, it } from "vitest";
import { DEMO_PRESETS } from "../src/demo/demoPresets";

describe("demo presets", () => {
  it("uses the canonical public order and labels", () => {
    expect(DEMO_PRESETS.map((preset) => preset.label)).toEqual([
      "Fractal Reveal",
      "Idle Fractals",
      "Scene to Scene Morph",
      "Displacement Reveal",
      "Fractal + Displacement Reveal",
      "Continuous Displacement (Debug Off)",
      "Continuous Displacement (Debug On)",
    ]);
    expect(DEMO_PRESETS.map((preset) => preset.focusPanel)).toEqual([
      "experimentalMorph",
      "morph",
      "morph",
      "displacementReveal",
      "experimentalMorph",
      "displacement",
      "displacement",
    ]);
  });

  it("explains the detailed controls for every demo button", () => {
    for (const preset of DEMO_PRESETS) {
      expect(preset.description.length).toBeGreaterThan(80);
      expect(preset.description).toMatch(/Open/);
    }
  });
});
