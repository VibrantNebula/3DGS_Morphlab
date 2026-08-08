import { LOCAL_EFFECT_RADIUS_DEFAULT_METERS } from "../config/effectScale";
import type { WebcamHandFieldSettings } from "./handTrackingTypes";

export const WEBCAM_HAND_SAMPLE_WIDTH = 96;
export const WEBCAM_HAND_SAMPLE_HEIGHT = 72;
export const WEBCAM_HAND_SAMPLE_INTERVAL_MS = 55;
export const WEBCAM_HAND_SCENE_WIDTH_METERS = 5;
export const WEBCAM_HAND_SCENE_HEIGHT_METERS = 3.2;
export const MEDIAPIPE_TASKS_VISION_MODULE_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/+esm";
export const MEDIAPIPE_TASKS_VISION_WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm";
export const MEDIAPIPE_GESTURE_RECOGNIZER_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";

export const DEFAULT_WEBCAM_HAND_FIELD_SETTINGS: WebcamHandFieldSettings = {
  backend: "mediaPipe",
  centerX: 0,
  centerY: 1.25,
  centerZ: 0,
  confidence: 0,
  displacementMeters: 1.2,
  enabled: false,
  fractalMode: "fractalBreathing",
  gestureInfluence: 1,
  openness: 0,
  pinchStrength: 0,
  radiusMeters: LOCAL_EFFECT_RADIUS_DEFAULT_METERS,
  secondaryCenterX: 0,
  secondaryCenterY: 1.25,
  secondaryCenterZ: 0,
  secondaryConfidence: 0,
  secondaryOpenness: 0,
  secondaryPinchStrength: 0,
  sensitivity: 0.75,
  smoothing: 0.58,
};
