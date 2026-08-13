export function timeSecondsToFrame(timeSeconds: number, fps: number): number {
  return Math.max(0, Math.round(timeSeconds * safeFps(fps)));
}

export function frameToTimeSeconds(frame: number, fps: number): number {
  return Math.max(0, Math.round(frame) / safeFps(fps));
}

export function readTimelineFrameCount(durationSeconds: number, fps: number): number {
  return Math.max(1, Math.round(durationSeconds * safeFps(fps)));
}

export function formatFrameTimeLabel(timeSeconds: number, fps: number): string {
  return `${timeSecondsToFrame(timeSeconds, fps)}f/${formatSeconds(timeSeconds)}`;
}

function formatSeconds(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) {
    return `${rounded}s`;
  }
  return `${rounded.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}s`;
}

function safeFps(value: number): number {
  return Math.max(1, Math.round(Number.isFinite(value) ? value : 30));
}
