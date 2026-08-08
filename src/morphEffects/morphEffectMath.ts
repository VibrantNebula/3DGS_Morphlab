import {
  SCENE_EFFECT_RADIUS_MAX_METERS,
  SCENE_EFFECT_RADIUS_MIN_METERS,
} from "../config/effectScale";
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

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}
