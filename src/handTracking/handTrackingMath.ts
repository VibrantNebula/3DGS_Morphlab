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
    displacementMeters: clamp(settings.displacementMeters, 0, 4),
    radiusMeters: clamp(settings.radiusMeters, 0.1, 20),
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
    return { confidence: 0, normalizedX: 0.5, normalizedY: 0.5 };
  }

  let totalWeight = 0;
  let weightedX = 0;
  let weightedY = 0;
  const motionThreshold = mix(18, 5, clamp(sensitivity, 0, 1));

  for (let y = 0; y < current.height; y += 1) {
    for (let x = 0; x < current.width; x += 1) {
      const offset = (y * current.width + x) * 4;
      const currentLuma = readLuma(current.data, offset);
      const previousLuma = readLuma(previous.data, offset);
      const motion = Math.max(0, Math.abs(currentLuma - previousLuma) - motionThreshold);
      const skinProxy = readSkinProxy(current.data, offset);
      const weight = motion * (0.65 + skinProxy * 0.35);

      totalWeight += weight;
      weightedX += x * weight;
      weightedY += y * weight;
    }
  }

  const maxWeight = current.width * current.height * 180;
  const confidence = clamp(totalWeight / maxWeight, 0, 1);
  if (confidence <= 0.002) {
    return { confidence: 0, normalizedX: 0.5, normalizedY: 0.5 };
  }

  return {
    confidence,
    normalizedX: clamp(weightedX / totalWeight / Math.max(1, current.width - 1), 0, 1),
    normalizedY: clamp(weightedY / totalWeight / Math.max(1, current.height - 1), 0, 1),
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
    confidence: readValue(current.confidence, next.confidence),
    normalizedX: readValue(current.normalizedX, next.normalizedX),
    normalizedY: readValue(current.normalizedY, next.normalizedY),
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

function mix(start: number, end: number, amount: number): number {
  return start + (end - start) * amount;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
