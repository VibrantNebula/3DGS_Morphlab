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
  "moebiusBloomLattice",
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
  "lyapunovGarden",
  "voronoiNebula",
  "ridgedNoiseTemple",
  "curlStorm",
  "quaternionRose",
  "recursiveTorusKnots",
  "perlinMarbleVeins",
  "cellularPulseField",
  "interferenceMoire",
  "phyllotaxisVortex",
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
  "lyapunovGarden",
  "voronoiNebula",
  "ridgedNoiseTemple",
  "curlStorm",
  "quaternionRose",
  "recursiveTorusKnots",
  "perlinMarbleVeins",
  "cellularPulseField",
  "interferenceMoire",
  "phyllotaxisVortex",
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
  return SPECIAL_EFFECT_LABELS[mode] ?? `${splitCamelCase(mode)} (Prototype)`;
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
  arabicRosetteCeiling: "Arabic Rosette Ceiling (Prototype)",
  arabicStarEight: "Arabic 8 Point Star (Prototype)",
  arabicStarSixteen: "Arabic 16 Point Star (Prototype)",
  arabicStarTen: "Arabic 10 Point Star (Prototype)",
  arabicStarTwelve: "Arabic 12 Point Star (Prototype)",
  auroraRibbonVeil: "Aurora Ribbon Veil Reveal (WIP)",
  braidedRibbonTunnel: "Braided Ribbon Tunnel Reveal (WIP)",
  breathingGirihLattice: "Breathing Girih Lattice Reveal (WIP)",
  breathingKleinGrid: "Breathing Klein Grid Reveal (WIP)",
  cellularRibbonBloom: "Cellular Ribbon Bloom Reveal (WIP)",
  chrysanthemumTunnel: "Radial Bloom Tunnel Reveal (WIP)",
  domainRibbonCurl: "Domain Ribbon Curl Reveal (WIP)",
  domainTunnelWeave: "Domain Tunnel Weave Reveal (WIP)",
  doubleHelixLattice: "Double Helix Lattice Reveal (WIP)",
  echoingRosetteTunnel: "Echoing Rosette Tunnel Reveal (WIP)",
  foldedSilkGrid: "Folded Silk Grid Reveal (WIP)",
  fractalBreathing: "Fractal Breathing (Prototype)",
  girihBloomTunnel: "Girih Bloom Tunnel Reveal (WIP)",
  girihTiles: "Girih Tiles Reveal (WIP)",
  girihWaveCascade: "Girih Wave Cascade Reveal (WIP)",
  harmonicKleinBloom: "Harmonic Klein Bloom Reveal (WIP)",
  hexIfs: "Hex IFS Reveal (WIP)",
  kleinRibbonBloom: "Klein Ribbon Bloom Reveal (WIP)",
  latticeVortexCurtain: "Lattice Vortex Curtain Reveal (WIP)",
  moebiusBloomLattice: "Moebius Bloom Lattice Reveal (WIP)",
  radialBloomTunnel: "Radial Bloom Tunnel (Prototype)",
  radialRibbonBloom: "Radial Ribbon Bloom Reveal (WIP)",
  ribbonPortalBloom: "Ribbon Portal Bloom Reveal (WIP)",
  ribbonRosetteField: "Ribbon Rosette Field Reveal (WIP)",
  screenKaleidoscope: "2D Kaleidoscope Placeholder (Prototype)",
  serpentLattice: "Ribbon Lattice Reveal (WIP)",
  spiralGirihCurtain: "Spiral Girih Curtain Reveal (WIP)",
  squareIfs: "Square IFS Reveal (WIP)",
  truchetMaze: "Truchet Maze Reveal (WIP)",
  volumetricKaleidoscope: "3DGS-Aware Kaleidoscope (Prototype)",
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
  "moebiusBloomLattice",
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
