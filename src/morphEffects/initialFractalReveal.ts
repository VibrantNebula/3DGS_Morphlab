import type { MorphEffectsState } from "./morphEffectTypes";

export const INITIAL_FRACTAL_REVEAL = {
  completionDurationMs: 1_000,
  holdDurationMs: 2_000,
  introDurationMs: 2_200,
  maskMode: "domainWarp",
  targetProgress: 0.3,
} as const;

export const INITIAL_FRACTAL_REVEAL_TOTAL_DURATION_MS =
  INITIAL_FRACTAL_REVEAL.introDurationMs +
  INITIAL_FRACTAL_REVEAL.holdDurationMs +
  INITIAL_FRACTAL_REVEAL.completionDurationMs;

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
  if (elapsedMs <= INITIAL_FRACTAL_REVEAL.introDurationMs) {
    const linearProgress = clamp(elapsedMs / INITIAL_FRACTAL_REVEAL.introDurationMs, 0, 1);
    const easedProgress = 1 - (1 - linearProgress) ** 3;
    return INITIAL_FRACTAL_REVEAL.targetProgress * easedProgress;
  }

  const completionStartedAt =
    INITIAL_FRACTAL_REVEAL.introDurationMs + INITIAL_FRACTAL_REVEAL.holdDurationMs;
  if (elapsedMs <= completionStartedAt) {
    return INITIAL_FRACTAL_REVEAL.targetProgress;
  }

  const completionProgress = clamp(
    (elapsedMs - completionStartedAt) / INITIAL_FRACTAL_REVEAL.completionDurationMs,
    0,
    1,
  );
  const easedCompletion = completionProgress * completionProgress * (3 - 2 * completionProgress);
  return (
    INITIAL_FRACTAL_REVEAL.targetProgress +
    (1 - INITIAL_FRACTAL_REVEAL.targetProgress) * easedCompletion
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
