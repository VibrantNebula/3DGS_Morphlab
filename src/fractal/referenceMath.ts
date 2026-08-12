export type Vec2 = readonly [x: number, y: number];
export type Vec3 = readonly [x: number, y: number, z: number];

export interface GearyTilesParameters {
  readonly cellDensity: number;
  readonly lineWidth: number;
  readonly revealSharpness: number;
  readonly twist: number;
}

export interface RibbonLatticeParameters {
  readonly cellDensity: number;
  readonly foldStrength: number;
  readonly ribbonWidth: number;
  readonly symmetry: number;
  readonly twist: number;
}

export const FRACTAL_PARAMETER_CONTRACTS = {
  cellDensity: { default: 3.4, max: 8, min: 0.8 },
  foldStrength: { default: 0.72, max: 1.5, min: 0 },
  gearyColorPhase: { default: 0.18, max: 2, min: -2 },
  gearyTwist: { default: 0.35, max: 1.5, min: -1.5 },
  lineWidth: { default: 0.08, max: 0.2, min: 0.015 },
  revealSharpness: { default: 0.68, max: 1, min: 0.05 },
  ribbonCellDensity: { default: 2.7, max: 8, min: 0.8 },
  ribbonColorPhase: { default: 0.32, max: 2, min: -2 },
  ribbonTwist: { default: 0.42, max: 1.5, min: -1.5 },
  ribbonWidth: { default: 0.08, max: 0.2, min: 0.015 },
  symmetry: { default: 6, max: 12, min: 3 },
} as const;

/** Canonical coefficients from morphLabPalette in twistSplatModifier.ts. */
export const COSINE_PALETTE_SHADER_CONSTANTS = {
  amplitude: [0.5, 0.5, 0.5] as Vec3,
  frequency: [1, 1, 1] as Vec3,
  offset: [0.5, 0.5, 0.5] as Vec3,
  phase: [0.263, 0.416, 0.557] as Vec3,
  tau: 6.28318530718,
} as const;

/** CPU reference for the authored Fractal Reveal threshold progression in morphMaskModifier.ts. */
export function readFractalRevealProgress(progress: number): {
  readonly coverage: number;
  readonly fillStage: number;
  readonly patternThreshold: number;
} {
  const p = clamp(progress, 0, 1);
  const opening = smoothstep(0, 0.25, p) * 0.28;
  const middle = smoothstep(0.25, 0.72, p) * 0.42;
  const late = smoothstep(0.72, 1, p) * 0.3;
  const coverage = clamp(opening + middle + late, 0, 1);
  return {
    coverage,
    fillStage: smoothstep(0.34, 0.94, p),
    patternThreshold: mix(0.98, -0.05, coverage),
  };
}

/** Exact CPU translation of morphLabGearyTilesField for ports and conformance tests. */
export function sampleGearyTilesField(
  point: Vec3,
  phase: number,
  parameters: GearyTilesParameters,
): number {
  const warped = twist2([point[0], point[2]], parameters.twist, phase * 0.07);
  const scaled = scale2(warped, parameters.cellDensity);
  const cell: Vec2 = [Math.floor(scaled[0]), Math.floor(scaled[1])];
  const uv: [number, number] = [fract(scaled[0]) - 0.5, fract(scaled[1]) - 0.5];
  if (hash21(cell) >= 0.5) uv[0] *= -1;
  const arcA = Math.abs(length2([uv[0] + 0.5, uv[1] + 0.5]) - 0.5);
  const arcB = Math.abs(length2([uv[0] - 0.5, uv[1] - 0.5]) - 0.5);
  const tileLine =
    1 - smoothstep(parameters.lineWidth, parameters.lineWidth * 2.4, Math.min(arcA, arcB));
  const diamond =
    1 -
    smoothstep(
      parameters.lineWidth * 0.8,
      parameters.lineWidth * 2.8,
      Math.abs(Math.abs(uv[0]) + Math.abs(uv[1]) - 0.42),
    );
  const reveal = smoothstep(
    1 - parameters.revealSharpness,
    1,
    0.5 + 0.5 * Math.sin(phase + hash21(cell) * Math.PI * 2),
  );
  return clamp(
    Math.max(tileLine, diamond * 0.72) * reveal +
      0.16 * Math.sin(point[1] * parameters.cellDensity + phase),
    0,
    1,
  );
}

