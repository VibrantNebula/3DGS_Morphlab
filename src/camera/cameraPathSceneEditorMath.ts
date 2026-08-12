import type { CameraKeyframe, CameraVector3 } from "./cameraPathTypes";

export type CameraSceneTransformAxis = "x" | "y" | "z";
export type CameraSceneRotationAxis = "pitchDegrees" | "rollDegrees" | "yawDegrees";

const POSITION_NUDGE_METERS = 0.25;
const ROTATION_NUDGE_DEGREES = 5;

export function nudgeCameraKeyframePosition(
  keyframe: CameraKeyframe,
  axis: CameraSceneTransformAxis,
  direction: -1 | 1,
): CameraVector3 {
  return {
    ...keyframe.position,
    [axis]: round(keyframe.position[axis] + direction * POSITION_NUDGE_METERS),
  };
}

export function nudgeCameraKeyframeRotation(
  keyframe: CameraKeyframe,
  axis: CameraSceneRotationAxis,
  direction: -1 | 1,
): Pick<CameraKeyframe, CameraSceneRotationAxis> {
  return {
    [axis]: clampRotation(axis, keyframe[axis] + direction * ROTATION_NUDGE_DEGREES),
  } as Pick<CameraKeyframe, CameraSceneRotationAxis>;
}

export function applyCameraKeyframeDragDelta({
  axis,
  deltaPixels,
  keyframe,
}: {
  readonly axis: CameraSceneTransformAxis | CameraSceneRotationAxis;
  readonly deltaPixels: number;
  readonly keyframe: CameraKeyframe;
}): Partial<CameraKeyframe> {
  if (axis === "x" || axis === "y" || axis === "z") {
    const meters = deltaPixels * 0.01;
    return {
      position: {
        ...keyframe.position,
        [axis]: round(keyframe.position[axis] + meters),
      },
    };
  }

  return {
    [axis]: clampRotation(axis, keyframe[axis] + deltaPixels * 0.18),
  };
}

function clampRotation(axis: CameraSceneRotationAxis, value: number): number {
  if (axis === "pitchDegrees") {
    return round(Math.min(89, Math.max(-89, value)));
  }
  return round(wrapDegrees(value));
}

function wrapDegrees(value: number): number {
  return ((((value + 180) % 360) + 360) % 360) - 180;
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}
