import { describe, expect, it } from "vitest";
import { DEFAULT_MORPH_EFFECT_SETTINGS } from "../src/morphEffects/morphEffectDefaults";
import { readMorphStatusChip } from "../src/ui/AppStatusSurface";

describe("AppStatusSurface", () => {
  it("labels playing Fractal Reveals with explicit mode and playback", () => {
    expect(
      readMorphStatusChip({
        ...DEFAULT_MORPH_EFFECT_SETTINGS,
        enabled: true,
        maskMode: "girihTiles",
        playbackMode: "play",
        progress: 0.42,
        sourceMode: "black",
      })?.label,
    ).toBe("Girih Tiles · Fractal Reveal · Playing · 42%");
  });

  it("distinguishes active morph playback from idle morph state", () => {
    expect(
      readMorphStatusChip({
        ...DEFAULT_MORPH_EFFECT_SETTINGS,
        enabled: true,
        maskMode: "girihWaveCascade",
        playbackMode: "play",
        progress: 0.5,
        sourceMode: "scene",
      })?.label,
    ).toBe("Girih Wave Cascade · Morph Playback · 50%");

    expect(
      readMorphStatusChip({
        ...DEFAULT_MORPH_EFFECT_SETTINGS,
        enabled: true,
        maskMode: "girihTiles",
        playbackMode: "manual",
        progress: 0.5,
        sourceMode: "scene",
      })?.label,
    ).toBe("Idle Morph · Girih Tiles · 50%");
  });
});
