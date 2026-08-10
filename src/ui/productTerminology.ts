export const PRODUCT_TERMS = {
  displacementReveal: "Displacement Reveal",
  displacementReveals: "Displacement Reveals",
  fractalReveal: "Fractal Reveal",
  fractalReveals: "Fractal Reveals",
  idleMorph: "Idle Morph",
  morphEffects: "Morph Effects",
  morphPlayback: "Morph Playback",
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
