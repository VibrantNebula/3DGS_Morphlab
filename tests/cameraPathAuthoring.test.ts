import { describe, expect, it } from "vitest";
import { insertCameraKeyframeAtPlayhead } from "../src/camera/cameraPathAuthoring";
import type { CameraKeyframe } from "../src/camera/cameraPathTypes";

describe("camera path authoring", () => {
  it("adds every keyframe at the selected playhead time", () => {
    const first = insertCameraKeyframeAtPlayhead({
      captured: frame("first", 99),
      fps: 30,
      keyframes: [],
      maxKeyframes: 12,
      playheadTimeSeconds: 0,
    });
    const second = insertCameraKeyframeAtPlayhead({
      captured: frame("second", 99),
      fps: 30,
      keyframes: first.keyframes,
      maxKeyframes: 12,
      playheadTimeSeconds: 2.5,
    });

    expect(first.keyframe?.timeSeconds).toBe(0);
    expect(second.keyframe?.timeSeconds).toBe(2.5);
    expect(second.keyframes.map((keyframe) => keyframe.timeSeconds)).toEqual([0, 2.5]);
  });

  it("updates the pose at an occupied playhead instead of creating a duplicate", () => {
    const existing = frame("existing", 2.5);
    const captured = { ...frame("new-id", 0), position: { x: 8, y: 3, z: -2 } };
    const result = insertCameraKeyframeAtPlayhead({
      captured,
      fps: 30,
      keyframes: [existing],
      maxKeyframes: 12,
      playheadTimeSeconds: 2.5,
    });

    expect(result.kind).toBe("updated");
    expect(result.keyframes).toHaveLength(1);
    expect(result.keyframe?.id).toBe("existing");
    expect(result.keyframe?.position).toEqual({ x: 8, y: 3, z: -2 });
  });
});

function frame(id: string, timeSeconds: number): CameraKeyframe {
  return {
    fovDegrees: 75,
    id,
    pitchDegrees: 0,
    position: { x: 0, y: 0, z: 0 },
    rampToNext: "continuous",
    rollDegrees: 0,
    timeSeconds,
    yawDegrees: 0,
  };
}
