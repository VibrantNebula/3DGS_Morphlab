import type { MorphEffectsState } from "./morphEffectTypes";

export const INITIAL_FRACTAL_REVEAL = {
  durationMs: 2200,
  maskMode: "domainWarp",
  targetProgress: 0.3,
} as const;

export function configureInitialFractalReveal(morphEffects: MorphEffectsState, sceneId: string) {
  morphEffects.pause();
  morphEffects.setValue("targetSceneId", sceneId);
  morphEffects.setValue("sourceMode", "black");
  morphEffects.setValue("maskMode", INITIAL_FRACTAL_REVEAL.maskMode);
  morphEffects.setValue("playbackCurve", "once");
  morphEffects.setValue("idleAnimationAmount", 1);
  morphEffects.setValue("experimentalFractalDisplacementEnabled", false);
  morphEffects.seekProgress(0);
  morphEffects.setValue("enabled", true);
}

export function readInitialFractalRevealProgress(elapsedMs: number): number {
  const linearProgress = clamp(elapsedMs / INITIAL_FRACTAL_REVEAL.durationMs, 0, 1);
  const easedProgress = 1 - (1 - linearProgress) ** 3;
  return INITIAL_FRACTAL_REVEAL.targetProgress * easedProgress;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
