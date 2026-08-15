import type { CameraKeyframe, CameraVector3 } from "./cameraPathTypes";

export type CameraSceneTransformAxis = "x" | "y" | "z";
export type CameraSceneRotationAxis = "pitchDegrees" | "rollDegrees" | "yawDegrees";

const POSITION_NUDGE_METERS = 0.25;
const ROTATION_NUDGE_DEGREES = 5;

export function cameraKeyframePoseDiffers(
  expected: CameraKeyframe,
  current: CameraKeyframe,
  tolerance = 0.002,
): boolean {
  return (
    Math.abs(expected.position.x - current.position.x) > tolerance ||
    Math.abs(expected.position.y - current.position.y) > tolerance ||
    Math.abs(expected.position.z - current.position.z) > tolerance ||
    angleDistance(expected.yawDegrees, current.yawDegrees) > tolerance ||
    angleDistance(expected.pitchDegrees, current.pitchDegrees) > tolerance ||
    angleDistance(expected.rollDegrees, current.rollDegrees) > tolerance ||
    Math.abs(expected.fovDegrees - current.fovDegrees) > tolerance
  );
}

export function readScrubbedNumber({
  deltaX,
  deltaY,
  max = Number.POSITIVE_INFINITY,
  min = Number.NEGATIVE_INFINITY,
  sensitivity,
  startValue,
  step,
}: {
  readonly deltaX: number;
  readonly deltaY: number;
  readonly max?: number;
  readonly min?: number;
  readonly sensitivity: number;
  readonly startValue: number;
  readonly step: number;
}): number {
  const rawValue = startValue + (deltaX - deltaY) * sensitivity;
  const snappedValue = step > 0 ? Math.round(rawValue / step) * step : rawValue;
  return Math.min(max, Math.max(min, Number(snappedValue.toFixed(6))));
}

export function readFirstPersonHiddenKeyframes(
  keyframes: readonly CameraKeyframe[],
  timeSeconds: number,
): Set<string> {
  const hidden = new Set<string>();
  if (keyframes.length === 0) return hidden;

  const nextIndex = keyframes.findIndex((keyframe) => keyframe.timeSeconds > timeSeconds + 0.0001);
  if (nextIndex === -1) {
    hidden.add(keyframes[keyframes.length - 1]?.id ?? "");
  } else if (nextIndex === 0) {
    hidden.add(keyframes[0]?.id ?? "");
  } else {
    hidden.add(keyframes[nextIndex - 1]?.id ?? "");
    hidden.add(keyframes[nextIndex]?.id ?? "");
  }
  hidden.delete("");
  return hidden;
}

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

function angleDistance(left: number, right: number): number {
  return Math.abs(wrapDegrees(left - right));
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}
