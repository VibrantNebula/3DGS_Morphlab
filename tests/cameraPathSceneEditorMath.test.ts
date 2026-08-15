import { describe, expect, it } from "vitest";
import {
  applyCameraKeyframeDragDelta,
  cameraKeyframePoseDiffers,
  nudgeCameraKeyframePosition,
  nudgeCameraKeyframeRotation,
  readFirstPersonHiddenKeyframes,
  readScrubbedNumber,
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

  it("detects unsaved camera pose movement with wrapped-angle tolerance", () => {
    expect(
      cameraKeyframePoseDiffers(frame, { ...frame, position: { ...frame.position, x: 1.2 } }),
    ).toBe(true);
    expect(
      cameraKeyframePoseDiffers({ ...frame, yawDegrees: 180 }, { ...frame, yawDegrees: -180 }),
    ).toBe(false);
    expect(cameraKeyframePoseDiffers(frame, { ...frame, fovDegrees: 61 })).toBe(true);
  });

  it("scrubs numeric fields in both pointer axes and respects bounds", () => {
    expect(
      readScrubbedNumber({
        deltaX: 20,
        deltaY: -10,
        sensitivity: 0.02,
        startValue: 1,
        step: 0.01,
      }),
    ).toBe(1.6);
    expect(
      readScrubbedNumber({
        deltaX: -100,
        deltaY: 0,
        min: -5,
        sensitivity: 0.25,
        startValue: 0,
        step: 0.01,
      }),
    ).toBe(-5);
  });

  it("hides the active first-person camera and the transition destination", () => {
    const keyframes = [
      { ...frame, id: "start", timeSeconds: 0 },
      { ...frame, id: "middle", timeSeconds: 2 },
      { ...frame, id: "end", timeSeconds: 4 },
    ];

    expect([...readFirstPersonHiddenKeyframes(keyframes, 0)]).toEqual(["start", "middle"]);
    expect([...readFirstPersonHiddenKeyframes(keyframes, 3)]).toEqual(["middle", "end"]);
    expect([...readFirstPersonHiddenKeyframes(keyframes, 4)]).toEqual(["end"]);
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
