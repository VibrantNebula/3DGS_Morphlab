import {
  LOCAL_EFFECT_RADIUS_MAX_METERS,
  LOCAL_EFFECT_RADIUS_MIN_METERS,
} from "../config/effectScale";
import {
  DEFAULT_WEBCAM_HAND_FIELD_SETTINGS,
  WEBCAM_HAND_SCENE_HEIGHT_METERS,
  WEBCAM_HAND_SCENE_WIDTH_METERS,
} from "./handTrackingDefaults";
import type { WebcamHandFieldSettings, WebcamHandSample } from "./handTrackingTypes";

export interface WebcamHandFrame {
  readonly data: Uint8ClampedArray;
  readonly height: number;
  readonly width: number;
}

export function clampWebcamHandFieldSettings(
  settings: WebcamHandFieldSettings,
): WebcamHandFieldSettings {
  return {
    ...settings,
    centerX: clamp(settings.centerX, -10, 10),
    centerY: clamp(settings.centerY, -10, 10),
    centerZ: clamp(settings.centerZ, -10, 10),
    confidence: clamp(settings.confidence, 0, 1),
    displacementMeters: clamp(settings.displacementMeters, 0, 8),
    gestureInfluence: clamp(settings.gestureInfluence, 0, 2),
    openness: clamp(settings.openness, 0, 1),
    pinchStrength: clamp(settings.pinchStrength, 0, 1),
    radiusMeters: clamp(
      settings.radiusMeters,
      LOCAL_EFFECT_RADIUS_MIN_METERS,
      LOCAL_EFFECT_RADIUS_MAX_METERS,
    ),
    secondaryCenterX: clamp(settings.secondaryCenterX, -10, 10),
    secondaryCenterY: clamp(settings.secondaryCenterY, -10, 10),
    secondaryCenterZ: clamp(settings.secondaryCenterZ, -10, 10),
    secondaryConfidence: clamp(settings.secondaryConfidence, 0, 1),
    secondaryOpenness: clamp(settings.secondaryOpenness, 0, 1),
    secondaryPinchStrength: clamp(settings.secondaryPinchStrength, 0, 1),
    sensitivity: clamp(settings.sensitivity, 0, 1),
    smoothing: clamp(settings.smoothing, 0, 0.95),
  };
}

export function readWebcamHandSample({
  current,
  previous,
  sensitivity,
}: {
  readonly current: WebcamHandFrame;
  readonly previous: WebcamHandFrame | null;
  readonly sensitivity: number;
}): WebcamHandSample {
  if (!previous || current.width !== previous.width || current.height !== previous.height) {
    return createEmptySample();
  }

  let totalWeight = 0;
  let activePixelCount = 0;
  let weightedX = 0;
  let weightedY = 0;
  const motionThreshold = mix(14, 3, clamp(sensitivity, 0, 1));
  const pixelCount = current.width * current.height;

  for (let y = 0; y < current.height; y += 1) {
    for (let x = 0; x < current.width; x += 1) {
      const offset = (y * current.width + x) * 4;
      const currentLuma = readLuma(current.data, offset);
      const previousLuma = readLuma(previous.data, offset);
      const motion = Math.max(0, Math.abs(currentLuma - previousLuma) - motionThreshold) / 255;
      const skinProxy = readSkinProxy(current.data, offset);
      const activation = clamp(motion * 0.9 + skinProxy * 0.4, 0, 1);

      if (activation <= 0.015) {
        continue;
      }

      activePixelCount += 1;
      totalWeight += activation;
      weightedX += x * activation;
      weightedY += y * activation;
    }
  }

  if (activePixelCount < 4 || pixelCount <= 0) {
    return createEmptySample();
  }

  const activePixelRatio = activePixelCount / pixelCount;
  const activity = totalWeight / activePixelCount;
  const confidence = clamp(activePixelRatio * 45 + activity * 0.75, 0, 1);

  return {
    activePixelRatio,
    activity,
    confidence,
    gestureConfidence: confidence,
    normalizedX: clamp(weightedX / totalWeight / Math.max(1, current.width - 1), 0, 1),
    normalizedY: clamp(weightedY / totalWeight / Math.max(1, current.height - 1), 0, 1),
    openness: confidence,
    pinchStrength: 0,
  };
}

export function smoothWebcamHandSample({
  current,
  next,
  smoothing,
}: {
  readonly current: WebcamHandSample;
  readonly next: WebcamHandSample;
  readonly smoothing: number;
}): WebcamHandSample {
  const keep = clamp(smoothing, 0, 0.95);
  const readValue = (a: number, b: number) => a * keep + b * (1 - keep);

  return {
    activePixelRatio: readValue(current.activePixelRatio, next.activePixelRatio),
    activity: readValue(current.activity, next.activity),
    confidence: readValue(current.confidence, next.confidence),
    gestureConfidence: readValue(current.gestureConfidence, next.gestureConfidence),
    normalizedX: readValue(current.normalizedX, next.normalizedX),
    normalizedY: readValue(current.normalizedY, next.normalizedY),
    openness: readValue(current.openness, next.openness),
    pinchStrength: readValue(current.pinchStrength, next.pinchStrength),
  };
}

export function mapSampleToFieldCenter({
  sample,
  settings,
}: {
  readonly sample: WebcamHandSample;
  readonly settings: WebcamHandFieldSettings;
}) {
  return {
    centerX: (sample.normalizedX - 0.5) * WEBCAM_HAND_SCENE_WIDTH_METERS,
    centerY:
      DEFAULT_WEBCAM_HAND_FIELD_SETTINGS.centerY +
      (0.5 - sample.normalizedY) * WEBCAM_HAND_SCENE_HEIGHT_METERS,
    centerZ: settings.centerZ,
  };
}

function readLuma(data: Uint8ClampedArray, offset: number): number {
  const red = data[offset] ?? 0;
  const green = data[offset + 1] ?? 0;
  const blue = data[offset + 2] ?? 0;
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

function readSkinProxy(data: Uint8ClampedArray, offset: number): number {
  const red = data[offset] ?? 0;
  const green = data[offset + 1] ?? 0;
  const blue = data[offset + 2] ?? 0;
  const warm = red > 60 && green > 35 && blue > 20 && red > blue && red >= green * 0.8;
  return warm ? clamp((red - blue) / 160, 0, 1) : 0;
}

function createEmptySample(): WebcamHandSample {
  return {
    activePixelRatio: 0,
    activity: 0,
    confidence: 0,
    gestureConfidence: 0,
    normalizedX: 0.5,
    normalizedY: 0.5,
    openness: 0,
    pinchStrength: 0,
  };
}

function mix(start: number, end: number, amount: number): number {
  return start + (end - start) * amount;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
