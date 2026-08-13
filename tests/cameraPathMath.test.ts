import { describe, expect, it } from "vitest";
import {
  directionFromYawPitch,
  interpolateCameraPath,
  readOutputDimensions,
  readRampProgress,
  readYawPitchFromTarget,
} from "../src/camera/cameraPathMath";
import type { CameraKeyframe } from "../src/camera/cameraPathTypes";

describe("cameraPathMath", () => {
  it("interpolates camera position, rotation, and fov between keyframes", () => {
    const keyframes: readonly CameraKeyframe[] = [
      {
        fovDegrees: 70,
        id: "start",
        pitchDegrees: -10,
        position: { x: 0, y: 1, z: 2 },
        rampToNext: "continuous",
        rollDegrees: 0,
        timeSeconds: 0,
        yawDegrees: 170,
      },
      {
        fovDegrees: 90,
        id: "end",
        pitchDegrees: 10,
        position: { x: 10, y: 3, z: 4 },
        rampToNext: "continuous",
        rollDegrees: 10,
        timeSeconds: 10,
        yawDegrees: -170,
      },
    ];

    const midpoint = interpolateCameraPath(keyframes, 5);

    expect(midpoint?.fovDegrees).toBe(80);
    expect(midpoint?.position).toEqual({ x: 5, y: 2, z: 3 });
    expect(midpoint?.pitchDegrees).toBe(0);
    expect(midpoint?.rollDegrees).toBe(5);
    expect(midpoint?.yawDegrees).toBe(180);
  });

  it("clamps outside the keyframe time range", () => {
    const keyframes: readonly CameraKeyframe[] = [
      {
        fovDegrees: 70,
        id: "start",
        pitchDegrees: 0,
        position: { x: 0, y: 0, z: 0 },
        rampToNext: "continuous",
        rollDegrees: 0,
        timeSeconds: 2,
        yawDegrees: 0,
      },
    ];

    expect(interpolateCameraPath(keyframes, 0)?.position).toEqual({ x: 0, y: 0, z: 0 });
    expect(interpolateCameraPath([], 0)).toBeNull();
  });

  it("keeps continuous ramps linear by default", () => {
    expect(readRampProgress("continuous", 0.5)).toBe(0.5);
    expect(readRampProgress("easeInOut", 0.5)).toBe(0.5);
    expect(readRampProgress("easeIn", 0.5)).toBe(0.25);
    expect(readRampProgress("easeOut", 0.5)).toBe(0.75);
  });

  it("blends camera positions from linear rails to a smoothed curve", () => {
    const keyframes: readonly CameraKeyframe[] = [
      {
        fovDegrees: 70,
        id: "a",
        pitchDegrees: 0,
        position: { x: 0, y: 0, z: 0 },
        rampToNext: "continuous",
        rollDegrees: 0,
        timeSeconds: 0,
        yawDegrees: 0,
      },
      {
        fovDegrees: 70,
        id: "b",
        pitchDegrees: 0,
        position: { x: 4, y: 0, z: 0 },
        rampToNext: "continuous",
        rollDegrees: 0,
        timeSeconds: 2,
        yawDegrees: 0,
      },
      {
        fovDegrees: 70,
        id: "c",
        pitchDegrees: 0,
        position: { x: 4, y: 4, z: 0 },
        rampToNext: "continuous",
        rollDegrees: 0,
        timeSeconds: 4,
        yawDegrees: 0,
      },
      {
        fovDegrees: 70,
        id: "d",
        pitchDegrees: 0,
        position: { x: 8, y: 4, z: 0 },
        rampToNext: "continuous",
        rollDegrees: 0,
        timeSeconds: 6,
        yawDegrees: 0,
      },
    ];

    const linear = interpolateCameraPath(keyframes, 2.5, 0);
    const smooth = interpolateCameraPath(keyframes, 2.5, 1);

    expect(linear?.position).toEqual({ x: 4, y: 1, z: 0 });
    expect(smooth?.position.x).not.toBeCloseTo(linear?.position.x ?? 0);
    expect(smooth?.position.y).not.toBeCloseTo(linear?.position.y ?? 0);
  });

  it("round-trips explicit yaw and pitch through a camera direction", () => {
    const direction = directionFromYawPitch(90, 30);
    const orientation = readYawPitchFromTarget(
      { x: 2, y: 3, z: 4 },
      {
        x: 2 + direction.x,
        y: 3 + direction.y,
        z: 4 + direction.z,
      },
    );

    expect(orientation.yawDegrees).toBeCloseTo(90);
    expect(orientation.pitchDegrees).toBeCloseTo(30);
  });

  it("reads output dimensions for common framing presets", () => {
    expect(readOutputDimensions("16:9", "1080p")).toEqual({ height: 1080, width: 1920 });
    expect(readOutputDimensions("9:16", "1080p")).toEqual({ height: 1920, width: 1080 });
    expect(readOutputDimensions("1:1", "720p")).toEqual({ height: 1280, width: 1280 });
    expect(readOutputDimensions("4:5", "1080p")).toEqual({ height: 1920, width: 1536 });
    expect(readOutputDimensions("5:4", "1080p")).toEqual({ height: 1536, width: 1920 });
    expect(readOutputDimensions("4:3", "720p")).toEqual({ height: 960, width: 1280 });
  });
});
