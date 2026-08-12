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
      "Audio Reactivity",
    ]);
    expect(DEMO_PRESETS.map((preset) => preset.focusPanel)).toEqual([
      "experimentalMorph",
      "morph",
      "morph",
      "displacementReveal",
      "experimentalMorph",
      "displacement",
      "displacement",
      "audio",
    ]);
  });

  it("starts Fractal Reveal and Idle Fractals with Domain Warp", () => {
    expect(DEMO_PRESETS.find((preset) => preset.id === "morph-reveal")?.morph?.maskMode).toBe(
      "domainWarp",
    );
    expect(
      DEMO_PRESETS.find((preset) => preset.id === "idle-fractal-animation")?.morph?.maskMode,
    ).toBe("domainWarp");
  });

  it("configures Audio Reactivity as a real microphone-driven demo", () => {
    const audioPreset = DEMO_PRESETS.find((preset) => preset.id === "audio-reactivity");
    expect(audioPreset?.mode).toBe("audioReactive");
    expect(audioPreset?.audio).toMatchObject({
      colorIntensity: 0,
      effectMode: "cymaticsRipple",
      radiusMeters: 40,
    });
  });

  it("explains the detailed controls for every demo button", () => {
    for (const preset of DEMO_PRESETS) {
      expect(preset.description.length).toBeGreaterThan(80);
      expect(preset.description).toMatch(/open/i);
    }
  });
});
