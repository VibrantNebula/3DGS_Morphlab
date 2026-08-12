import { describe, expect, it } from "vitest";
import { DEFAULT_SPLAT_EFFECT_SETTINGS } from "../src/splatEffects/splatEffectDefaults";
import {
  DISPLACEMENT_REVEAL_SHADER_CONSTANTS,
  clampSplatEffectSettings,
  createAnimatedSplatEffectSettings,
  readAnimatedTimelineProgress,
  readDisplacementRevealEnvelope,
  readDisplacementRevealThreshold,
  readTimelineEffectIntensity,
  readTimelineProgress,
} from "../src/splatEffects/splatEffectMath";
import type { SplatEffectSettings } from "../src/splatEffects/splatEffectTypes";

describe("splatEffectMath", () => {
  it("clamps effect settings to safe runtime ranges", () => {
    const settings: SplatEffectSettings = {
      ...DEFAULT_SPLAT_EFFECT_SETTINGS,
      displacementReveal: {
        displacementMeters: 99,
        fieldScale: 99,
        frontWidth: 99,
        pattern: "girihTiles",
      },
      fractalBreathing: {
        centerX: 20,
        centerY: -20,
        centerZ: 0,
        colorIntensity: 2,
        debugField: true,
        displacementMeters: 99,
        frequency: 99,
        radiusMeters: 2000,
      },
      gearyTilesReveal: {
        cellDensity: 99,
        colorPhase: 99,
        lineWidth: 99,
        revealSharpness: 99,
        twist: 99,
      },
      mode: "volumetricKaleidoscope",
      ribbonLattice: {
        cellDensity: 99,
        colorPhase: 99,
        foldStrength: 99,
        ribbonWidth: 99,
        symmetry: 99,
        twist: 99,
      },
      screenKaleidoscope: {
        angleDegrees: 500,
        centerX: -1,
        centerY: 2,
        sides: 99,
      },
      timeline: {
        durationSeconds: 100,
        elapsedSeconds: 0,
        isPlaying: true,
        playbackMode: "boomerang",
        progress: 2,
      },
      twist: {
        axis: "xyz",
        centerX: 20,
        centerY: -20,
        centerZ: 0,
        debugField: true,
        debugTint: true,
        emitterCount: 99,
        emitterRadius: 99,
        effectScale: 99,
        falloff: 99,
        influenceRadius: 99,
        strengthEnd: 10,
        strengthStart: -10,
      },
      volumetricKaleidoscope: {
        axis: "y",
        centerX: 15,
        centerY: -15,
        centerZ: 0,
        debugField: true,
        instanceCount: 99,
        mirrorAlternateInstances: true,
        phaseDegrees: 400,
      },
    };

    expect(clampSplatEffectSettings(settings)).toEqual({
      displacementReveal: {
        displacementMeters: 4.5,
        fieldScale: 8,
        frontWidth: 0.3,
        pattern: "girihTiles",
      },
      fractalBreathing: {
        centerX: 10,
        centerY: -10,
        centerZ: 0,
        colorIntensity: 1,
        debugField: true,
        displacementMeters: 4.5,
        frequency: 16,
        radiusMeters: 1000,
      },
      gearyTilesReveal: {
        cellDensity: 8,
        colorPhase: 2,
        lineWidth: 0.2,
        revealSharpness: 1,
        twist: 1.5,
      },
      mode: "volumetricKaleidoscope",
      ribbonLattice: {
        cellDensity: 8,
        colorPhase: 2,
        foldStrength: 1.5,
        ribbonWidth: 0.2,
        symmetry: 12,
        twist: 1.5,
      },
      screenKaleidoscope: {
        angleDegrees: 180,
        centerX: 0,
        centerY: 1,
        sides: 16,
      },
      timeline: {
        durationSeconds: 60,
        elapsedSeconds: 0,
        isPlaying: true,
        playbackMode: "boomerang",
        progress: 1,
      },
      twist: {
        axis: "xyz",
        centerX: 10,
        centerY: -10,
        centerZ: 0,
        debugField: true,
        debugTint: true,
        emitterCount: 6,
        emitterRadius: 60,
        effectScale: 4,
        falloff: 8,
        influenceRadius: 60,
        strengthEnd: 0.12,
        strengthStart: -0.12,
      },
      volumetricKaleidoscope: {
        axis: "y",
        centerX: 10,
        centerY: -10,
        centerZ: 0,
        debugField: true,
        instanceCount: 6,
        mirrorAlternateInstances: true,
        phaseDegrees: 180,
      },
    });
  });

  it("couples reveal coverage to a local displacement front and settles at completion", () => {
    const points = [0, 0.1, 0.25, 0.5, 0.75, 1].map((progress) =>
      readDisplacementRevealEnvelope(progress, 0.5, 0.12),
    );

    expect(points[0]).toEqual({ coverage: 0, displacement: 0 });
    expect(points.at(-1)).toEqual({ coverage: 1, displacement: 0 });
    expect(points[3]?.displacement).toBeGreaterThan(points[2]?.displacement ?? 0);
    expect(points[3]?.displacement).toBeGreaterThan(points[4]?.displacement ?? 0);
    for (let index = 1; index < points.length; index += 1) {
      expect(points[index]?.coverage).toBeGreaterThanOrEqual(points[index - 1]?.coverage ?? 0);
    }
  });

  it("matches the mode-68 threshold and envelope goldens", () => {
    const threshold = readDisplacementRevealThreshold([0.2, -0.35, 0.6], 0.73);
    expect(threshold.spatialOrder).toBeCloseTo(0.377949445399462, 14);
    expect(threshold.threshold).toBeCloseTo(0.6103977095579534, 14);

    const midpoint = readDisplacementRevealEnvelope(0.5, threshold.threshold, 0.12);
    expect(midpoint.coverage).toBeCloseTo(0.004674199075739843, 14);
    expect(midpoint.displacement).toBe(1);
    expect(readDisplacementRevealEnvelope(0, 0.04, 0.12)).toEqual({
      coverage: 0,
      displacement: 1,
    });
    expect(readDisplacementRevealEnvelope(0.999, 0.9, 0.12).coverage).toBe(1);
    expect(readDisplacementRevealEnvelope(1, 0.9, 0.12).displacement).toBe(0);
    expect(DISPLACEMENT_REVEAL_SHADER_CONSTANTS.fieldPhase).toBe(0.35);
  });

  it("calculates loop and boomerang timeline progress", () => {
    expect(
      readTimelineProgress({
        durationSeconds: 4,
        elapsedSeconds: 5,
        playbackMode: "loop",
      }),
    ).toBe(0.25);
    expect(
      readTimelineProgress({
        durationSeconds: 4,
        elapsedSeconds: 5,
        playbackMode: "seamlessLoop",
      }),
    ).toBe(0.25);
    expect(
      readTimelineProgress({
        durationSeconds: 4,
        elapsedSeconds: 5,
        playbackMode: "cosineLoop",
      }),
    ).toBe(0.25);
    expect(
      readTimelineProgress({
        durationSeconds: 4,
        elapsedSeconds: 5,
        playbackMode: "boomerang",
      }),
    ).toBe(0.75);
  });

  it("maps cosine loop progress to a seamless periodic wave", () => {
    expect(readAnimatedTimelineProgress({ playbackMode: "cosineLoop", progress: 0 })).toBe(0.5);
    expect(readAnimatedTimelineProgress({ playbackMode: "cosineLoop", progress: 0.25 })).toBe(0.95);
    expect(readAnimatedTimelineProgress({ playbackMode: "cosineLoop", progress: 0.5 })).toBe(0.5);
    expect(
      readAnimatedTimelineProgress({ playbackMode: "cosineLoop", progress: 0.75 }),
    ).toBeCloseTo(0.05);
    expect(readAnimatedTimelineProgress({ playbackMode: "cosineLoop", progress: 1 })).toBeCloseTo(
      0.5,
    );
    expect(readAnimatedTimelineProgress({ playbackMode: "loop", progress: 0.5 })).toBe(0.5);
  });

  it("dips seamless loop intensity at cycle seams without stopping", () => {
    expect(readTimelineEffectIntensity({ playbackMode: "seamlessLoop", progress: 0 })).toBe(0.35);
    expect(readTimelineEffectIntensity({ playbackMode: "seamlessLoop", progress: 0.5 })).toBe(1);
    expect(readTimelineEffectIntensity({ playbackMode: "seamlessLoop", progress: 1 })).toBe(0.35);
    expect(readTimelineEffectIntensity({ playbackMode: "loop", progress: 0 })).toBe(1);
  });

  it("animates target effect settings from timeline progress", () => {
    const settings: SplatEffectSettings = {
      ...DEFAULT_SPLAT_EFFECT_SETTINGS,
      mode: "twist",
      screenKaleidoscope: {
        angleDegrees: 90,
        centerX: 0.5,
        centerY: 0.5,
        sides: 6,
      },
      timeline: {
        durationSeconds: 4,
        elapsedSeconds: 2,
        isPlaying: true,
        playbackMode: "once",
        progress: 0.5,
      },
      twist: {
        axis: "y",
        centerX: 0,
        centerY: 0,
        centerZ: 0,
        debugField: false,
        debugTint: false,
        emitterCount: 1,
        emitterRadius: 1,
        effectScale: 0.5,
        falloff: 2,
        influenceRadius: 0.75,
        strengthEnd: 0.1,
        strengthStart: -0.1,
      },
      volumetricKaleidoscope: {
        axis: "y",
        centerX: 0,
        centerY: 0,
        centerZ: 0,
        debugField: false,
        instanceCount: 3,
        mirrorAlternateInstances: true,
        phaseDegrees: 180,
      },
    };

    const animated = createAnimatedSplatEffectSettings(settings);

    expect(animated.twist.strengthEnd).toBe(0);
    expect(animated.volumetricKaleidoscope.phaseDegrees).toBe(90);
    expect(animated.screenKaleidoscope.angleDegrees).toBe(45);
  });

  it("previews default static effects at full target strength", () => {
    const settings: SplatEffectSettings = {
      ...DEFAULT_SPLAT_EFFECT_SETTINGS,
      mode: "twist",
      screenKaleidoscope: {
        angleDegrees: 90,
        centerX: 0.5,
        centerY: 0.5,
        sides: 6,
      },
      timeline: {
        durationSeconds: 4,
        elapsedSeconds: 4,
        isPlaying: false,
        playbackMode: "boomerang",
        progress: 1,
      },
      twist: {
        axis: "y",
        centerX: 0,
        centerY: 0,
        centerZ: 0,
        debugField: false,
        debugTint: false,
        emitterCount: 1,
        emitterRadius: 1,
        effectScale: 0.5,
        falloff: 2,
        influenceRadius: 0.75,
        strengthEnd: 0.1,
        strengthStart: -0.1,
      },
      volumetricKaleidoscope: {
        axis: "y",
        centerX: 0,
        centerY: 0,
        centerZ: 0,
        debugField: false,
        instanceCount: 3,
        mirrorAlternateInstances: true,
        phaseDegrees: 180,
      },
    };

    expect(createAnimatedSplatEffectSettings(settings).twist.strengthEnd).toBe(0.05);
  });
});
