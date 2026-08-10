import {
  readAnimatedTimelineProgress,
  readTimelineEffectIntensity,
  readTimelineProgress,
} from "../animation/timeline";
import {
  LOCAL_EFFECT_RADIUS_MAX_METERS,
  LOCAL_EFFECT_RADIUS_MIN_METERS,
  SCENE_EFFECT_RADIUS_MAX_METERS,
  SCENE_EFFECT_RADIUS_MIN_METERS,
} from "../config/effectScale";
import {
  DEFAULT_SPLAT_EFFECT_SETTINGS,
  MAX_VOLUMETRIC_KALEIDOSCOPE_INSTANCES,
} from "./splatEffectDefaults";
import type { SplatEffectAxis, SplatEffectSettings } from "./splatEffectTypes";

export {
  readAnimatedTimelineProgress,
  readTimelineEffectIntensity,
  readTimelineProgress,
} from "../animation/timeline";

export function axisToIndex(axis: SplatEffectAxis): number {
  switch (axis) {
    case "x":
      return 0;
    case "y":
      return 1;
    case "z":
      return 2;
    case "xyz":
      return 3;
  }
}

export function clampSplatEffectSettings(settings: SplatEffectSettings): SplatEffectSettings {
  return {
    displacementReveal: {
      displacementMeters: clamp(settings.displacementReveal.displacementMeters, 0, 4.5),
      fieldScale: clamp(settings.displacementReveal.fieldScale, 0.5, 8),
      frontWidth: clamp(settings.displacementReveal.frontWidth, 0.03, 0.3),
      pattern: settings.displacementReveal.pattern,
    },
    fractalBreathing: {
      centerX: clamp(settings.fractalBreathing.centerX, -10, 10),
      centerY: clamp(settings.fractalBreathing.centerY, -10, 10),
      centerZ: clamp(settings.fractalBreathing.centerZ, -10, 10),
      colorIntensity: clamp(settings.fractalBreathing.colorIntensity, 0, 1),
      debugField: settings.fractalBreathing.debugField,
      displacementMeters: clamp(settings.fractalBreathing.displacementMeters, 0, 4.5),
      frequency: clamp(settings.fractalBreathing.frequency, -1, 16),
      radiusMeters: clamp(
        settings.fractalBreathing.radiusMeters,
        SCENE_EFFECT_RADIUS_MIN_METERS,
        SCENE_EFFECT_RADIUS_MAX_METERS,
      ),
    },
    gearyTilesReveal: {
      cellDensity: clamp(settings.gearyTilesReveal.cellDensity, 0.8, 8),
      colorPhase: clamp(settings.gearyTilesReveal.colorPhase, -2, 2),
      lineWidth: clamp(settings.gearyTilesReveal.lineWidth, 0.015, 0.2),
      revealSharpness: clamp(settings.gearyTilesReveal.revealSharpness, 0.05, 1),
      twist: clamp(settings.gearyTilesReveal.twist, -1.5, 1.5),
    },
    mode: settings.mode,
    ribbonLattice: {
      cellDensity: clamp(settings.ribbonLattice.cellDensity, 0.8, 8),
      colorPhase: clamp(settings.ribbonLattice.colorPhase, -2, 2),
      foldStrength: clamp(settings.ribbonLattice.foldStrength, 0, 1.5),
      ribbonWidth: clamp(settings.ribbonLattice.ribbonWidth, 0.015, 0.2),
      symmetry: Math.round(clamp(settings.ribbonLattice.symmetry, 3, 12)),
      twist: clamp(settings.ribbonLattice.twist, -1.5, 1.5),
    },
    screenKaleidoscope: {
      angleDegrees: clamp(settings.screenKaleidoscope.angleDegrees, -180, 180),
      centerX: clamp(settings.screenKaleidoscope.centerX, 0, 1),
      centerY: clamp(settings.screenKaleidoscope.centerY, 0, 1),
      sides: Math.round(clamp(settings.screenKaleidoscope.sides, 2, 16)),
    },
    timeline: {
      durationSeconds: clamp(settings.timeline.durationSeconds, 0.25, 60),
      elapsedSeconds: Math.max(0, settings.timeline.elapsedSeconds),
      isPlaying: settings.timeline.isPlaying,
      playbackMode: settings.timeline.playbackMode,
      progress: clamp(settings.timeline.progress, 0, 1),
    },
    twist: {
      axis: settings.twist.axis,
      centerX: clamp(settings.twist.centerX, -10, 10),
      centerY: clamp(settings.twist.centerY, -10, 10),
      centerZ: clamp(settings.twist.centerZ, -10, 10),
      debugField: settings.twist.debugField,
      debugTint: settings.twist.debugTint,
      emitterCount: Math.round(clamp(settings.twist.emitterCount, 1, 6)),
      emitterRadius: clamp(settings.twist.emitterRadius, 0, LOCAL_EFFECT_RADIUS_MAX_METERS),
      effectScale: clamp(settings.twist.effectScale, 0.05, 4),
      falloff: clamp(settings.twist.falloff, 0.25, 8),
      influenceRadius: clamp(
        settings.twist.influenceRadius,
        LOCAL_EFFECT_RADIUS_MIN_METERS,
        LOCAL_EFFECT_RADIUS_MAX_METERS,
      ),
      strengthEnd: clamp(settings.twist.strengthEnd, -0.12, 0.12),
      strengthStart: clamp(settings.twist.strengthStart, -0.12, 0.12),
    },
    volumetricKaleidoscope: {
      axis: settings.volumetricKaleidoscope.axis,
      centerX: clamp(settings.volumetricKaleidoscope.centerX, -10, 10),
      centerY: clamp(settings.volumetricKaleidoscope.centerY, -10, 10),
      centerZ: clamp(settings.volumetricKaleidoscope.centerZ, -10, 10),
      debugField: settings.volumetricKaleidoscope.debugField,
      instanceCount: Math.round(
        clamp(
          settings.volumetricKaleidoscope.instanceCount,
          1,
          MAX_VOLUMETRIC_KALEIDOSCOPE_INSTANCES,
        ),
      ),
      mirrorAlternateInstances: settings.volumetricKaleidoscope.mirrorAlternateInstances,
      phaseDegrees: clamp(settings.volumetricKaleidoscope.phaseDegrees, -180, 180),
    },
  };
}

