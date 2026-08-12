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
import { FRACTAL_PARAMETER_CONTRACTS } from "../fractal/referenceMath";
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

/** Canonical coefficients from the mode-68 branch in twistSplatModifier.ts. */
export const DISPLACEMENT_REVEAL_SHADER_CONSTANTS = {
  completionProgress: 0.999,
  fieldPhase: 0.35,
  minimumFrontWidth: 0.001,
  minimumRadius: 0.0001,
  offsetPhaseScale: 4.5,
  settleEnd: 1,
  settleStart: 0.78,
  spatialOrderCoefficients: [2.3, 4.1, -3.2] as const,
  startupGateEnd: 0.02,
  thresholdFieldWeight: 0.72,
  thresholdMaximum: 0.96,
  thresholdMinimum: 0.04,
  thresholdOffset: 0.08,
  thresholdScale: 0.84,
  thresholdSpatialWeight: 0.28,
} as const;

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
      cellDensity: clampToContract(settings.gearyTilesReveal.cellDensity, "cellDensity"),
      colorPhase: clampToContract(settings.gearyTilesReveal.colorPhase, "gearyColorPhase"),
      lineWidth: clampToContract(settings.gearyTilesReveal.lineWidth, "lineWidth"),
      revealSharpness: clampToContract(
        settings.gearyTilesReveal.revealSharpness,
        "revealSharpness",
      ),
      twist: clampToContract(settings.gearyTilesReveal.twist, "gearyTwist"),
    },
    mode: settings.mode,
    ribbonLattice: {
      cellDensity: clampToContract(settings.ribbonLattice.cellDensity, "ribbonCellDensity"),
      colorPhase: clampToContract(settings.ribbonLattice.colorPhase, "ribbonColorPhase"),
      foldStrength: clampToContract(settings.ribbonLattice.foldStrength, "foldStrength"),
      ribbonWidth: clampToContract(settings.ribbonLattice.ribbonWidth, "ribbonWidth"),
      symmetry: Math.round(clampToContract(settings.ribbonLattice.symmetry, "symmetry")),
      twist: clampToContract(settings.ribbonLattice.twist, "ribbonTwist"),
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
  const { completionProgress, minimumFrontWidth, settleEnd, settleStart, startupGateEnd } =
    DISPLACEMENT_REVEAL_SHADER_CONSTANTS;
  const safeProgress = clamp(progress, 0, 1);
  const safeWidth = Math.max(frontWidth, minimumFrontWidth);
  let coverage =
    smoothstep(threshold - safeWidth, threshold + safeWidth, safeProgress) *
    smoothstep(0, startupGateEnd, safeProgress);
  if (safeProgress >= completionProgress) coverage = 1;
  const front = 1 - smoothstep(safeWidth, safeWidth * 2, Math.abs(safeProgress - threshold));
  const settle = 1 - smoothstep(settleStart, settleEnd, safeProgress);
  return {
    coverage,
    displacement: front * settle,
  };
}

export function readDisplacementRevealThreshold(
  normalizedPoint: readonly [number, number, number],
  field: number,
): { readonly spatialOrder: number; readonly threshold: number } {
  const {
    spatialOrderCoefficients,
    thresholdFieldWeight,
    thresholdMaximum,
    thresholdMinimum,
    thresholdOffset,
    thresholdScale,
    thresholdSpatialWeight,
  } = DISPLACEMENT_REVEAL_SHADER_CONSTANTS;
  const spatialOrder =
    0.5 +
    0.5 *
      Math.sin(
        normalizedPoint[0] * spatialOrderCoefficients[0] +
          normalizedPoint[1] * spatialOrderCoefficients[1] +
          normalizedPoint[2] * spatialOrderCoefficients[2],
      );
  const mixedField = field * thresholdFieldWeight + spatialOrder * thresholdSpatialWeight;
  return {
    spatialOrder,
    threshold: clamp(
      thresholdOffset + thresholdScale * mixedField,
      thresholdMinimum,
      thresholdMaximum,
    ),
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

function clampToContract(
  value: number,
  parameter: keyof typeof FRACTAL_PARAMETER_CONTRACTS,
): number {
  const contract = FRACTAL_PARAMETER_CONTRACTS[parameter];
  return clamp(value, contract.min, contract.max);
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
