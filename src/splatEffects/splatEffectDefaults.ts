import {
  LOCAL_EFFECT_RADIUS_DEFAULT_METERS,
  SCENE_EFFECT_RADIUS_DEFAULT_METERS,
} from "../config/effectScale";
import type { SplatEffectSettings } from "./splatEffectTypes";

export const MAX_VOLUMETRIC_KALEIDOSCOPE_INSTANCES = 6;

export const DEFAULT_SPLAT_EFFECT_SETTINGS: SplatEffectSettings = {
  fractalBreathing: {
    centerX: 0,
    centerY: 0,
    centerZ: 0,
    colorIntensity: 0,
    debugField: false,
    displacementMeters: 0.18,
    frequency: 1.8,
    radiusMeters: SCENE_EFFECT_RADIUS_DEFAULT_METERS,
  },
  matrixRain: {
    activeAlpha: 0.82,
    activeScale: 0.72,
    crawlStrength: 0.65,
    dormantAlpha: 0.08,
    dormantScale: 0.18,
    revealBoost: 2.2,
    snowSuppression: 0.55,
  },
  mode: "off",
  screenKaleidoscope: {
    angleDegrees: 0,
    centerX: 0.5,
    centerY: 0.5,
    sides: 6,
  },
  timeline: {
    durationSeconds: 4,
    elapsedSeconds: 0,
    isPlaying: false,
    playbackMode: "cosineLoop",
    progress: 0,
  },
  twist: {
    axis: "y",
    centerX: 0,
    centerY: 0,
    centerZ: 0,
    debugField: false,
    debugTint: false,
    emitterCount: 1,
    emitterRadius: LOCAL_EFFECT_RADIUS_DEFAULT_METERS,
    effectScale: 1,
    falloff: 2,
    influenceRadius: LOCAL_EFFECT_RADIUS_DEFAULT_METERS,
    strengthEnd: 0.035,
    strengthStart: -0.035,
  },
  volumetricKaleidoscope: {
    axis: "y",
    centerX: 0,
    centerY: 0,
    centerZ: 0,
    debugField: false,
    instanceCount: 3,
    mirrorAlternateInstances: true,
    phaseDegrees: 0,
  },
};
