import type { MorphMaskMode } from "../morphEffects/morphEffectTypes";
import type { SplatEffectMode } from "../splatEffects/splatEffectTypes";

export const DEMO_MORPH_EFFECTS: readonly MorphMaskMode[] = [
  "serpentLattice",
  "braidedRibbonTunnel",
  "radialRibbonBloom",
  "ribbonPortalBloom",
  "domainRibbonCurl",
  "ribbonRosetteField",
  "latticeVortexCurtain",
  "girihTiles",
  "breathingGirihLattice",
  "girihBloomTunnel",
  "girihWaveCascade",
  "spiralGirihCurtain",
  "chrysanthemumTunnel",
  "domainTunnelWeave",
  "echoingRosetteTunnel",
  "domainWarp",
  "foldedSilkGrid",
  "doubleHelixLattice",
  "squareIfs",
  "hexIfs",
  "truchetMaze",
  "flowerOfLife",
  "breathingGrid",
  "breathingKleinGrid",
  "fractalVortex",
  "crystalMosaic",
  "auroraRibbonVeil",
  "cellularRibbonBloom",
  "recursiveEye",
  "fractalCircuit",
  "recursiveLightning",
  "recursiveRosette",
  "domainMelt",
  "sacredSpiral",
  "stainedGlassWeb",
  "dendriteBloom",
  "mandelbulbBloom",
  "mengerTunnel",
  "juliaOrbitWeb",
  "kleinBottleFlow",
  "kleinRibbonBloom",
  "harmonicKleinBloom",
  "hypercubeLattice",
  "strangeAttractorFog",
  "voronoiNebula",
  "ridgedNoiseTemple",
  "curlStorm",
  "quaternionRose",
  "perlinMarbleVeins",
  "cellularPulseField",
  "interferenceMoire",
  "cantorDustVeil",
  "dragonCurveLattice",
  "lissajousKnotField",
  "reactionDiffusionSkin",
  "worleyCrackleShells",
  "simplexAurora",
  "logarithmicShellCascade",
  "kaleidoNoiseCathedral",
  "orbitTrapMandala",
  "arabicStarEight",
  "arabicStarTen",
  "arabicStarTwelve",
  "arabicStarSixteen",
  "arabicRosetteCeiling",
];

export const DEMO_DISPLACEMENT_EFFECTS: readonly SplatEffectMode[] = [
  "girihDecagon",
  "polarLogRadialTunnel",
  "fractalBreathing",
  "squareKaleidoscopicIfs",
  "hexKaleidoscopicIfs",
  "fractalTruchetMaze",
  "periodicDomainWarpedTessellation",
  "flowerOfLifeLattice",
  "sierpinskiMirrorMandala",
  "apollonianCirclePackingTessellation",
  "kochSnowflakeHexTiling",
  "recursiveSquareTempleTessellation",
  "apollonianFlowerOfLife",
  "breathingOvalNet",
  "radialBloomTunnel",
  "flowingRibbonLattice",
  "ornamentalCarpetWarp",
  "geometricGlyphCathedral",
  "radialRibbonCarpetHybrid",
  "girihPentagon",
  "girihRhombus",
  "girihBowTie",
  "girihElongatedHexagon",
  "girihTileSet",
  "wallpaperP4m",
  "wallpaperP6m",
  "wallpaperPmm",
  "wallpaperCmm",
  "wallpaperP4g",
  "wallpaperP3m1",
  "wallpaperMosqueHybrid",
  "arabicStarEight",
  "arabicStarTen",
  "arabicStarTwelve",
  "arabicStarSixteen",
  "arabicRosetteCeiling",
  "mandelbulbBloom",
  "mengerTunnel",
  "juliaOrbitWeb",
  "kleinBottleFlow",
  "hypercubeLattice",
  "strangeAttractorFog",
  "voronoiNebula",
  "ridgedNoiseTemple",
  "curlStorm",
  "quaternionRose",
  "perlinMarbleVeins",
  "cellularPulseField",
  "interferenceMoire",
  "cantorDustVeil",
  "dragonCurveLattice",
  "lissajousKnotField",
  "reactionDiffusionSkin",
  "worleyCrackleShells",
  "simplexAurora",
  "logarithmicShellCascade",
  "kaleidoNoiseCathedral",
  "orbitTrapMandala",
  "twist",
  "volumetricKaleidoscope",
];

export function readDemoEffectLabel(mode: MorphMaskMode | SplatEffectMode): string {
  return SPECIAL_EFFECT_LABELS[mode] ?? `${splitCamelCase(mode)}`;
}

