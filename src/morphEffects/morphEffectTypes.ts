import type { TimelinePlaybackMode } from "../animation/timeline";

export type MorphAssetMode = "forceLR" | "performance";
export type MorphPlaybackCurve = TimelinePlaybackMode;
export type MorphMaskMode =
  | "arabicRosetteCeiling"
  | "arabicStarEight"
  | "arabicStarSixteen"
  | "arabicStarTen"
  | "arabicStarTwelve"
  | "crystalMosaic"
  | "dendriteBloom"
  | "breathingGrid"
  | "fractalCircuit"
  | "auroraRibbonVeil"
  | "braidedRibbonTunnel"
  | "breathingGirihLattice"
  | "breathingKleinGrid"
  | "cellularRibbonBloom"
  | "mandelbulbBloom"
  | "mengerTunnel"
  | "domainRibbonCurl"
  | "domainTunnelWeave"
  | "doubleHelixLattice"
  | "echoingRosetteTunnel"
  | "foldedSilkGrid"
  | "girihBloomTunnel"
  | "girihWaveCascade"
  | "harmonicKleinBloom"
  | "juliaOrbitWeb"
  | "kleinBottleFlow"
  | "kleinRibbonBloom"
  | "latticeVortexCurtain"
  | "moebiusBloomLattice"
  | "radialRibbonBloom"
  | "ribbonPortalBloom"
  | "ribbonRosetteField"
  | "spiralGirihCurtain"
  | "hypercubeLattice"
  | "strangeAttractorFog"
  | "lyapunovGarden"
  | "voronoiNebula"
  | "ridgedNoiseTemple"
  | "curlStorm"
  | "quaternionRose"
  | "recursiveTorusKnots"
  | "perlinMarbleVeins"
  | "cellularPulseField"
  | "interferenceMoire"
  | "phyllotaxisVortex"
  | "cantorDustVeil"
  | "dragonCurveLattice"
  | "lissajousKnotField"
  | "reactionDiffusionSkin"
  | "worleyCrackleShells"
  | "simplexAurora"
  | "logarithmicShellCascade"
  | "kaleidoNoiseCathedral"
  | "orbitTrapMandala"
  | "fractalVortex"
  | "chrysanthemumTunnel"
  | "domainWarp"
  | "domainMelt"
  | "flowerOfLife"
  | "girihTiles"
  | "hexIfs"
  | "radial"
  | "recursiveEye"
  | "recursiveLightning"
  | "recursiveRosette"
  | "sacredSpiral"
  | "serpentLattice"
  | "stainedGlassWeb"
  | "squareIfs"
  | "truchetMaze";
export type MorphPlaybackMode = "manual" | "play";
export type MorphShaderStyle = "clean" | "fire" | "plasma";
export type MorphSourceMode = "black" | "scene";

export interface MorphEffectSettings {
  readonly assetMode: MorphAssetMode;
  readonly centerX: number;
  readonly centerY: number;
  readonly centerZ: number;
  readonly debugField: boolean;
  readonly durationSeconds: number;
  readonly elapsedSeconds: number;
  readonly enabled: boolean;
  readonly experimentalFractalDisplacementEnabled: boolean;
  readonly experimentalFractalDisplacementMeters: number;
  readonly invert: boolean;
  readonly maskMode: MorphMaskMode;
  readonly playbackMode: MorphPlaybackMode;
  readonly playbackCurve: MorphPlaybackCurve;
  readonly progress: number;
  readonly radiusMeters: number;
  readonly reverseFractalDirection: boolean;
  readonly shaderStyle: MorphShaderStyle;
  readonly softnessMeters: number;
  readonly sourceMode: MorphSourceMode;
  readonly targetSceneId: string | null;
  readonly idleAnimationAmount: number;
}

export interface MorphEffectsState {
  readonly applySettings: (settings: MorphEffectSettings, syncUi?: boolean) => void;
  readonly getSettings: () => MorphEffectSettings;
  readonly pause: () => void;
  readonly play: () => void;
  readonly reset: () => void;
  readonly seekProgress: (progress: number) => void;
  readonly setValue: <Field extends keyof MorphEffectSettings>(
    field: Field,
    value: MorphEffectSettings[Field],
  ) => void;
  readonly settings: MorphEffectSettings;
  readonly subscribeSettings: (listener: () => void) => () => void;
  readonly tick: (deltaSeconds: number) => void;
}
