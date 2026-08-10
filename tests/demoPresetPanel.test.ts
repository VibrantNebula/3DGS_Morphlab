import { describe, expect, it, vi } from "vitest";
import { DEFAULT_MORPH_EFFECT_SETTINGS } from "../src/morphEffects/morphEffectDefaults";
import type { MorphEffectsState } from "../src/morphEffects/morphEffectTypes";
import { applyMorphDemoCycle } from "../src/demo/DemoPresetPanel";

describe("DemoPresetPanel", () => {
  it("restarts Fractal Reveal demo cycles from black at zero progress", () => {
    const calls: string[] = [];
    const morphEffects = createMorphEffectsRecorder(calls);

    applyMorphDemoCycle({
      direction: 1,
      mode: "morphReveal",
      morphEffects,
      settings: {
        idleAnimationAmount: 1,
        maskMode: "girihTiles",
        progress: 0.64,
      },
    });

    expect(calls).toEqual([
      "pause",
      "setValue:sourceMode:black",
      "setValue:maskMode:breathingGirihLattice",
      "setValue:enabled:true",
      "seekProgress:0",
      "play",
    ]);
  });

  it("keeps idle morph demo cycles manual for pattern browsing", () => {
    const calls: string[] = [];
    const morphEffects = createMorphEffectsRecorder(calls);

    applyMorphDemoCycle({
      direction: 1,
      mode: "instant",
      morphEffects,
      settings: {
        idleAnimationAmount: 0,
        maskMode: "girihTiles",
        progress: 1,
      },
    });

    expect(calls).toEqual([
      "setValue:maskMode:breathingGirihLattice",
      "setValue:enabled:true",
      "setValue:playbackMode:manual",
      "seekProgress:0.5",
      "setValue:idleAnimationAmount:1",
    ]);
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
