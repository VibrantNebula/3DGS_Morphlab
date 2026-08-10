import {
  SCENE_EFFECT_RADIUS_MAX_METERS,
  SCENE_EFFECT_RADIUS_MIN_METERS,
} from "../config/effectScale";
import { EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL } from "../experimental/fractalDisplacementReveal";
import { DEFAULT_MORPH_EFFECT_SETTINGS } from "./morphEffectDefaults";
import type { MorphEffectSettings } from "./morphEffectTypes";

export function cloneDefaultMorphEffectSettings(): MorphEffectSettings {
  return structuredClone(DEFAULT_MORPH_EFFECT_SETTINGS);
}

export function clampMorphEffectSettings(settings: MorphEffectSettings): MorphEffectSettings {
  return {
    ...settings,
    centerX: clamp(settings.centerX, -10, 10),
    centerY: clamp(settings.centerY, -10, 10),
    centerZ: clamp(settings.centerZ, -10, 10),
    durationSeconds: clamp(settings.durationSeconds, 0.25, 60),
    elapsedSeconds: Math.max(0, settings.elapsedSeconds),
    experimentalFractalDisplacementMeters: clamp(
      settings.experimentalFractalDisplacementMeters,
      0,
      EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.maxDisplacementMeters,
    ),
    idleAnimationAmount: clamp(settings.idleAnimationAmount, 0, 3),
    progress: clamp(settings.progress, 0, 1),
    radiusMeters: clamp(
      settings.radiusMeters,
      SCENE_EFFECT_RADIUS_MIN_METERS,
      SCENE_EFFECT_RADIUS_MAX_METERS,
    ),
    softnessMeters: clamp(settings.softnessMeters, 0.01, 4),
  };
}

export function readFractalRevealCoverage(progress: number): number {
  const p = clamp(progress, 0, 1);
  const opening = smoothstep(0, 0.25, p) * 0.28;
  const middle = smoothstep(0.25, 0.72, p) * 0.42;
  const late = smoothstep(0.72, 1, p) * 0.3;
  return clamp(opening + middle + late, 0, 1);
}

export function readFractalRevealFill(progress: number): number {
  const p = clamp(progress, 0, 1);
  return smoothstep(0.34, 0.94, p);
}

export function readFractalRevealCompletion(progress: number): number {
  const p = clamp(progress, 0, 1);
  return smoothstep(0.96, 1, p);
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}
