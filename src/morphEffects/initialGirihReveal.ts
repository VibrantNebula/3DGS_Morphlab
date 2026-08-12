import type { MorphEffectsState } from "./morphEffectTypes";

export const INITIAL_GIRIH_REVEAL = {
  durationMs: 2200,
  maskMode: "girihTiles",
  targetProgress: 0.3,
} as const;

export function configureInitialGirihReveal(morphEffects: MorphEffectsState, sceneId: string) {
  morphEffects.pause();
  morphEffects.setValue("targetSceneId", sceneId);
  morphEffects.setValue("sourceMode", "black");
  morphEffects.setValue("maskMode", INITIAL_GIRIH_REVEAL.maskMode);
  morphEffects.setValue("playbackCurve", "once");
  morphEffects.setValue("idleAnimationAmount", 1);
  morphEffects.setValue("experimentalFractalDisplacementEnabled", false);
  morphEffects.seekProgress(0);
  morphEffects.setValue("enabled", true);
}

export function readInitialGirihRevealProgress(elapsedMs: number): number {
  const linearProgress = clamp(elapsedMs / INITIAL_GIRIH_REVEAL.durationMs, 0, 1);
  const easedProgress = 1 - (1 - linearProgress) ** 3;
  return INITIAL_GIRIH_REVEAL.targetProgress * easedProgress;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
