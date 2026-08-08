import { describe, expect, it } from "vitest";
import { DEFAULT_WEBCAM_HAND_FIELD_SETTINGS } from "../src/handTracking/handTrackingDefaults";
import {
  clampWebcamHandFieldSettings,
  mapSampleToFieldCenter,
  readWebcamHandSample,
} from "../src/handTracking/handTrackingMath";

describe("handTrackingMath", () => {
  it("detects a moving warm hand proxy in a tiny frame", () => {
    const previous = createFrame(8, 8);
    const current = createFrame(8, 8);
    writePixel(current.data, 6, 2, 8, [230, 142, 96, 255]);
    writePixel(current.data, 6, 3, 8, [225, 140, 92, 255]);
    writePixel(current.data, 7, 2, 8, [218, 132, 88, 255]);
    writePixel(current.data, 7, 3, 8, [224, 138, 94, 255]);

    const sample = readWebcamHandSample({ current, previous, sensitivity: 1 });

    expect(sample.confidence).toBeGreaterThan(0);
    expect(sample.normalizedX).toBeGreaterThan(0.7);
    expect(sample.normalizedY).toBeLessThan(0.4);
  });

  it("maps normalized hand samples into scene-space centers", () => {
    const center = mapSampleToFieldCenter({
      sample: {
        activePixelRatio: 0.2,
        activity: 0.8,
        confidence: 1,
        gestureConfidence: 1,
        normalizedX: 1,
        normalizedY: 0,
        openness: 0.8,
        pinchStrength: 0.1,
      },
      settings: DEFAULT_WEBCAM_HAND_FIELD_SETTINGS,
    });

    expect(center.centerX).toBeGreaterThan(0);
    expect(center.centerY).toBeGreaterThan(DEFAULT_WEBCAM_HAND_FIELD_SETTINGS.centerY);
    expect(center.centerZ).toBe(DEFAULT_WEBCAM_HAND_FIELD_SETTINGS.centerZ);
  });

  it("clamps hand field settings to safe ranges", () => {
    const settings = clampWebcamHandFieldSettings({
      ...DEFAULT_WEBCAM_HAND_FIELD_SETTINGS,
      confidence: 2,
      displacementMeters: 99,
      gestureInfluence: 99,
      openness: 99,
      pinchStrength: -99,
      radiusMeters: 0,
      secondaryCenterX: 99,
      secondaryCenterY: -99,
      secondaryCenterZ: 99,
      secondaryConfidence: 2,
      secondaryOpenness: 2,
      secondaryPinchStrength: -1,
      smoothing: 2,
    });

    expect(settings.confidence).toBe(1);
    expect(settings.displacementMeters).toBe(8);
    expect(settings.gestureInfluence).toBe(2);
    expect(settings.openness).toBe(1);
    expect(settings.pinchStrength).toBe(0);
    expect(settings.radiusMeters).toBe(0.1);
    expect(settings.secondaryCenterX).toBe(10);
    expect(settings.secondaryCenterY).toBe(-10);
    expect(settings.secondaryCenterZ).toBe(10);
    expect(settings.secondaryConfidence).toBe(1);
    expect(settings.secondaryOpenness).toBe(1);
    expect(settings.secondaryPinchStrength).toBe(0);
    expect(settings.smoothing).toBe(0.95);
  });
});

function createFrame(width: number, height: number) {
  return {
    data: new Uint8ClampedArray(width * height * 4),
    height,
    width,
  };
}

function writePixel(
  data: Uint8ClampedArray,
  x: number,
  y: number,
  width: number,
  rgba: readonly [number, number, number, number],
) {
  const offset = (y * width + x) * 4;
  data[offset] = rgba[0];
  data[offset + 1] = rgba[1];
  data[offset + 2] = rgba[2];
  data[offset + 3] = rgba[3];
}
