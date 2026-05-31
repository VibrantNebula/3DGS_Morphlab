import type { MorphEffectSettings } from "./morphEffectTypes";

export const DEFAULT_MORPH_EFFECT_SETTINGS: MorphEffectSettings = {
  assetMode: "forceLR",
  centerX: 0,
  centerY: 0,
  centerZ: 0,
  debugField: false,
  durationSeconds: 4,
  enabled: false,
  invert: false,
  maskMode: "girihTiles",
  playbackMode: "manual",
  playbackCurve: "linear",
  progress: 0,
  radiusMeters: 8,
  shaderStyle: "clean",
  softnessMeters: 0.75,
  targetSceneId: null,
};
