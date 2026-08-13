import type {
  CinematicEffectClip,
  CinematicEffectKeyframe,
  CinematicEffectKind,
  CinematicEffectSnapshot,
} from "./cameraPathTypes";

export interface InterpolatedCinematicEffectFrame {
  readonly clipId: string;
  readonly kind: CinematicEffectKind;
  readonly snapshot: CinematicEffectSnapshot;
}

export function readCinematicEffectFrame(
  clips: readonly CinematicEffectClip[],
  timeSeconds: number,
): InterpolatedCinematicEffectFrame | null {
  const activeClips = [...clips]
    .sort((left, right) => left.startTimeSeconds - right.startTimeSeconds)
    .filter(
      (clip) =>
        timeSeconds >= clip.startTimeSeconds - 0.0001 &&
        timeSeconds <= clip.endTimeSeconds + 0.0001,
    );
  const active = activeClips[activeClips.length - 1];
  if (!active || active.keyframes.length === 0) return null;

  return {
    clipId: active.id,
    kind: active.kind,
    snapshot: interpolateEffectSnapshot(active.keyframes, timeSeconds),
  };
}

export function interpolateEffectSnapshot(
  keyframes: readonly CinematicEffectKeyframe[],
  timeSeconds: number,
): CinematicEffectSnapshot {
  const sorted = [...keyframes].sort((left, right) => left.timeSeconds - right.timeSeconds);
  const first = sorted[0];
  if (!first) {
    throw new Error("An effect clip needs at least one keyframe.");
  }
  if (timeSeconds <= first.timeSeconds || sorted.length === 1) {
    return structuredClone(first.snapshot);
  }

  const nextIndex = sorted.findIndex((keyframe) => keyframe.timeSeconds >= timeSeconds);
  if (nextIndex < 0) {
    return structuredClone(sorted[sorted.length - 1]?.snapshot ?? first.snapshot);
  }
  const right = sorted[nextIndex] ?? first;
  const left = sorted[Math.max(0, nextIndex - 1)] ?? first;
  const span = Math.max(0.0001, right.timeSeconds - left.timeSeconds);
  const mix = clamp((timeSeconds - left.timeSeconds) / span, 0, 1);
  return interpolateValue(left.snapshot, right.snapshot, mix) as CinematicEffectSnapshot;
}

export function sortCinematicEffectClips(
  clips: readonly CinematicEffectClip[],
): readonly CinematicEffectClip[] {
  return [...clips]
    .map((clip) => ({
      ...clip,
      keyframes: [...clip.keyframes].sort((left, right) => left.timeSeconds - right.timeSeconds),
    }))
    .sort((left, right) => left.startTimeSeconds - right.startTimeSeconds);
}

function interpolateValue(left: unknown, right: unknown, mix: number): unknown {
  if (typeof left === "number" && typeof right === "number") {
    return left + (right - left) * mix;
  }
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.map((value, index) => interpolateValue(value, right[index], mix));
  }
  if (isRecord(left) && isRecord(right)) {
    return Object.fromEntries(
      Object.keys(left).map((key) => [key, interpolateValue(left[key], right[key], mix)]),
    );
  }
  return structuredClone(mix >= 1 ? right : left);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
