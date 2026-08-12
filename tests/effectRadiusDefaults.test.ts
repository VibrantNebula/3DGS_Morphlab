import { describe, expect, it } from "vitest";
import { DEFAULT_AUDIO_REACTIVE_SETTINGS } from "../src/audio/audioReactiveDefaults";
import {
  LOCAL_EFFECT_RADIUS_DEFAULT_METERS,
  SCENE_EFFECT_RADIUS_DEFAULT_METERS,
} from "../src/config/effectScale";
import { DEMO_PRESETS } from "../src/demo/demoPresets";
import { DEFAULT_WEBCAM_HAND_FIELD_SETTINGS } from "../src/handTracking/handTrackingDefaults";
import { DEFAULT_MORPH_EFFECT_SETTINGS } from "../src/morphEffects/morphEffectDefaults";
import { DEFAULT_SPLAT_EFFECT_SETTINGS } from "../src/splatEffects/splatEffectDefaults";

describe("effect radius defaults", () => {
  it("keeps every product effect radius default at or above 40 meters", () => {
    const defaults = [
      LOCAL_EFFECT_RADIUS_DEFAULT_METERS,
      SCENE_EFFECT_RADIUS_DEFAULT_METERS,
      DEFAULT_AUDIO_REACTIVE_SETTINGS.radiusMeters,
      DEFAULT_WEBCAM_HAND_FIELD_SETTINGS.radiusMeters,
      DEFAULT_MORPH_EFFECT_SETTINGS.radiusMeters,
      DEFAULT_SPLAT_EFFECT_SETTINGS.fractalBreathing.radiusMeters,
      DEFAULT_SPLAT_EFFECT_SETTINGS.twist.emitterRadius,
      DEFAULT_SPLAT_EFFECT_SETTINGS.twist.influenceRadius,
      ...DEMO_PRESETS.flatMap((preset) => [
        preset.audio?.radiusMeters,
        preset.morph?.radiusMeters,
        preset.splatEffect?.fractalBreathing.radiusMeters,
      ]),
    ].filter((value): value is number => value !== undefined);

    expect(defaults.length).toBeGreaterThan(0);
    expect(defaults.every((radius) => radius >= 40)).toBe(true);
  });
});
