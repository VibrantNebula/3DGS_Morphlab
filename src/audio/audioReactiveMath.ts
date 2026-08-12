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

export function readFrequencyRangeEnergy(
  frequencyData: Uint8Array,
  sampleRate: number,
  fftSize: number,
  range: FrequencyRange,
): number {
  const hzPerBin = sampleRate / fftSize;
  const start = clampIndex(Math.floor(range.minHz / hzPerBin), frequencyData.length);
  const end = clampIndex(Math.ceil(range.maxHz / hzPerBin), frequencyData.length);
  if (end <= start) return 0;

  let sum = 0;
  let sumSquares = 0;
  let peak = 0;
  for (let index = start; index < end; index += 1) {
    const normalized = (frequencyData[index] ?? 0) / 255;
    sum += normalized;
    sumSquares += normalized * normalized;
    peak = Math.max(peak, normalized);
  }
  const count = end - start;
  const average = sum / count;
  const rms = Math.sqrt(sumSquares / count);
  return clamp(average * 0.15 + rms * 0.55 + peak * 0.3, 0, 1);
}

export function shapeAudioEnergy(rawEnergy: number, inputGain: number): number {
  const noiseFloor = 0.012;
  const normalized = clamp((rawEnergy - noiseFloor) / (1 - noiseFloor), 0, 1);
  return clamp(1 - Math.exp(-normalized * Math.max(0, inputGain) * 2.4), 0, 1);
}

export function readTransientTarget(
  previousLevel: number,
  nextLevel: number,
  punch: number,
): number {
  const rise = Math.max(0, nextLevel - previousLevel);
  return clamp(rise * Math.max(0, punch) * 4.5 + nextLevel * 0.08, 0, 1);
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
    const value = readFrequencyRangeEnergy(frequencyData, sampleRate, fftSize, { maxHz, minHz });
    target[index] = shapeAudioEnergy(value, inputGain);
  }
}

function clampIndex(index: number, length: number): number {
  return Math.min(length, Math.max(0, index));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
