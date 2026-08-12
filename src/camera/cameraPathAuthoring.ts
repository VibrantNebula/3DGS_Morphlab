import { sortCameraKeyframes } from "./cameraPathMath";
import type { CameraKeyframe } from "./cameraPathTypes";

export type CameraKeyframeInsertResult =
  | {
      readonly keyframe: CameraKeyframe;
      readonly keyframes: readonly CameraKeyframe[];
      readonly kind: "added" | "updated";
    }
  | {
      readonly keyframe: null;
      readonly keyframes: readonly CameraKeyframe[];
      readonly kind: "limit";
    };

export function insertCameraKeyframeAtPlayhead({
  captured,
  fps,
  keyframes,
  maxKeyframes,
  playheadTimeSeconds,
}: {
  readonly captured: CameraKeyframe;
  readonly fps: number;
  readonly keyframes: readonly CameraKeyframe[];
  readonly maxKeyframes: number;
  readonly playheadTimeSeconds: number;
}): CameraKeyframeInsertResult {
  const existing = findCameraKeyframeAtTime(keyframes, playheadTimeSeconds, fps);
  if (existing) {
    const updated = {
      ...captured,
      id: existing.id,
      timeSeconds: existing.timeSeconds,
    };
    return {
      keyframe: updated,
      keyframes: sortCameraKeyframes(
        keyframes.map((keyframe) => (keyframe.id === existing.id ? updated : keyframe)),
      ),
      kind: "updated",
    };
  }

  if (keyframes.length >= maxKeyframes) {
    return { keyframe: null, keyframes, kind: "limit" };
  }

  const added = { ...captured, timeSeconds: playheadTimeSeconds };
  return {
    keyframe: added,
    keyframes: sortCameraKeyframes([...keyframes, added]),
    kind: "added",
  };
}

export function findCameraKeyframeAtTime(
  keyframes: readonly CameraKeyframe[],
  timeSeconds: number,
  fps: number,
): CameraKeyframe | null {
  const tolerance = Math.max(0.001, 0.5 / Math.max(1, fps));
  return (
    keyframes.find((keyframe) => Math.abs(keyframe.timeSeconds - timeSeconds) <= tolerance) ?? null
  );
}
