import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DemoPresetButton } from "../src/demo/DemoPresetButton";
import { applyMorphDemoCycle, applyMorphDemoSelection } from "../src/demo/DemoPresetPanel";
import { DEMO_PRESETS } from "../src/demo/demoPresets";
import { DEFAULT_MORPH_EFFECT_SETTINGS } from "../src/morphEffects/morphEffectDefaults";
import type { MorphEffectsState } from "../src/morphEffects/morphEffectTypes";

describe("DemoPresetPanel", () => {
  it("keeps delayed tooltip content out of the tree until it opens", () => {
    const preset = DEMO_PRESETS[0];
    expect(preset).toBeDefined();
    if (!preset) return;

    const hiddenMarkup = renderToStaticMarkup(
      createElement(DemoPresetButton, { onApply: vi.fn(), preset, tooltipOpen: false }),
    );
    const openMarkup = renderToStaticMarkup(
      createElement(DemoPresetButton, { onApply: vi.fn(), preset, tooltipOpen: true }),
    );

    expect(hiddenMarkup).not.toContain('role="tooltip"');
    expect(openMarkup).toContain('role="tooltip"');
    expect(openMarkup).toContain(preset.description);
  });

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
      "setValue:maskMode:chrysanthemumTunnel",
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
      "setValue:maskMode:chrysanthemumTunnel",
      "setValue:enabled:true",
      "setValue:playbackMode:manual",
      "seekProgress:0.5",
      "setValue:idleAnimationAmount:1",
    ]);
  });

  it("restarts a directly selected Fractal Reveal from black at zero progress", () => {
    const calls: string[] = [];
    const morphEffects = createMorphEffectsRecorder(calls);

    applyMorphDemoSelection({
      maskMode: "orbitTrapMandala",
      mode: "morphReveal",
      morphEffects,
      settings: {
        idleAnimationAmount: 1,
        maskMode: "domainMelt",
        progress: 0.82,
      },
    });

    expect(calls).toEqual([
      "pause",
      "setValue:sourceMode:black",
      "setValue:maskMode:orbitTrapMandala",
      "setValue:enabled:true",
      "seekProgress:0",
      "play",
    ]);
  });
});

function createMorphEffectsRecorder(calls: string[]): MorphEffectsState {
  return {
    applySettings: vi.fn(),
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
