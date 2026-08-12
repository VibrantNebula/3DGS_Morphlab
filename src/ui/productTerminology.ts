export const PRODUCT_TERMS = {
  audioReactivity: "Audio Reactivity",
  continuousDisplacement: "Continuous Displacement",
  displacementReveal: "Displacement Reveal",
  displacementReveals: "Displacement Reveals",
  fractalReveal: "Fractal Reveal",
  fractalDisplacementReveal: "Fractal + Displacement Reveal",
  fractalReveals: "Fractal Reveals",
  idleFractals: "Idle Fractals",
  idleMorph: "Idle Morph",
  morphEffects: "Morph Effects",
  morphPlayback: "Morph Playback",
  sceneToSceneMorph: "Scene to Scene Morph",
} as const;

export function readFeatureCategoryTitle(
  category: "displacementReveals" | "fractalReveals" | "morphEffects",
): string {
  return PRODUCT_TERMS[category];
}

export function readFractalRevealToggleLabel(enabled: boolean): string {
  return `${PRODUCT_TERMS.fractalReveal} ${enabled ? "Enabled" : "Disabled"}`;
}

export function readMorphToggleLabel(enabled: boolean): string {
  return `Morph ${enabled ? "Enabled" : "Disabled"}`;
}
