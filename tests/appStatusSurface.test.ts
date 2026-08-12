import { describe, expect, it } from "vitest";
import { DEFAULT_MORPH_EFFECT_SETTINGS } from "../src/morphEffects/morphEffectDefaults";
import { DEFAULT_SPLAT_EFFECT_SETTINGS } from "../src/splatEffects/splatEffectDefaults";
import { readMorphStatusChip, readSplatStatusChip } from "../src/ui/AppStatusSurface";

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

  it("uses the product label for internally named reveal masks", () => {
    expect(
      readMorphStatusChip({
        ...DEFAULT_MORPH_EFFECT_SETTINGS,
        enabled: true,
        maskMode: "serpentLattice",
        playbackMode: "manual",
        progress: 1,
        sourceMode: "black",
      })?.label,
    ).toBe("Ribbon Lattice · Fractal Reveal · 100%");
  });

  it("labels Displacement Reveal playback as a distinct top-level mode", () => {
    expect(
      readSplatStatusChip({
        ...DEFAULT_SPLAT_EFFECT_SETTINGS,
        mode: "displacementReveal",
        timeline: {
          ...DEFAULT_SPLAT_EFFECT_SETTINGS.timeline,
          isPlaying: true,
          progress: 0.42,
        },
      }).label,
    ).toBe("Girih Tiles · Displacement Reveal · Playing · 42%");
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

  it("labels the experimental combined reveal distinctly", () => {
    expect(
      readMorphStatusChip({
        ...DEFAULT_MORPH_EFFECT_SETTINGS,
        enabled: true,
        experimentalFractalDisplacementEnabled: true,
        maskMode: "girihTiles",
        playbackMode: "play",
        progress: 0.34,
        sourceMode: "black",
      })?.label,
    ).toBe("Girih Tiles · Fractal + Displacement Reveal · Playing · 34%");
  });
});
