import type { MorphMaskMode } from "../morphEffects/morphEffectTypes";
import type { DisplacementRevealPattern, SplatEffectMode } from "../splatEffects/splatEffectTypes";

/**
 * Renderer-neutral metadata for locating and porting an effect. The scalar fields in Morph Lab are
 * bounded artistic fields, not mathematically exact signed-distance fields unless noted otherwise.
 */
export type FractalFieldFamily =
  | "deep-fractal"
  | "domain-warp"
  | "folded-ifs"
  | "girih"
  | "noise"
  | "radial-polar"
  | "ribbon"
  | "tiling"
  | "wallpaper";

export type FractalCoordinateDomain =
  | "centered-object-3d"
  | "centered-normalized-3d"
  | "centered-planar-xz";

export interface FractalEffectContract<Id extends string> {
  readonly coordinateDomain: FractalCoordinateDomain;
  readonly family: FractalFieldFamily;
  readonly fieldSemantics: "bounded-density";
  readonly id: Id;
  readonly shaderMode: number;
}

/** Keep these values synchronized with morphLabExperimentalField in morphMaskModifier.ts. */
export const MORPH_MASK_SHADER_MODES = {
  radial: 0,
  squareIfs: 1,
  hexIfs: 2,
  truchetMaze: 3,
  domainWarp: 4,
  flowerOfLife: 5,
  chrysanthemumTunnel: 6,
  serpentLattice: 7,
  girihTiles: 8,
  breathingGrid: 9,
  fractalVortex: 10,
  crystalMosaic: 11,
  recursiveEye: 12,
  fractalCircuit: 13,
  recursiveLightning: 14,
  recursiveRosette: 15,
  domainMelt: 16,
  sacredSpiral: 17,
  stainedGlassWeb: 18,
  dendriteBloom: 19,
  arabicStarEight: 20,
  arabicStarTen: 21,
  arabicStarTwelve: 22,
  arabicStarSixteen: 23,
  arabicRosetteCeiling: 24,
  mandelbulbBloom: 25,
  mengerTunnel: 26,
  juliaOrbitWeb: 27,
  kleinBottleFlow: 28,
  hypercubeLattice: 29,
  strangeAttractorFog: 30,
  lyapunovGarden: 31,
  voronoiNebula: 32,
  ridgedNoiseTemple: 33,
  curlStorm: 34,
  quaternionRose: 35,
  recursiveTorusKnots: 36,
  perlinMarbleVeins: 37,
  cellularPulseField: 38,
  interferenceMoire: 39,
  phyllotaxisVortex: 40,
  cantorDustVeil: 41,
  dragonCurveLattice: 42,
  lissajousKnotField: 43,
  reactionDiffusionSkin: 44,
  worleyCrackleShells: 45,
  simplexAurora: 46,
  logarithmicShellCascade: 47,
  kaleidoNoiseCathedral: 48,
  orbitTrapMandala: 49,
  braidedRibbonTunnel: 50,
  radialRibbonBloom: 51,
  ribbonPortalBloom: 52,
  domainRibbonCurl: 53,
  ribbonRosetteField: 54,
  latticeVortexCurtain: 55,
  breathingGirihLattice: 56,
  girihBloomTunnel: 57,
  girihWaveCascade: 58,
  spiralGirihCurtain: 59,
  domainTunnelWeave: 60,
  echoingRosetteTunnel: 61,
  foldedSilkGrid: 62,
  doubleHelixLattice: 63,
  moebiusBloomLattice: 64,
  breathingKleinGrid: 65,
  auroraRibbonVeil: 66,
  cellularRibbonBloom: 67,
  kleinRibbonBloom: 68,
  harmonicKleinBloom: 69,
} as const satisfies Record<MorphMaskMode, number>;

