import type { MorphEffectSettings, MorphEffectsState } from "./morphEffectTypes";

export function restartFractalReveal(
  morphEffects: MorphEffectsState,
  maskMode: MorphEffectSettings["maskMode"],
) {
  morphEffects.pause();
  morphEffects.setValue("sourceMode", "black");
  morphEffects.setValue("maskMode", maskMode);
  morphEffects.setValue("enabled", true);
  morphEffects.seekProgress(0);
  morphEffects.play();
}
