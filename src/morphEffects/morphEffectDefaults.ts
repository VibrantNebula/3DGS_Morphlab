import { SCENE_EFFECT_RADIUS_MAX_METERS } from "../config/effectScale";
import type { MorphEffectSettings } from "./morphEffectTypes";

export const DEFAULT_MORPH_EFFECT_SETTINGS: MorphEffectSettings = {
  assetMode: "forceLR",
  centerX: 0,
  centerY: 0,
  centerZ: 0,
  debugField: false,
  durationSeconds: 4,
  elapsedSeconds: 0,
  enabled: false,
  invert: false,
  maskMode: "girihTiles",
  playbackMode: "manual",
  playbackCurve: "once",
  progress: 0,
  radiusMeters: SCENE_EFFECT_RADIUS_MAX_METERS,
  reverseFractalDirection: false,
  shaderStyle: "clean",
  softnessMeters: 0.5,
  sourceMode: "scene",
  targetSceneId: null,
  idleAnimationAmount: 1,
};