/** Keep these values synchronized with morphLabTessellationField in twistSplatModifier.ts. */
export const SPLAT_EFFECT_SHADER_MODES = {
  off: 0,
  screenKaleidoscope: 0,
  volumetricKaleidoscope: 0,
  twist: 1,
  fractalBreathing: 4,
  squareKaleidoscopicIfs: 5,
  hexKaleidoscopicIfs: 6,
  fractalTruchetMaze: 7,
  periodicDomainWarpedTessellation: 8,
  polarLogRadialTunnel: 9,
  flowerOfLifeLattice: 10,
  sierpinskiMirrorMandala: 11,
  apollonianCirclePackingTessellation: 12,
  kochSnowflakeHexTiling: 13,
  recursiveSquareTempleTessellation: 14,
  apollonianFlowerOfLife: 15,
  breathingOvalNet: 16,
  radialBloomTunnel: 17,
  flowingRibbonLattice: 18,
  ornamentalCarpetWarp: 19,
  geometricGlyphCathedral: 20,
  radialRibbonCarpetHybrid: 21,
  girihDecagon: 22,
  girihPentagon: 23,
  girihRhombus: 24,
  girihBowTie: 25,
  girihElongatedHexagon: 26,
  girihTileSet: 27,
  wallpaperP4m: 28,
  wallpaperP6m: 29,
  wallpaperPmm: 30,
  wallpaperCmm: 31,
  wallpaperP4g: 32,
  wallpaperP3m1: 33,
  wallpaperMosqueHybrid: 34,
  arabicStarEight: 35,
  arabicStarTen: 36,
  arabicStarTwelve: 37,
  arabicStarSixteen: 38,
  arabicRosetteCeiling: 39,
  // 40..42 are intentionally unassigned. Never compact ids that may exist in saved settings.
  mandelbulbBloom: 43,
  mengerTunnel: 44,
  juliaOrbitWeb: 45,
  kleinBottleFlow: 46,
  hypercubeLattice: 47,
  strangeAttractorFog: 48,
  lyapunovGarden: 49,
  voronoiNebula: 50,
  ridgedNoiseTemple: 51,
  curlStorm: 52,
  quaternionRose: 53,
  recursiveTorusKnots: 54,
  perlinMarbleVeins: 55,
  cellularPulseField: 56,
  interferenceMoire: 57,
  phyllotaxisVortex: 58,
  cantorDustVeil: 59,
  dragonCurveLattice: 60,
  lissajousKnotField: 61,
  reactionDiffusionSkin: 62,
  worleyCrackleShells: 63,
  simplexAurora: 64,
  logarithmicShellCascade: 65,
  kaleidoNoiseCathedral: 66,
  orbitTrapMandala: 67,
  displacementReveal: 68,
} as const satisfies Record<SplatEffectMode, number>;

export const DISPLACEMENT_REVEAL_SHADER_ALIASES = {
  domainWarp: SPLAT_EFFECT_SHADER_MODES.periodicDomainWarpedTessellation,
  girihTiles: SPLAT_EFFECT_SHADER_MODES.girihDecagon,
  radialBloom: SPLAT_EFFECT_SHADER_MODES.radialBloomTunnel,
  ribbonLattice: SPLAT_EFFECT_SHADER_MODES.flowingRibbonLattice,
} as const satisfies Record<Exclude<DisplacementRevealPattern, SplatEffectMode>, number>;

export function readMorphMaskShaderMode(mode: MorphMaskMode): number {
  return MORPH_MASK_SHADER_MODES[mode];
}

export function readSplatEffectShaderMode(mode: SplatEffectMode): number {
  return SPLAT_EFFECT_SHADER_MODES[mode];
}

export function readDisplacementRevealShaderMode(pattern: DisplacementRevealPattern): number {
  if (pattern in DISPLACEMENT_REVEAL_SHADER_ALIASES) {
    return DISPLACEMENT_REVEAL_SHADER_ALIASES[
      pattern as keyof typeof DISPLACEMENT_REVEAL_SHADER_ALIASES
    ];
  }
  return readSplatEffectShaderMode(pattern as SplatEffectMode);
}

export const MORPH_FRACTAL_CONTRACTS: ReadonlyArray<FractalEffectContract<MorphMaskMode>> =
  Object.entries(MORPH_MASK_SHADER_MODES)
    .filter(([, shaderMode]) => shaderMode > 0)
    .map(([id, shaderMode]) => ({
      coordinateDomain: "centered-object-3d",
      family: inferFamily(id),
      fieldSemantics: "bounded-density",
      id: id as MorphMaskMode,
      shaderMode,
    }));

export const SPLAT_FRACTAL_CONTRACTS: ReadonlyArray<FractalEffectContract<SplatEffectMode>> =
  Object.entries(SPLAT_EFFECT_SHADER_MODES)
    .filter(([, shaderMode]) => shaderMode >= 4 && shaderMode <= 67)
    .map(([id, shaderMode]) => ({
      coordinateDomain: "centered-normalized-3d",
      family: inferFamily(id),
      fieldSemantics: "bounded-density",
      id: id as SplatEffectMode,
      shaderMode,
    }));

function inferFamily(id: string): FractalFieldFamily {
  const lower = id.toLowerCase();
  if (lower.includes("ribbon") || lower.includes("silk") || lower.includes("helix")) {
    return "ribbon";
  }
  if (lower.includes("girih") || lower.includes("arabic") || lower.includes("rosette")) {
    return "girih";
  }
  if (lower.includes("wallpaper")) return "wallpaper";
  if (lower.includes("domain") || lower.includes("melt") || lower.includes("curl")) {
    return "domain-warp";
  }
  if (lower.includes("radial") || lower.includes("tunnel") || lower.includes("vortex")) {
    return "radial-polar";
  }
  if (lower.includes("noise") || lower.includes("worley") || lower.includes("voronoi")) {
    return "noise";
  }
  if (lower.includes("ifs") || lower.includes("kaleido") || lower.includes("fold")) {
    return "folded-ifs";
  }
  if (lower.includes("tile") || lower.includes("tessellation") || lower.includes("truchet")) {
    return "tiling";
  }
  return "deep-fractal";
}
