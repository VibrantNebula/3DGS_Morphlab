import { describe, expect, it, vi } from "vitest";
import {
  INITIAL_FRACTAL_REVEAL,
  configureInitialFractalReveal,
  readInitialFractalRevealProgress,
} from "../src/morphEffects/initialFractalReveal";
import { DEFAULT_MORPH_EFFECT_SETTINGS } from "../src/morphEffects/morphEffectDefaults";
import type { MorphEffectsState } from "../src/morphEffects/morphEffectTypes";

describe("initial Fractal Reveal", () => {
  it("configures the first scene as a reveal from black", () => {
    const calls: string[] = [];
    const state = createMorphEffectsRecorder(calls);

    configureInitialFractalReveal(state, "house");

    expect(calls).toEqual([
      "pause",
      "setValue:targetSceneId:house",
      "setValue:sourceMode:black",
      "setValue:maskMode:domainWarp",
      "setValue:playbackCurve:once",
      "setValue:idleAnimationAmount:1",
      "setValue:experimentalFractalDisplacementEnabled:false",
      "seekProgress:0",
      "setValue:enabled:true",
    ]);
  });

  it("eases from black and holds precisely at 30 percent", () => {
    expect(readInitialFractalRevealProgress(0)).toBe(0);
    expect(readInitialFractalRevealProgress(INITIAL_FRACTAL_REVEAL.durationMs / 2)).toBeGreaterThan(
      0.2,
    );
    expect(readInitialFractalRevealProgress(INITIAL_FRACTAL_REVEAL.durationMs)).toBe(0.3);
    expect(readInitialFractalRevealProgress(INITIAL_FRACTAL_REVEAL.durationMs * 2)).toBe(0.3);
  });
});

function createMorphEffectsRecorder(calls: string[]): MorphEffectsState {
  return {
    getSettings: () => DEFAULT_MORPH_EFFECT_SETTINGS,
    pause: vi.fn(() => calls.push("pause")),
    play: vi.fn(() => calls.push("play")),
    reset: vi.fn(() => calls.push("reset")),
    seekProgress: vi.fn((progress) => calls.push(`seekProgress:${progress}`)),
    setValue: vi.fn((field, value) => calls.push(`setValue:${String(field)}:${String(value)}`)),
    settings: DEFAULT_MORPH_EFFECT_SETTINGS,
    subscribeSettings: vi.fn(() => () => undefined),
    tick: vi.fn(),
  };
}
