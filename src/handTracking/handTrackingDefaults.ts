import type { WebcamHandFieldSettings } from "./handTrackingTypes";

export const WEBCAM_HAND_SAMPLE_WIDTH = 96;
export const WEBCAM_HAND_SAMPLE_HEIGHT = 72;
export const WEBCAM_HAND_SAMPLE_INTERVAL_MS = 55;
export const WEBCAM_HAND_SCENE_WIDTH_METERS = 5;
export const WEBCAM_HAND_SCENE_HEIGHT_METERS = 3.2;

export const DEFAULT_WEBCAM_HAND_FIELD_SETTINGS: WebcamHandFieldSettings = {
  centerX: 0,
  centerY: 1.25,
  centerZ: 0,
  confidence: 0,
  displacementMeters: 0.45,
  enabled: false,
  fractalMode: "fractalBreathing",
  radiusMeters: 2.5,
  sensitivity: 0.55,
  smoothing: 0.72,
};
