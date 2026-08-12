export interface FrequencyRange {
  readonly maxHz: number;
  readonly minHz: number;
}

export function classifyAudioSignal({
  captureStartedAtMs,
  lastSignalAtMs,
  level,
  nowMs,
  silenceDelayMs,
  threshold,
}: {
  readonly captureStartedAtMs: number;
  readonly lastSignalAtMs: number | null;
  readonly level: number;
  readonly nowMs: number;
  readonly silenceDelayMs: number;
  readonly threshold: number;
}): "receiving" | "silent" | "waiting" {
  if (level >= threshold) return "receiving";
  const silenceStartedAtMs = lastSignalAtMs ?? captureStartedAtMs;
  return nowMs - silenceStartedAtMs >= silenceDelayMs ? "silent" : "waiting";
}

export const AUDIO_FREQUENCY_RANGES = {
  bass: { maxHz: 250, minHz: 20 },
  full: { maxHz: 12_000, minHz: 20 },
  mid: { maxHz: 2_000, minHz: 250 },
  treble: { maxHz: 12_000, minHz: 2_000 },
} as const satisfies Record<string, FrequencyRange>;

export function readFrequencyRangeAverage(
  frequencyData: Uint8Array,
  sampleRate: number,
  fftSize: number,
  range: FrequencyRange,
): number {
  const hzPerBin = sampleRate / fftSize;
  const start = clampIndex(Math.floor(range.minHz / hzPerBin), frequencyData.length);
  const end = clampIndex(Math.ceil(range.maxHz / hzPerBin), frequencyData.length);
  if (end <= start) {
    return 0;
  }

  let sum = 0;
  for (let index = start; index < end; index += 1) {
    sum += frequencyData[index] ?? 0;
  }
  return sum / (end - start) / 255;
}

export function smoothAudioLevel(
  previous: number,
  target: number,
  deltaSeconds: number,
  attack: number,
  release: number,
): number {
  const response = target > previous ? attack : release;
  const rate = 2 + Math.min(1, Math.max(0, response)) * 28;
  const blend = 1 - Math.exp(-Math.max(0, deltaSeconds) * rate);
  return previous + (target - previous) * blend;
}

export function writeLogSpectrum(
  target: Float32Array,
  frequencyData: Uint8Array,
  sampleRate: number,
  fftSize: number,
  inputGain: number,
): void {
  const minimumHz = 40;
  const maximumHz = Math.min(12_000, sampleRate / 2);
  for (let index = 0; index < target.length; index += 1) {
    const startT = index / target.length;
    const endT = (index + 1) / target.length;
    const minHz = minimumHz * (maximumHz / minimumHz) ** startT;
    const maxHz = minimumHz * (maximumHz / minimumHz) ** endT;
    const value = readFrequencyRangeAverage(frequencyData, sampleRate, fftSize, { maxHz, minHz });
    target[index] = Math.min(1, Math.max(0, value * inputGain));
  }
}

function clampIndex(index: number, length: number): number {
  return Math.min(length, Math.max(0, index));
}
