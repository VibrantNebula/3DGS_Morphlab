import type { AudioReactiveEffectMode } from "./audioReactiveTypes";

export interface AudioReactiveEffectOption {
  readonly description: string;
  readonly label: string;
  readonly value: AudioReactiveEffectMode;
}

export const AUDIO_REACTIVE_EFFECT_OPTIONS: readonly AudioReactiveEffectOption[] = [
  {
    description: "Layered radial harmonics move surfaces continuously with the selected band.",
    label: "Cymatics Waves",
    value: "cymaticsRipple",
  },
  {
    description: "Fast musical transients create outward bursts with a restrained curl.",
    label: "Beat Burst",
    value: "displacementPulse",
  },
  {
    description: "Bass energy pulls splats downward with an organic spatial texture.",
    label: "Bass Melt",
    value: "splatMelt",
  },
  {
    description: "Spectrum energy reveals and hides splats inside the audio field.",
    label: "Spectral Gate",
    value: "frequencyGate",
  },
];

export function readAudioReactiveEffectLabel(mode: AudioReactiveEffectMode): string {
  return AUDIO_REACTIVE_EFFECT_OPTIONS.find((option) => option.value === mode)?.label ?? mode;
}
