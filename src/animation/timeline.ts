export type TimelinePlaybackMode = "boomerang" | "cosineLoop" | "loop" | "once" | "seamlessLoop";

export function readTimelineProgress({
  durationSeconds,
  elapsedSeconds,
  playbackMode,
}: {
  readonly durationSeconds: number;
  readonly elapsedSeconds: number;
  readonly playbackMode: TimelinePlaybackMode;
}): number {
  const safeDuration = Math.max(0.25, durationSeconds);
  if (playbackMode === "loop" || playbackMode === "seamlessLoop" || playbackMode === "cosineLoop") {
    return (elapsedSeconds % safeDuration) / safeDuration;
  }

  if (playbackMode === "boomerang") {
    const cyclePosition = (elapsedSeconds % (safeDuration * 2)) / safeDuration;
    return cyclePosition <= 1 ? cyclePosition : 2 - cyclePosition;
  }

  return clamp(elapsedSeconds / safeDuration, 0, 1);
}

export function readAnimatedTimelineProgress({
  playbackMode,
  progress,
}: {
  readonly playbackMode: TimelinePlaybackMode;
  readonly progress: number;
}): number {
  const clampedProgress = clamp(progress, 0, 1);
  if (playbackMode === "cosineLoop") {
    return 0.5 + 0.45 * Math.sin(clampedProgress * Math.PI * 2);
  }
  return smoothstep(0, 1, clampedProgress);
}

export function readTimelineEffectIntensity({
  playbackMode,
  progress,
}: {
  readonly playbackMode: TimelinePlaybackMode;
  readonly progress: number;
}): number {
  if (playbackMode !== "seamlessLoop") {
    return 1;
  }

  const minimumSeamIntensity = 0.35;
  const fadeWindow = 0.1;
  const clampedProgress = clamp(progress, 0, 1);
  const fadeIn = smoothstep(0, fadeWindow, clampedProgress);
  const fadeOut = 1 - smoothstep(1 - fadeWindow, 1, clampedProgress);
  return lerp(minimumSeamIntensity, 1, fadeIn * fadeOut);
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(start: number, end: number, progress: number): number {
  return start + (end - start) * progress;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}
