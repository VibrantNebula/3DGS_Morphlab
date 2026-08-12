import { describe, expect, it } from "vitest";
import { DEFAULT_AUDIO_REACTIVE_SETTINGS } from "../src/audio/audioReactiveDefaults";
import {
  classifyAudioSignal,
  readFrequencyRangeAverage,
  readFrequencyRangeEnergy,
  readTransientTarget,
  shapeAudioEnergy,
  smoothAudioLevel,
  writeLogSpectrum,
} from "../src/audio/audioReactiveMath";

describe("audioReactiveMath", () => {
  it("averages only bins inside the requested frequency range", () => {
    const frequencyData = new Uint8Array([0, 0, 255, 127, 0, 0]);

    expect(
      readFrequencyRangeAverage(frequencyData, 1024, 1024, { minHz: 2, maxHz: 4 }),
    ).toBeCloseTo((255 + 127) / 2 / 255);
  });

  it("uses the faster attack response and slower release response", () => {
    const attack = smoothAudioLevel(0, 1, 1 / 60, 1, 0);
    const release = smoothAudioLevel(1, 0, 1 / 60, 1, 0);

    expect(attack).toBeGreaterThan(1 - release);
    expect(attack).toBeGreaterThan(0);
    expect(release).toBeLessThan(1);
  });

  it("writes a bounded logarithmic spectrum into a reusable target", () => {
    const target = new Float32Array(16);
    const frequencyData = new Uint8Array(512).fill(255);

    writeLogSpectrum(target, frequencyData, 48_000, 1024, 2);

    expect([...target]).toHaveLength(16);
    expect([...target].every((value) => value > 0.99 && value <= 1)).toBe(true);
  });

  it("keeps narrow spectral peaks meaningful instead of averaging them away", () => {
    const frequencyData = new Uint8Array(32);
    frequencyData[4] = 255;
    const range = { maxHz: 6, minHz: 2 };

    const average = readFrequencyRangeAverage(frequencyData, 32, 32, range);
    const energy = readFrequencyRangeEnergy(frequencyData, 32, 32, range);

    expect(energy).toBeGreaterThan(average);
    expect(shapeAudioEnergy(energy, 1.8)).toBeGreaterThan(energy);
  });

  it("turns rising energy into a stronger transient than steady energy", () => {
    const arrival = readTransientTarget(0.05, 0.65, 1.35);
    const sustain = readTransientTarget(0.62, 0.65, 1.35);

    expect(arrival).toBeGreaterThan(sustain * 4);
    expect(arrival).toBeLessThanOrEqual(1);
  });

  it("keeps audio-reactive displacement color neutral by default", () => {
    expect(DEFAULT_AUDIO_REACTIVE_SETTINGS.colorIntensity).toBe(0);
  });

  it("distinguishes an arriving signal from a connected but silent stream", () => {
    const common = {
      captureStartedAtMs: 1_000,
      lastSignalAtMs: null,
      silenceDelayMs: 2_500,
      threshold: 0.005,
    };

    expect(classifyAudioSignal({ ...common, level: 0, nowMs: 3_000 })).toBe("waiting");
    expect(classifyAudioSignal({ ...common, level: 0, nowMs: 3_500 })).toBe("silent");
    expect(classifyAudioSignal({ ...common, level: 0.02, nowMs: 3_500 })).toBe("receiving");
    expect(classifyAudioSignal({ ...common, lastSignalAtMs: 3_000, level: 0, nowMs: 4_000 })).toBe(
      "waiting",
    );
  });
});
