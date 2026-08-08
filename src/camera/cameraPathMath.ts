import type { CameraKeyframe, CameraVector3 } from "./cameraPathTypes";

export interface InterpolatedCameraFrame {
  readonly fovDegrees: number;
  readonly position: CameraVector3;
  readonly target: CameraVector3;
}

export function interpolateCameraPath(
  keyframes: readonly CameraKeyframe[],
  timeSeconds: number,
): InterpolatedCameraFrame | null {
  if (keyframes.length === 0) {
    return null;
  }

  const sorted = [...keyframes].sort((left, right) => left.timeSeconds - right.timeSeconds);
  const firstKeyframe = sorted[0];
  if (!firstKeyframe) {
    return null;
  }

  if (sorted.length === 1 || timeSeconds <= firstKeyframe.timeSeconds) {
    return cloneFrame(firstKeyframe);
  }

  const lastKeyframe = sorted[sorted.length - 1] ?? firstKeyframe;
  if (timeSeconds >= lastKeyframe.timeSeconds) {
    return cloneFrame(lastKeyframe);
  }

  for (let index = 0; index < sorted.length - 1; index += 1) {
    const start = sorted[index];
    const end = sorted[index + 1];
    if (!start || !end) {
      continue;
    }

    if (timeSeconds < start.timeSeconds || timeSeconds > end.timeSeconds) {
      continue;
    }

    const duration = Math.max(0.0001, end.timeSeconds - start.timeSeconds);
    const progress = smoothstep((timeSeconds - start.timeSeconds) / duration);
    return {
      fovDegrees: lerp(start.fovDegrees, end.fovDegrees, progress),
      position: lerpVector(start.position, end.position, progress),
      target: lerpVector(start.target, end.target, progress),
    };
  }

  return cloneFrame(lastKeyframe);
}

export function sortCameraKeyframes(
  keyframes: readonly CameraKeyframe[],
): readonly CameraKeyframe[] {
  return [...keyframes].sort((left, right) => left.timeSeconds - right.timeSeconds);
}

function cloneFrame(keyframe: CameraKeyframe): InterpolatedCameraFrame {
  return {
    fovDegrees: keyframe.fovDegrees,
    position: { ...keyframe.position },
    target: { ...keyframe.target },
  };
}

function lerpVector(start: CameraVector3, end: CameraVector3, progress: number): CameraVector3 {
  return {
    x: lerp(start.x, end.x, progress),
    y: lerp(start.y, end.y, progress),
    z: lerp(start.z, end.z, progress),
  };
}

function lerp(start: number, end: number, progress: number): number {
  return start + (end - start) * progress;
}

function smoothstep(value: number): number {
  const clamped = Math.min(1, Math.max(0, value));
  return clamped * clamped * (3 - 2 * clamped);
}
