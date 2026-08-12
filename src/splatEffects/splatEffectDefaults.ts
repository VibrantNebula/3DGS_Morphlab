import {
  LOCAL_EFFECT_RADIUS_DEFAULT_METERS,
  SCENE_EFFECT_RADIUS_DEFAULT_METERS,
} from "../config/effectScale";
import { FRACTAL_PARAMETER_CONTRACTS } from "../fractal/referenceMath";
import type { SplatEffectSettings } from "./splatEffectTypes";

export const MAX_VOLUMETRIC_KALEIDOSCOPE_INSTANCES = 6;

export const DEFAULT_SPLAT_EFFECT_SETTINGS: SplatEffectSettings = {
  displacementReveal: {
    displacementMeters: 0.85,
    fieldScale: 2.4,
    frontWidth: 0.12,
    pattern: "girihTiles",
  },
  fractalBreathing: {
    centerX: 0,
    centerY: 0,
    centerZ: 0,
    colorIntensity: 0,
    debugField: false,
    displacementMeters: 0.18,
    frequency: 1.8,
    radiusMeters: SCENE_EFFECT_RADIUS_DEFAULT_METERS,
  },
  gearyTilesReveal: {
    cellDensity: FRACTAL_PARAMETER_CONTRACTS.cellDensity.default,
    colorPhase: FRACTAL_PARAMETER_CONTRACTS.gearyColorPhase.default,
    lineWidth: FRACTAL_PARAMETER_CONTRACTS.lineWidth.default,
    revealSharpness: FRACTAL_PARAMETER_CONTRACTS.revealSharpness.default,
    twist: FRACTAL_PARAMETER_CONTRACTS.gearyTwist.default,
  },
  mode: "off",
  ribbonLattice: {
    cellDensity: FRACTAL_PARAMETER_CONTRACTS.ribbonCellDensity.default,
    colorPhase: FRACTAL_PARAMETER_CONTRACTS.ribbonColorPhase.default,
    foldStrength: FRACTAL_PARAMETER_CONTRACTS.foldStrength.default,
    ribbonWidth: FRACTAL_PARAMETER_CONTRACTS.ribbonWidth.default,
    symmetry: FRACTAL_PARAMETER_CONTRACTS.symmetry.default,
    twist: FRACTAL_PARAMETER_CONTRACTS.ribbonTwist.default,
  },
  screenKaleidoscope: {
    angleDegrees: 0,
    centerX: 0.5,
    centerY: 0.5,
    sides: 6,
  },
  timeline: {
    durationSeconds: 4,
    elapsedSeconds: 0,
    isPlaying: false,
    playbackMode: "cosineLoop",
    progress: 0,
  },
  twist: {
    axis: "y",
    centerX: 0,
    centerY: 0,
    centerZ: 0,
    debugField: false,
    debugTint: false,
    emitterCount: 1,
    emitterRadius: LOCAL_EFFECT_RADIUS_DEFAULT_METERS,
    effectScale: 1,
    falloff: 2,
    influenceRadius: LOCAL_EFFECT_RADIUS_DEFAULT_METERS,
    strengthEnd: 0.035,
    strengthStart: -0.035,
  },
  volumetricKaleidoscope: {
    axis: "y",
    centerX: 0,
    centerY: 0,
    centerZ: 0,
    debugField: false,
    instanceCount: 3,
    mirrorAlternateInstances: true,
    phaseDegrees: 0,
  },
};
