import type { TimelinePlaybackMode } from "../animation/timeline";

export type SplatEffectMode =
  | "flowingRibbonLattice"
  | "apollonianCirclePackingTessellation"
  | "apollonianFlowerOfLife"
  | "arabicRosetteCeiling"
  | "arabicStarEight"
  | "arabicStarSixteen"
  | "arabicStarTen"
  | "arabicStarTwelve"
  | "breathingOvalNet"
  | "radialRibbonCarpetHybrid"
  | "radialBloomTunnel"
  | "geometricGlyphCathedral"
  | "flowerOfLifeLattice"
  | "fractalBreathing"
  | "fractalFireRing"
  | "fractalTruchetMaze"
  | "girihBowTie"
  | "girihDecagon"
  | "girihElongatedHexagon"
  | "girihPentagon"
  | "girihRhombus"
  | "girihTileSet"
  | "hexKaleidoscopicIfs"
  | "kochSnowflakeHexTiling"
  | "matrixRain"
  | "mandelbulbBloom"
  | "mengerTunnel"
  | "juliaOrbitWeb"
  | "kleinBottleFlow"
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
  | "ornamentalCarpetWarp"
  | "passiveCurlNoise"
  | "wallpaperCmm"
  | "wallpaperMosqueHybrid"
  | "wallpaperP3m1"
  | "wallpaperP4g"
  | "wallpaperP4m"
  | "wallpaperP6m"
  | "wallpaperPmm"
  | "off"
  | "periodicDomainWarpedTessellation"
  | "polarLogRadialTunnel"
  | "recursiveSquareTempleTessellation"
  | "screenKaleidoscope"
  | "sierpinskiMirrorMandala"
  | "squareKaleidoscopicIfs"
  | "twist"
  | "volumetricKaleidoscope";
export type SplatEffectAxis = "x" | "xyz" | "y" | "z";
export type SplatEffectPlaybackMode = TimelinePlaybackMode;

export interface TwistEffectSettings {
  readonly axis: SplatEffectAxis;
  readonly centerX: number;
  readonly centerY: number;
  readonly centerZ: number;
  readonly debugField: boolean;
  readonly debugTint: boolean;
  readonly emitterCount: number;
  readonly emitterRadius: number;
  readonly effectScale: number;
  readonly falloff: number;
  readonly influenceRadius: number;
  readonly strengthEnd: number;
  readonly strengthStart: number;
}

export interface ScreenKaleidoscopeSettings {
  readonly angleDegrees: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly sides: number;
}

export interface FractalBreathingSettings {
  readonly centerX: number;
  readonly centerY: number;
  readonly centerZ: number;
  readonly colorIntensity: number;
  readonly debugField: boolean;
  readonly displacementMeters: number;
  readonly frequency: number;
  readonly radiusMeters: number;
}

export interface MatrixRainSettings {
  readonly activeAlpha: number;
  readonly activeScale: number;
  readonly crawlStrength: number;
  readonly dormantAlpha: number;
  readonly dormantScale: number;
  readonly revealBoost: number;
  readonly snowSuppression: number;
}

export interface VolumetricKaleidoscopeSettings {
  readonly axis: SplatEffectAxis;
  readonly centerX: number;
  readonly centerY: number;
  readonly centerZ: number;
  readonly debugField: boolean;
  readonly instanceCount: number;
  readonly mirrorAlternateInstances: boolean;
  readonly phaseDegrees: number;
}

export interface SplatEffectSettings {
  readonly fractalBreathing: FractalBreathingSettings;
  readonly matrixRain: MatrixRainSettings;
  readonly mode: SplatEffectMode;
  readonly screenKaleidoscope: ScreenKaleidoscopeSettings;
  readonly timeline: SplatEffectTimelineSettings;
  readonly twist: TwistEffectSettings;
  readonly volumetricKaleidoscope: VolumetricKaleidoscopeSettings;
}

export interface SplatEffectTimelineSettings {
  readonly durationSeconds: number;
  readonly elapsedSeconds: number;
  readonly isPlaying: boolean;
  readonly playbackMode: SplatEffectPlaybackMode;
  readonly progress: number;
}

export interface SplatEffectsState {
  readonly getAnimatedSettings: () => SplatEffectSettings;
  readonly pause: () => void;
  readonly play: () => void;
  readonly resetEffects: () => void;
  readonly restart: () => void;
  readonly seekProgress: (progress: number) => void;
  readonly setMode: (mode: SplatEffectMode) => void;
  readonly setScreenKaleidoscopeValue: <Field extends keyof ScreenKaleidoscopeSettings>(
    field: Field,
    value: ScreenKaleidoscopeSettings[Field],
  ) => void;
  readonly setTimelineValue: <Field extends keyof SplatEffectTimelineSettings>(
    field: Field,
    value: SplatEffectTimelineSettings[Field],
  ) => void;
  readonly setFractalBreathingValue: <Field extends keyof FractalBreathingSettings>(
    field: Field,
    value: FractalBreathingSettings[Field],
  ) => void;
  readonly setMatrixRainValue: <Field extends keyof MatrixRainSettings>(
    field: Field,
    value: MatrixRainSettings[Field],
  ) => void;
  readonly setTwistValue: <Field extends keyof TwistEffectSettings>(
    field: Field,
    value: TwistEffectSettings[Field],
  ) => void;
  readonly setVolumetricKaleidoscopeValue: <Field extends keyof VolumetricKaleidoscopeSettings>(
    field: Field,
    value: VolumetricKaleidoscopeSettings[Field],
  ) => void;
  readonly settings: SplatEffectSettings;
  readonly tick: (deltaSeconds: number) => void;
}
