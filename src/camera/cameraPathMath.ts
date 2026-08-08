import type {
  CameraKeyframe,
  CameraOutputAspectRatio,
  CameraOutputResolution,
  CameraOutputSettings,
  CameraPathRampMode,
  CameraVector3,
} from "./cameraPathTypes";

export interface InterpolatedCameraFrame {
  readonly fovDegrees: number;
  readonly position: CameraVector3;
  readonly rollDegrees: number;
  readonly target: CameraVector3;
}

export interface CameraTrackSnapshot {
  readonly targetDistanceMeters: number;
  readonly panDegrees: number;
  readonly tiltDegrees: number;
}

const ASPECT_RATIOS: Record<CameraOutputAspectRatio, number> = {
  "1:1": 1,
  "5:4": 5 / 4,
  "9:16": 9 / 16,
  "16:9": 16 / 9,
};

const OUTPUT_LONG_EDGE_PIXELS: Record<CameraOutputResolution, number> = {
  "480p": 854,
  "720p": 1280,
  "1080p": 1920,
  "4k": 3840,
};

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
    const progress = readRampProgress(
      start.rampToNext,
      (timeSeconds - start.timeSeconds) / duration,
    );
    return {
      fovDegrees: lerp(start.fovDegrees, end.fovDegrees, progress),
      position: lerpVector(start.position, end.position, progress),
      rollDegrees: lerp(start.rollDegrees, end.rollDegrees, progress),
      target: lerpVector(start.target, end.target, progress),
    };
  }

  return cloneFrame(lastKeyframe);
}

export function readCameraTrackSnapshot(keyframe: CameraKeyframe): CameraTrackSnapshot {
  const direction = {
    x: keyframe.target.x - keyframe.position.x,
    y: keyframe.target.y - keyframe.position.y,
    z: keyframe.target.z - keyframe.position.z,
  };
  const horizontalLength = Math.hypot(direction.x, direction.z);
  return {
    panDegrees: radiansToDegrees(Math.atan2(direction.x, -direction.z)),
    targetDistanceMeters: Math.max(0.001, Math.hypot(direction.x, direction.y, direction.z)),
    tiltDegrees: radiansToDegrees(Math.atan2(direction.y, horizontalLength)),
  };
}

export function targetFromPanTilt(
  position: CameraVector3,
  panDegrees: number,
  tiltDegrees: number,
  targetDistanceMeters: number,
): CameraVector3 {
  const pan = degreesToRadians(panDegrees);
  const tilt = degreesToRadians(tiltDegrees);
  const horizontalDistance = Math.cos(tilt) * targetDistanceMeters;
  return {
    x: position.x + Math.sin(pan) * horizontalDistance,
    y: position.y + Math.sin(tilt) * targetDistanceMeters,
    z: position.z - Math.cos(pan) * horizontalDistance,
  };
}

export function readOutputDimensions(
  aspectRatio: CameraOutputAspectRatio,
  resolution: CameraOutputResolution,
): Pick<CameraOutputSettings, "height" | "width"> {
  const aspect = ASPECT_RATIOS[aspectRatio];
  const longEdge = OUTPUT_LONG_EDGE_PIXELS[resolution];
  if (aspect >= 1) {
    return {
      height: makeEven(longEdge / aspect),
      width: makeEven(longEdge),
    };
  }

  return {
    height: makeEven(longEdge),
    width: makeEven(longEdge * aspect),
  };
}

export function readRampProgress(mode: CameraPathRampMode, value: number): number {
  const clamped = clamp01(value);
  switch (mode) {
    case "easeIn":
      return clamped * clamped;
    case "easeOut":
      return 1 - (1 - clamped) * (1 - clamped);
    case "easeInOut":
      return clamped * clamped * (3 - 2 * clamped);
    case "hold":
      return clamped >= 1 ? 1 : 0;
    case "continuous":
      return clamped;
  }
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
    rollDegrees: keyframe.rollDegrees,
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

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

function makeEven(value: number): number {
  return Math.max(2, Math.round(value / 2) * 2);
}

function radiansToDegrees(value: number): number {
  return (value * 180) / Math.PI;
}

function degreesToRadians(value: number): number {
  return (value * Math.PI) / 180;
}
