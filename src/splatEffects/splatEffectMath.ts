import {
  DEFAULT_SPLAT_EFFECT_SETTINGS,
  MAX_VOLUMETRIC_KALEIDOSCOPE_INSTANCES,
} from "./splatEffectDefaults";
import type { SplatEffectAxis, SplatEffectSettings } from "./splatEffectTypes";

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
    fractalBreathing: {
      centerX: clamp(settings.fractalBreathing.centerX, -10, 10),
      centerY: clamp(settings.fractalBreathing.centerY, -10, 10),
      centerZ: clamp(settings.fractalBreathing.centerZ, -10, 10),
      colorIntensity: clamp(settings.fractalBreathing.colorIntensity, 0, 1),
      debugField: settings.fractalBreathing.debugField,
      displacementMeters: clamp(settings.fractalBreathing.displacementMeters, 0, 4.5),
      frequency: clamp(settings.fractalBreathing.frequency, -1, 16),
      radiusMeters: clamp(settings.fractalBreathing.radiusMeters, 0.1, 80),
    },
    mode: settings.mode,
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
      emitterRadius: clamp(settings.twist.emitterRadius, 0, 3),
      effectScale: clamp(settings.twist.effectScale, 0.05, 4),
      falloff: clamp(settings.twist.falloff, 0.25, 8),
      influenceRadius: clamp(settings.twist.influenceRadius, 0.05, 4),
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

export function readTimelineProgress({
  durationSeconds,
  elapsedSeconds,
  playbackMode,
}: Pick<SplatEffectSettings["timeline"], "durationSeconds" | "elapsedSeconds" | "playbackMode">) {
  const safeDuration = Math.max(0.25, durationSeconds);
  if (playbackMode === "loop" || playbackMode === "seamlessLoop" || playbackMode === "cosineLoop") {
    return (elapsedSeconds % safeDuration) / safeDuration;
  }

  if (playbackMode === "boomerang") {
    const cyclePosition = (elapsedSeconds % (safeDuration * 2)) / safeDuration;
    return cyclePosition <= 1 ? cyclePosition : 2 - cyclePosition;
  }

  return clamp(elapsedSeconds / safeDuration, 0, 1);
}

export function readAnimatedTimelineProgress({
  playbackMode,
  progress,
}: Pick<SplatEffectSettings["timeline"], "playbackMode" | "progress">): number {
  const clampedProgress = clamp(progress, 0, 1);
  if (playbackMode === "cosineLoop") {
    return 0.5 + 0.45 * Math.sin(clampedProgress * Math.PI * 2);
  }
  return readEasedProgress(clampedProgress);
}

export function readTimelineEffectIntensity({
  playbackMode,
  progress,
}: Pick<SplatEffectSettings["timeline"], "playbackMode" | "progress">): number {
  if (playbackMode !== "seamlessLoop") {
    return 1;
  }

  const minimumSeamIntensity = 0.35;
  const fadeWindow = 0.1;
  const clampedProgress = clamp(progress, 0, 1);
  const fadeIn = smoothstep(0, fadeWindow, clampedProgress);
  const fadeOut = 1 - smoothstep(1 - fadeWindow, 1, clampedProgress);
  return lerp(minimumSeamIntensity, 1, fadeIn * fadeOut);
}

function readEasedProgress(progress: number): number {
  const clamped = clamp(progress, 0, 1);
  return clamped * clamped * (3 - 2 * clamped);
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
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
