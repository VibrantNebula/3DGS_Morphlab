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
  readonly pitchDegrees: number;
  readonly position: CameraVector3;
  readonly rollDegrees: number;
  readonly yawDegrees: number;
}

const ASPECT_RATIOS: Record<CameraOutputAspectRatio, number> = {
  "1:1": 1,
  "4:3": 4 / 3,
  "4:5": 4 / 5,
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
  pathSmoothness = 0,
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
    const linearPosition = lerpVector(start.position, end.position, progress);
    const curvedPosition = interpolateSmoothPosition(sorted, index, progress);
    return {
      fovDegrees: lerp(start.fovDegrees, end.fovDegrees, progress),
      pitchDegrees: lerpAngleDegrees(start.pitchDegrees, end.pitchDegrees, progress),
      position: lerpVector(linearPosition, curvedPosition, clamp01(pathSmoothness)),
      rollDegrees: lerpAngleDegrees(start.rollDegrees, end.rollDegrees, progress),
      yawDegrees: lerpAngleDegrees(start.yawDegrees, end.yawDegrees, progress),
    };
  }

  return cloneFrame(lastKeyframe);
}

export function readYawPitchFromTarget(
  position: CameraVector3,
  target: CameraVector3,
): { readonly pitchDegrees: number; readonly yawDegrees: number } {
  const direction = {
    x: target.x - position.x,
    y: target.y - position.y,
    z: target.z - position.z,
  };
  const horizontalLength = Math.hypot(direction.x, direction.z);
  return {
    pitchDegrees: radiansToDegrees(Math.atan2(direction.y, horizontalLength)),
    yawDegrees: radiansToDegrees(Math.atan2(direction.x, -direction.z)),
  };
}

export function directionFromYawPitch(yawDegrees: number, pitchDegrees: number): CameraVector3 {
  const yaw = degreesToRadians(yawDegrees);
  const pitch = degreesToRadians(pitchDegrees);
  const horizontalDistance = Math.cos(pitch);
  return {
    x: Math.sin(yaw) * horizontalDistance,
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * horizontalDistance,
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
    pitchDegrees: keyframe.pitchDegrees,
    position: { ...keyframe.position },
    rollDegrees: keyframe.rollDegrees,
    yawDegrees: keyframe.yawDegrees,
  };
}

function lerpVector(start: CameraVector3, end: CameraVector3, progress: number): CameraVector3 {
  return {
    x: lerp(start.x, end.x, progress),
    y: lerp(start.y, end.y, progress),
    z: lerp(start.z, end.z, progress),
  };
}

function interpolateSmoothPosition(
  keyframes: readonly CameraKeyframe[],
  segmentIndex: number,
  progress: number,
): CameraVector3 {
  const p0 = keyframes[Math.max(0, segmentIndex - 1)]?.position;
  const p1 = keyframes[segmentIndex]?.position;
  const p2 = keyframes[segmentIndex + 1]?.position;
  const p3 = keyframes[Math.min(keyframes.length - 1, segmentIndex + 2)]?.position;
  if (!p0 || !p1 || !p2 || !p3 || keyframes.length < 3) {
    return p1 && p2 ? lerpVector(p1, p2, progress) : (p1 ?? p2 ?? { x: 0, y: 0, z: 0 });
  }

  return {
    x: catmullRom(p0.x, p1.x, p2.x, p3.x, progress),
    y: catmullRom(p0.y, p1.y, p2.y, p3.y, progress),
    z: catmullRom(p0.z, p1.z, p2.z, p3.z, progress),
  };
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function lerp(start: number, end: number, progress: number): number {
  return start + (end - start) * progress;
}

function lerpAngleDegrees(start: number, end: number, progress: number): number {
  const delta = ((((end - start) % 360) + 540) % 360) - 180;
  return start + delta * progress;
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