export function readDisplacementRevealEnvelope(
  progress: number,
  threshold: number,
  frontWidth: number,
): { readonly coverage: number; readonly displacement: number } {
  const safeProgress = clamp(progress, 0, 1);
  const safeThreshold = clamp(threshold, 0, 1);
  const safeWidth = clamp(frontWidth, 0.001, 0.5);
  const coverage = smoothstep(safeThreshold - safeWidth, safeThreshold + safeWidth, safeProgress);
  const front = 1 - smoothstep(safeWidth, safeWidth * 2, Math.abs(safeProgress - safeThreshold));
  const settle = 1 - smoothstep(0.78, 1, safeProgress);
  return {
    coverage: safeProgress <= 0 ? 0 : safeProgress >= 1 ? 1 : coverage,
    displacement: safeProgress <= 0 || safeProgress >= 1 ? 0 : front * settle,
  };
}

export function createAnimatedSplatEffectSettings(
  settings: SplatEffectSettings,
): SplatEffectSettings {
  const progress = readAnimatedTimelineProgress(settings.timeline);
  const effectIntensity = readTimelineEffectIntensity(settings.timeline);
  const colorIntensity = settings.fractalBreathing.colorIntensity * effectIntensity;
  const displacementMeters =
    settings.fractalBreathing.displacementMeters * progress * effectIntensity;
  return {
    ...settings,
    screenKaleidoscope: {
      ...settings.screenKaleidoscope,
      angleDegrees: settings.screenKaleidoscope.angleDegrees * progress * effectIntensity,
    },
    fractalBreathing: {
      ...settings.fractalBreathing,
      colorIntensity,
      displacementMeters,
    },
    twist: {
      ...settings.twist,
      strengthEnd:
        lerp(settings.twist.strengthStart, settings.twist.strengthEnd, progress) *
        settings.twist.effectScale *
        effectIntensity,
      strengthStart: settings.twist.strengthStart,
    },
    volumetricKaleidoscope: {
      ...settings.volumetricKaleidoscope,
      phaseDegrees: settings.volumetricKaleidoscope.phaseDegrees * progress * effectIntensity,
    },
  };
}

export function cloneDefaultSplatEffectSettings(): SplatEffectSettings {
  return structuredClone(DEFAULT_SPLAT_EFFECT_SETTINGS);
}

function lerp(start: number, end: number, progress: number): number {
  return start + (end - start) * progress;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const progress = clamp((value - edge0) / Math.max(edge1 - edge0, Number.EPSILON), 0, 1);
  return progress * progress * (3 - 2 * progress);
}
