export const EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL = {
  defaultDisplacementMeters: 0.72,
  description:
    "Combine a Fractal Reveal opacity mask with temporary splat displacement at the moving fractal boundary. Open Fractal Reveals to change the pattern, timeline, softness, and experimental displacement amount.",
  enabled: true,
  label: "Fractal + Displacement Reveal (Experimental)",
  maxDisplacementMeters: 3,
} as const;

export function readExperimentalFractalDisplacementEnvelope(
  progress: number,
  edgeStrength: number,
): number {
  const p = clamp(progress, 0, 1);
  const edge = clamp(edgeStrength, 0, 1);
  const startup = smoothstep(0, 0.05, p);
  const settle = 1 - smoothstep(0.78, 1, p);
  return edge * startup * settle;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const progress = clamp((value - edge0) / Math.max(edge1 - edge0, Number.EPSILON), 0, 1);
  return progress * progress * (3 - 2 * progress);
}
