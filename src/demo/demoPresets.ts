import type { MorphEffectSettings } from "../morphEffects/morphEffectTypes";
import type { PerformanceSettings } from "../performance/performanceTypes";
import type { SceneAlignmentSettings } from "../sceneAnchor/sceneAnchorTypes";
import type {
  FractalBreathingSettings,
  SplatEffectMode,
  SplatEffectTimelineSettings,
} from "../splatEffects/splatEffectTypes";

export type DemoFocusPanel = "displacement" | "experimentalMorph";

export interface DemoPreset {
  readonly id: string;
  readonly label: string;
  readonly mode: "instant" | "morphTransition";
  readonly currentSceneId: string;
  readonly targetSceneId: string | null;
  readonly focusPanel: DemoFocusPanel;
  readonly morph?: Pick<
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
  readonly splatEffect?: {
    readonly fractalBreathing: Partial<FractalBreathingSettings>;
    readonly mode: SplatEffectMode;
    readonly timeline: Partial<SplatEffectTimelineSettings>;
  };
  readonly startDelayMs?: number;
}

const NEON_CYBERPUNK_ALIGNMENT: SceneAlignmentSettings = {
  anchorPoint: {
    position: [-0.15, 1.16, -3.94],
    yawDegrees: 2.7,
  },
  offset: {
    pitchDegrees: 3.005,
    rollDegrees: -0.143,
    sceneScale: 1,
    xMeters: -0.041,
    yMeters: -1.363,
    yawDegrees: -2.725,
    zMeters: 3.88,
  },
  viewAnchor: null,
};

const GIRIH_DECAGON_DISPLACEMENT = {
  fractalBreathing: {
    centerX: 0,
    centerY: 0,
    centerZ: 0,
    debugField: false,
    displacementMeters: 0.4,
    frequency: 1.8,
    radiusMeters: 13.4,
  },
  mode: "girihDecagon",
  timeline: {
    durationSeconds: 11.8,
    elapsedSeconds: 11.8 * 0.22,
    isPlaying: true,
    playbackMode: "cosineLoop",
    progress: 0.22,
  },
} satisfies DemoPreset["splatEffect"];

export const DEMO_PRESETS: readonly DemoPreset[] = [
  {
    id: "idle-fractal-animation",
    label: "Morph: Idle Fractals",
    mode: "instant",
    currentSceneId: "alchemists-secret-hideout",
    focusPanel: "experimentalMorph",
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
    id: "morph-effect-transition",
    label: "Scene Morph",
    mode: "morphTransition",
    currentSceneId: "neon-cyberpunk-study-enclave",
    focusPanel: "experimentalMorph",
    targetSceneId: "modern-house-sunset-landscape",
    morph: {
      assetMode: "forceLR",
      centerX: 0,
      centerY: 0,
      centerZ: 0,
      debugField: false,
      durationSeconds: 6,
      enabled: true,
      idleAnimationAmount: 1,
      invert: false,
      maskMode: "chrysanthemumTunnel",
      playbackCurve: "once",
      playbackMode: "manual",
      progress: 0,
      radiusMeters: 1000,
      reverseFractalDirection: false,
      softnessMeters: 0.5,
    },
    sceneAlignment: {
      "neon-cyberpunk-study-enclave": NEON_CYBERPUNK_ALIGNMENT,
    },
    startDelayMs: 3000,
  },
  {
    id: "displacement-debug-off",
    label: "Displacement (Debug Off)",
    mode: "instant",
    currentSceneId: "neon-cyberpunk-study-enclave",
    focusPanel: "displacement",
    targetSceneId: null,
    performance: {
      forceLowResolution: true,
    },
    sceneAlignment: {
      "neon-cyberpunk-study-enclave": NEON_CYBERPUNK_ALIGNMENT,
    },
    splatEffect: {
      ...GIRIH_DECAGON_DISPLACEMENT,
      fractalBreathing: {
        ...GIRIH_DECAGON_DISPLACEMENT.fractalBreathing,
        colorIntensity: 0,
      },
    },
  },
  {
    id: "displacement-debug-color-on",
    label: "Displacement (Debug Color On)",
    mode: "instant",
    currentSceneId: "neon-cyberpunk-study-enclave",
    focusPanel: "displacement",
    targetSceneId: null,
    performance: {
      forceLowResolution: true,
    },
    sceneAlignment: {
      "neon-cyberpunk-study-enclave": NEON_CYBERPUNK_ALIGNMENT,
    },
    splatEffect: {
      ...GIRIH_DECAGON_DISPLACEMENT,
      fractalBreathing: {
        ...GIRIH_DECAGON_DISPLACEMENT.fractalBreathing,
        colorIntensity: 1,
      },
    },
  },
];
