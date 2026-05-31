import type { MorphEffectSettings } from "../morphEffects/morphEffectTypes";
import type { PerformanceSettings } from "../performance/performanceTypes";
import type { SceneAlignmentSettings } from "../sceneAnchor/sceneAnchorTypes";

export interface DemoPreset {
  readonly id: string;
  readonly label: string;
  readonly currentSceneId: string;
  readonly targetSceneId: string | null;
  readonly morph: Pick<
    MorphEffectSettings,
    | "assetMode"
    | "centerX"
    | "centerY"
    | "centerZ"
    | "debugField"
    | "durationSeconds"
    | "enabled"
    | "idleAnimationAmount"
    | "invert"
    | "maskMode"
    | "playbackCurve"
    | "playbackMode"
    | "progress"
    | "radiusMeters"
    | "reverseFractalDirection"
    | "softnessMeters"
  >;
  readonly performance?: Partial<
    Pick<
      PerformanceSettings,
      "forceHighResolution" | "forceLowResolution" | "lodEnabled" | "rendererPixelRatio"
    >
  >;
  readonly sceneAlignment?: Record<string, SceneAlignmentSettings>;
}

export const DEMO_PRESETS: readonly DemoPreset[] = [
  {
    id: "idle-fractal-animation",
    label: "Idle Fractal Animation",
    currentSceneId: "alchemists-secret-hideout",
    targetSceneId: "fantasy-meadow-with-distant-portal",
    morph: {
      assetMode: "forceLR",
      centerX: 0,
      centerY: 0,
      centerZ: 0,
      debugField: false,
      durationSeconds: 4,
      enabled: true,
      idleAnimationAmount: 1,
      invert: false,
      maskMode: "girihTiles",
      playbackCurve: "once",
      playbackMode: "manual",
      progress: 0.5,
      radiusMeters: 1000,
      reverseFractalDirection: false,
      softnessMeters: 0.5,
    },
    sceneAlignment: {
      "alchemists-secret-hideout": {
        anchorPoint: null,
        offset: {
          pitchDegrees: 4.027,
          rollDegrees: -5.928,
          sceneScale: 1,
          xMeters: -3.091,
          yMeters: -1.263,
          yawDegrees: -55.929,
          zMeters: -0.035,
        },
        viewAnchor: null,
      },
    },
  },
  {
    id: "serpent-portal-morph",
    label: "Serpent Portal Morph",
    currentSceneId: "modern-house-sunset-landscape",
    targetSceneId: "steampunk-city-night-view",
    morph: {
      assetMode: "forceLR",
      centerX: 0,
      centerY: 0,
      centerZ: 0,
      debugField: false,
      durationSeconds: 4,
      enabled: true,
      idleAnimationAmount: 1,
      invert: false,
      maskMode: "serpentLattice",
      playbackCurve: "once",
      playbackMode: "manual",
      progress: 0,
      radiusMeters: 1000,
      reverseFractalDirection: false,
      softnessMeters: 0.5,
    },
  },
];