/** Exact CPU translation of morphLabRibbonLatticeField for ports and conformance tests. */
export function sampleRibbonLatticeField(
  point: Vec3,
  phase: number,
  parameters: RibbonLatticeParameters,
): number {
  const densityPoint: Vec2 = [
    point[0] * parameters.cellDensity + phase * 0.04,
    point[2] * parameters.cellDensity + phase * 0.04,
  ];
  const warped = twist2(densityPoint, parameters.twist, phase * 0.06);
  let q = kaleidoFold(warped, parameters.symmetry, parameters.foldStrength);
  const hex = foldHex(warped);
  const hexBlend = clamp(parameters.foldStrength, 0, 1) * 0.35;
  q = [mix(q[0], hex[0], hexBlend), mix(q[1], hex[1], hexBlend)];
  const width = Math.max(parameters.ribbonWidth, 0.001);
  const petal = Math.abs(q[1] - 0.16 * Math.sin(q[0] * (parameters.symmetry * 2.8) + phase));
  const diamond = Math.abs(Math.abs(q[0]) + Math.abs(q[1]) - 0.42);
  const ribbon = 1 - smoothstep(width, width * 2.7, Math.min(petal, diamond));
  const scales =
    1 -
    smoothstep(
      width * 0.75,
      width * 2.2,
      Math.abs(Math.sin((q[0] + q[1]) * parameters.symmetry * 3.4 - phase)),
    );
  const vines =
    1 -
    smoothstep(
      width,
      width * 3.1,
      Math.abs(q[0] + 0.22 * Math.sin(q[1] * parameters.symmetry * 2 + phase)),
    );
  return clamp(Math.max(ribbon, scales * 0.45, vines * 0.55), 0, 1);
}

export function cosinePalette(t: number): Vec3 {
  const { amplitude, frequency, offset, phase, tau } = COSINE_PALETTE_SHADER_CONSTANTS;
  return [
    offset[0] + amplitude[0] * Math.cos(tau * (frequency[0] * t + phase[0])),
    offset[1] + amplitude[1] * Math.cos(tau * (frequency[1] * t + phase[1])),
    offset[2] + amplitude[2] * Math.cos(tau * (frequency[2] * t + phase[2])),
  ];
}

function kaleidoFold(point: Vec2, symmetry: number, strength: number): Vec2 {
  const safeSymmetry = Math.max(symmetry, 3);
  let angle = Math.atan2(point[1], point[0]);
  const radius = length2(point);
  const sector = (Math.PI * 2) / safeSymmetry;
  angle = Math.abs(mod(angle + sector * 0.5, sector) - sector * 0.5);
  const stretch = mix(1, 1.35, clamp(strength, 0, 1.5) / 1.5);
  return [Math.cos(angle) * radius * stretch, Math.sin(angle) * radius * stretch];
}

function foldHex(point: Vec2): Vec2 {
  let p: Vec2 = point;
  const k: Vec2 = [-0.8660254, 0.5];
  for (let index = 0; index < 3; index += 1) {
    p = [Math.abs(fract(p[0] * 1.36) - 0.5), Math.abs(fract(p[1] * 1.36) - 0.5)];
    const projection = Math.min(k[0] * p[0] + k[1] * p[1], 0);
    p = [p[0] - 2 * projection * k[0], p[1] - 2 * projection * k[1]];
    p = [p[0] - 2 * Math.min(p[0], 0), p[1]];
  }
  return p;
}

function twist2(point: Vec2, twist: number, phase: number): Vec2 {
  const angle = twist * length2(point) + phase;
  const sine = Math.sin(angle);
  const cosine = Math.cos(angle);
  return [cosine * point[0] - sine * point[1], sine * point[0] + cosine * point[1]];
}

function hash21(point: Vec2): number {
  return fract(Math.sin(point[0] * 127.1 + point[1] * 311.7) * 43758.5453123);
}

function length2(point: Vec2): number {
  return Math.hypot(point[0], point[1]);
}

function scale2(point: Vec2, scalar: number): Vec2 {
  return [point[0] * scalar, point[1] * scalar];
}

function fract(value: number): number {
  return value - Math.floor(value);
}

function mod(value: number, divisor: number): number {
  return value - divisor * Math.floor(value / divisor);
}

function mix(from: number, to: number, amount: number): number {
  return from * (1 - amount) + to * amount;
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  if (edge0 === edge1) return value < edge0 ? 0 : 1;
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}
