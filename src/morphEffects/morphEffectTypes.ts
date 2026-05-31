export type MorphAssetMode = "forceLR" | "performance";
export type MorphPlaybackCurve = "boomerang" | "cosine" | "linear";
export type MorphMaskMode =
  | "arabicRosetteCeiling"
  | "arabicStarEight"
  | "arabicStarSixteen"
  | "arabicStarTen"
  | "arabicStarTwelve"
  | "breathingGrid"
  | "chrysanthemumTunnel"
  | "domainWarp"
  | "flowerOfLife"
  | "girihTiles"
  | "hexIfs"
  | "radial"
  | "serpentLattice"
  | "squareIfs"
  | "truchetMaze";
export type MorphPlaybackMode = "manual" | "play";
export type MorphShaderStyle = "clean" | "fire" | "plasma";

export interface MorphEffectSettings {
  readonly assetMode: MorphAssetMode;
  readonly centerX: number;
  readonly centerY: number;
  readonly centerZ: number;
  readonly debugField: boolean;
  readonly durationSeconds: number;
  readonly enabled: boolean;
  readonly invert: boolean;
  readonly maskMode: MorphMaskMode;
  readonly playbackMode: MorphPlaybackMode;
  readonly playbackCurve: MorphPlaybackCurve;
  readonly progress: number;
  readonly radiusMeters: number;
  readonly shaderStyle: MorphShaderStyle;
  readonly softnessMeters: number;
  readonly targetSceneId: string | null;
}

export interface MorphEffectsState {
  readonly pause: () => void;
  readonly play: () => void;
  readonly reset: () => void;
  readonly seekProgress: (progress: number) => void;
  readonly setValue: <Field extends keyof MorphEffectSettings>(
    field: Field,
    value: MorphEffectSettings[Field],
  ) => void;
  readonly settings: MorphEffectSettings;
  readonly tick: (deltaSeconds: number) => void;
}