export function readDemoEffectCategory(mode: MorphMaskMode | SplatEffectMode): string {
  if (FAVORITE_FIELD_MODES.has(mode)) {
    return "Favorite Fields";
  }
  if (mode.startsWith("girih")) {
    return "Girih Tiles";
  }
  if (mode.startsWith("arabic")) {
    return "Star Geometry";
  }
  if (mode.startsWith("wallpaper")) {
    return "Wallpaper Symmetry";
  }
  if (
    mode.includes("Kaleidoscopic") ||
    mode.includes("Ifs") ||
    mode.includes("Tunnel") ||
    mode.includes("Truchet") ||
    mode.includes("Tessellation")
  ) {
    return "Fractal Tessellation";
  }
  if (mode === "twist" || mode === "volumetricKaleidoscope") {
    return "Core Spatial";
  }
  return "Deep Fractal Field";
}

export function cycleDeckValue<Value extends string>(
  deck: readonly Value[],
  currentValue: Value,
  direction: -1 | 1,
): Value {
  const currentIndex = deck.indexOf(currentValue);
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;
  return deck[(safeIndex + direction + deck.length) % deck.length] ?? deck[0] ?? currentValue;
}

const SPECIAL_EFFECT_LABELS: Partial<Record<MorphMaskMode | SplatEffectMode, string>> = {
  arabicRosetteCeiling: "Arabic Rosette Ceiling",
  arabicStarEight: "Arabic 8 Point Star",
  arabicStarSixteen: "Arabic 16 Point Star",
  arabicStarTen: "Arabic 10 Point Star",
  arabicStarTwelve: "Arabic 12 Point Star",
  auroraRibbonVeil: "Aurora Ribbon Veil Reveal",
  braidedRibbonTunnel: "Braided Ribbon Tunnel Reveal",
  breathingGirihLattice: "Breathing Girih Lattice Reveal",
  breathingKleinGrid: "Breathing Klein Grid Reveal",
  cellularRibbonBloom: "Cellular Ribbon Bloom Reveal",
  chrysanthemumTunnel: "Radial Bloom Tunnel Reveal",
  domainRibbonCurl: "Domain Ribbon Curl Reveal",
  domainTunnelWeave: "Domain Tunnel Weave Reveal",
  doubleHelixLattice: "Double Helix Lattice Reveal",
  echoingRosetteTunnel: "Echoing Rosette Tunnel Reveal",
  foldedSilkGrid: "Folded Silk Grid Reveal",
  fractalBreathing: "Fractal Breathing",
  girihBloomTunnel: "Girih Bloom Tunnel Reveal",
  girihTiles: "Girih Tiles Reveal",
  girihWaveCascade: "Girih Wave Cascade Reveal",
  harmonicKleinBloom: "Harmonic Klein Bloom Reveal",
  hexIfs: "Hex IFS Reveal",
  kleinRibbonBloom: "Klein Ribbon Bloom Reveal",
  latticeVortexCurtain: "Lattice Vortex Curtain Reveal",
  lyapunovGarden: "Lyapunov Garden",
  moebiusBloomLattice: "Moebius Bloom Lattice Reveal",
  phyllotaxisVortex: "Phyllotaxis Vortex",
  radialBloomTunnel: "Radial Bloom Tunnel",
  radialRibbonBloom: "Radial Ribbon Bloom Reveal",
  recursiveTorusKnots: "Recursive Torus Knots",
  ribbonPortalBloom: "Ribbon Portal Bloom Reveal",
  ribbonRosetteField: "Ribbon Rosette Field Reveal",
  screenKaleidoscope: "2D Kaleidoscope",
  serpentLattice: "Ribbon Lattice Reveal",
  spiralGirihCurtain: "Spiral Girih Curtain Reveal",
  squareIfs: "Square IFS Reveal",
  truchetMaze: "Truchet Maze Reveal",
  volumetricKaleidoscope: "3DGS-Aware Kaleidoscope",
};

const FAVORITE_FIELD_MODES = new Set<string>([
  "auroraRibbonVeil",
  "braidedRibbonTunnel",
  "breathingGirihLattice",
  "breathingKleinGrid",
  "cellularRibbonBloom",
  "domainRibbonCurl",
  "domainTunnelWeave",
  "doubleHelixLattice",
  "echoingRosetteTunnel",
  "foldedSilkGrid",
  "girihBloomTunnel",
  "girihWaveCascade",
  "harmonicKleinBloom",
  "kleinRibbonBloom",
  "latticeVortexCurtain",
  "radialRibbonBloom",
  "ribbonPortalBloom",
  "ribbonRosetteField",
  "spiralGirihCurtain",
]);

function splitCamelCase(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (letter) => letter.toUpperCase());
}
