import { describe, expect, it } from "vitest";
import { interpolateCameraPath } from "../src/camera/cameraPathMath";
import type { CameraKeyframe } from "../src/camera/cameraPathTypes";

describe("cameraPathMath", () => {
  it("interpolates camera position, target, and fov between keyframes", () => {
    const keyframes: readonly CameraKeyframe[] = [
      {
        fovDegrees: 70,
        id: "start",
        position: { x: 0, y: 1, z: 2 },
        target: { x: 0, y: 1, z: -3 },
        timeSeconds: 0,
      },
      {
        fovDegrees: 90,
        id: "end",
        position: { x: 10, y: 3, z: 4 },
        target: { x: 5, y: 1, z: -1 },
        timeSeconds: 10,
      },
    ];

    const midpoint = interpolateCameraPath(keyframes, 5);

    expect(midpoint?.fovDegrees).toBe(80);
    expect(midpoint?.position).toEqual({ x: 5, y: 2, z: 3 });
    expect(midpoint?.target).toEqual({ x: 2.5, y: 1, z: -2 });
  });

  it("clamps outside the keyframe time range", () => {
    const keyframes: readonly CameraKeyframe[] = [
      {
        fovDegrees: 70,
        id: "start",
        position: { x: 0, y: 0, z: 0 },
        target: { x: 0, y: 0, z: -1 },
        timeSeconds: 2,
      },
    ];

    expect(interpolateCameraPath(keyframes, 0)?.position).toEqual({ x: 0, y: 0, z: 0 });
    expect(interpolateCameraPath([], 0)).toBeNull();
  });
});
