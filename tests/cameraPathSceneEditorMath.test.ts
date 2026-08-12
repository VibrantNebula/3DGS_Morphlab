import { describe, expect, it } from "vitest";
import {
  applyCameraKeyframeDragDelta,
  nudgeCameraKeyframePosition,
  nudgeCameraKeyframeRotation,
} from "../src/camera/cameraPathSceneEditorMath";
import type { CameraKeyframe } from "../src/camera/cameraPathTypes";

describe("camera path scene editor math", () => {
  it("nudges selected keyframe position by stable authoring increments", () => {
    expect(nudgeCameraKeyframePosition(frame, "x", 1)).toEqual({ x: 1.25, y: 2, z: 3 });
    expect(nudgeCameraKeyframePosition(frame, "z", -1)).toEqual({ x: 1, y: 2, z: 2.75 });
  });

  it("nudges rotations with pitch clamping and yaw wrapping", () => {
    expect(nudgeCameraKeyframeRotation({ ...frame, pitchDegrees: 88 }, "pitchDegrees", 1)).toEqual({
      pitchDegrees: 89,
    });
    expect(nudgeCameraKeyframeRotation({ ...frame, yawDegrees: 179 }, "yawDegrees", 1)).toEqual({
      yawDegrees: -176,
    });
  });

  it("maps pointer drag deltas into position and rotation updates", () => {
    expect(applyCameraKeyframeDragDelta({ axis: "y", deltaPixels: 20, keyframe: frame })).toEqual({
      position: { x: 1, y: 2.2, z: 3 },
    });
    expect(
      applyCameraKeyframeDragDelta({ axis: "rollDegrees", deltaPixels: -10, keyframe: frame }),
    ).toEqual({
      rollDegrees: -1.8,
    });
  });
});

const frame: CameraKeyframe = {
  fovDegrees: 60,
  id: "frame",
  pitchDegrees: 0,
  position: { x: 1, y: 2, z: 3 },
  rampToNext: "continuous",
  rollDegrees: 0,
  timeSeconds: 0,
  yawDegrees: 0,
};
