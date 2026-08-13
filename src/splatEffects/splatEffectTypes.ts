import type { TimelinePlaybackMode } from "../animation/timeline";

export type SplatEffectMode =
  | "displacementReveal"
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
  | "fractalTruchetMaze"
  | "girihBowTie"
  | "girihDecagon"
  | "girihElongatedHexagon"
  | "girihPentagon"
  | "girihRhombus"
  | "girihTileSet"
  | "hexKaleidoscopicIfs"
  | "kochSnowflakeHexTiling"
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

export type DisplacementRevealFieldMode = Exclude<
  SplatEffectMode,
  | "displacementReveal"
  | "fractalBreathing"
  | "off"
  | "screenKaleidoscope"
  | "twist"
  | "volumetricKaleidoscope"
>;

export type DisplacementRevealPattern =
  | "domainWarp"
  | "girihTiles"
  | "radialBloom"
  | "ribbonLattice"
  | DisplacementRevealFieldMode;

export interface DisplacementRevealSettings {
  readonly displacementMeters: number;
  readonly fieldScale: number;
  readonly frontWidth: number;
  readonly pattern: DisplacementRevealPattern;
}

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

export interface RibbonLatticeSettings {
  readonly cellDensity: number;
  readonly colorPhase: number;
  readonly foldStrength: number;
  readonly ribbonWidth: number;
  readonly symmetry: number;
  readonly twist: number;
}

export interface GearyTilesRevealSettings {
  readonly cellDensity: number;
  readonly colorPhase: number;
  readonly lineWidth: number;
  readonly revealSharpness: number;
  readonly twist: number;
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
  readonly displacementReveal: DisplacementRevealSettings;
  readonly fractalBreathing: FractalBreathingSettings;
  readonly gearyTilesReveal: GearyTilesRevealSettings;
  readonly mode: SplatEffectMode;
  readonly ribbonLattice: RibbonLatticeSettings;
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
  readonly applySettings: (settings: SplatEffectSettings, syncUi?: boolean) => void;
  readonly getAnimatedSettings: () => SplatEffectSettings;
  readonly getSettings: () => SplatEffectSettings;
  readonly pause: () => void;
  readonly play: () => void;
  readonly resetEffects: () => void;
  readonly restart: () => void;
  readonly seekProgress: (progress: number) => void;
  readonly setMode: (mode: SplatEffectMode) => void;
  readonly setDisplacementRevealValue: <Field extends keyof DisplacementRevealSettings>(
    field: Field,
    value: DisplacementRevealSettings[Field],
  ) => void;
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
  readonly setGearyTilesRevealValue: <Field extends keyof GearyTilesRevealSettings>(
    field: Field,
    value: GearyTilesRevealSettings[Field],
  ) => void;
  readonly setRibbonLatticeValue: <Field extends keyof RibbonLatticeSettings>(
    field: Field,
    value: RibbonLatticeSettings[Field],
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
  readonly subscribeSettings: (listener: () => void) => () => void;
  readonly tick: (deltaSeconds: number) => void;
}
