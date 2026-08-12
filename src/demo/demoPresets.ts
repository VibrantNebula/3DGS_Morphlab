import type { AudioReactiveSettings } from "../audio/audioReactiveTypes";
import { LOCAL_EFFECT_RADIUS_DEFAULT_METERS } from "../config/effectScale";
import { EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL } from "../experimental/fractalDisplacementReveal";
import type { MorphEffectSettings } from "../morphEffects/morphEffectTypes";
import type { PerformanceSettings } from "../performance/performanceTypes";
import { BUILT_IN_SCENE_ALIGNMENTS } from "../sceneAnchor/builtInSceneAlignments";
import type { SceneAlignmentSettings } from "../sceneAnchor/sceneAnchorTypes";
import type {
  DisplacementRevealSettings,
  FractalBreathingSettings,
  SplatEffectMode,
  SplatEffectTimelineSettings,
} from "../splatEffects/splatEffectTypes";
import { PRODUCT_TERMS } from "../ui/productTerminology";

export type DemoFocusPanel =
  | "audio"
  | "displacement"
  | "displacementReveal"
  | "experimentalMorph"
  | "morph";

export interface DemoPreset {
  readonly description: string;
  readonly id: string;
  readonly label: string;
  readonly mode:
    | "audioReactive"
    | "displacementReveal"
    | "instant"
    | "morphReveal"
    | "morphTransition";
  readonly audio?: Pick<
    AudioReactiveSettings,
    | "band"
    | "colorIntensity"
    | "displacementMeters"
    | "effectMode"
    | "inputGain"
    | "punch"
    | "radiusMeters"
    | "rippleFrequency"
    | "rippleSpeed"
  >;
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
    | "experimentalFractalDisplacementEnabled"
    | "experimentalFractalDisplacementMeters"
    | "idleAnimationAmount"
    | "invert"
    | "maskMode"
    | "playbackCurve"
    | "playbackMode"
    | "progress"
    | "radiusMeters"
    | "reverseFractalDirection"
    | "softnessMeters"
    | "sourceMode"
  >;
  readonly performance?: Partial<
    Pick<
      PerformanceSettings,
      "forceHighResolution" | "forceLowResolution" | "lodEnabled" | "rendererPixelRatio"
    >
  >;
  readonly sceneAlignment?: Record<string, SceneAlignmentSettings>;
  readonly splatEffect?: {
    readonly displacementReveal?: Partial<DisplacementRevealSettings>;
    readonly fractalBreathing: Partial<FractalBreathingSettings>;
    readonly mode: SplatEffectMode;
    readonly timeline: Partial<SplatEffectTimelineSettings>;
  };
  readonly startDelayMs?: number;
}

const NEON_CYBERPUNK_ALIGNMENT =
  BUILT_IN_SCENE_ALIGNMENTS["neon-cyberpunk-study-enclave"] ??
  raiseMissingBuiltInAlignment("neon-cyberpunk-study-enclave");

const GIRIH_DECAGON_DISPLACEMENT = {
  fractalBreathing: {
    centerX: 0,
    centerY: 0,
    centerZ: 0,
    debugField: false,
    displacementMeters: 0.4,
    frequency: 1.8,
    radiusMeters: LOCAL_EFFECT_RADIUS_DEFAULT_METERS,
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
    id: "morph-reveal",
    label: PRODUCT_TERMS.fractalReveal,
    description: `Reveal a reality from black with a fractal mask. Open ${PRODUCT_TERMS.fractalReveals} to choose the target and pattern, then shape progress, duration, radius, softness, direction, and edge style.`,
    mode: "morphReveal",
    currentSceneId: "modern-house-sunset-landscape",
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
      experimentalFractalDisplacementEnabled: false,
      experimentalFractalDisplacementMeters:
        EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.defaultDisplacementMeters,
      idleAnimationAmount: 1,
      invert: false,
      maskMode: "domainWarp",
      playbackCurve: "once",
      playbackMode: "manual",
      progress: 0,
      radiusMeters: 1000,
      reverseFractalDirection: false,
      softnessMeters: 0.5,
      sourceMode: "black",
    },
  },
  {
    id: "idle-fractal-animation",
    label: PRODUCT_TERMS.idleFractals,
    description: `Animate a fractal field continuously within one reality. Open ${PRODUCT_TERMS.morphEffects} to browse patterns and adjust blend, motion, mask scale, and playback.`,
    mode: "instant",
    currentSceneId: "alchemists-secret-hideout",
    focusPanel: "morph",
    targetSceneId: "fantasy-meadow-with-distant-portal",
    morph: {
      assetMode: "forceLR",
      centerX: 0,
      centerY: 0,
      centerZ: 0,
      debugField: false,
      durationSeconds: 4,
      enabled: true,
      experimentalFractalDisplacementEnabled: false,
      experimentalFractalDisplacementMeters:
        EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.defaultDisplacementMeters,
      idleAnimationAmount: 1,
      invert: false,
      maskMode: "domainWarp",
      playbackCurve: "once",
      playbackMode: "manual",
      progress: 0.5,
      radiusMeters: 1000,
      reverseFractalDirection: false,
      softnessMeters: 0.5,
      sourceMode: "scene",
    },
    sceneAlignment: {
      "alchemists-secret-hideout": {
        anchorPoint: null,
        offset: {
          pitchDegrees: 0,
          rollDegrees: 0,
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
    label: PRODUCT_TERMS.sceneToSceneMorph,
    description: `Transform one reality into another. Open ${PRODUCT_TERMS.morphEffects} to select the target, mask, duration, playback curve, and edge treatment.`,
    mode: "morphTransition",
    currentSceneId: "neon-cyberpunk-study-enclave",
    focusPanel: "morph",
    targetSceneId: "modern-house-sunset-landscape",
    morph: {
      assetMode: "forceLR",
      centerX: 0,
      centerY: 0,
      centerZ: 0,
      debugField: false,
      durationSeconds: 6,
      enabled: true,
      experimentalFractalDisplacementEnabled: false,
      experimentalFractalDisplacementMeters:
        EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.defaultDisplacementMeters,
      idleAnimationAmount: 1,
      invert: false,
      maskMode: "chrysanthemumTunnel",
      playbackCurve: "once",
      playbackMode: "manual",
      progress: 0,
      radiusMeters: 1000,
      reverseFractalDirection: false,
      softnessMeters: 0.5,
      sourceMode: "scene",
    },
    sceneAlignment: {
      "neon-cyberpunk-study-enclave": NEON_CYBERPUNK_ALIGNMENT,
    },
    startDelayMs: 1000,
  },
  {
    id: "displacement-reveal",
    label: PRODUCT_TERMS.displacementReveal,
    description: `Reveal one reality through a moving geometry front. Open ${PRODUCT_TERMS.displacementReveals} to cycle field families and adjust progress, duration, displacement, front width, and field scale.`,
    mode: "displacementReveal",
    currentSceneId: "neon-cyberpunk-study-enclave",
    focusPanel: "displacementReveal",
    targetSceneId: null,
    performance: {
      forceLowResolution: true,
    },
    sceneAlignment: {
      "neon-cyberpunk-study-enclave": NEON_CYBERPUNK_ALIGNMENT,
    },
    splatEffect: {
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
        radiusMeters: LOCAL_EFFECT_RADIUS_DEFAULT_METERS,
      },
      mode: "displacementReveal",
      timeline: {
        durationSeconds: 6,
        elapsedSeconds: 0,
        isPlaying: true,
        playbackMode: "once",
        progress: 0,
      },
    },
  },
  ...(EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.enabled
    ? [
        {
          id: "fractal-displacement-reveal",
          label: EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.label,
          description: EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.description,
          mode: "morphReveal" as const,
          currentSceneId: "neon-cyberpunk-study-enclave",
          focusPanel: "experimentalMorph" as const,
          targetSceneId: "neon-cyberpunk-study-enclave",
          morph: {
            assetMode: "forceLR" as const,
            centerX: 0,
            centerY: 0,
            centerZ: 0,
            debugField: false,
            durationSeconds: 7,
            enabled: true,
            experimentalFractalDisplacementEnabled: true,
            experimentalFractalDisplacementMeters:
              EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.defaultDisplacementMeters,
            idleAnimationAmount: 1,
            invert: false,
            maskMode: "girihTiles" as const,
            playbackCurve: "once" as const,
            playbackMode: "manual" as const,
            progress: 0,
            radiusMeters: 1000,
            reverseFractalDirection: false,
            softnessMeters: 0.5,
            sourceMode: "black" as const,
          },
          performance: {
            forceLowResolution: true,
          },
          sceneAlignment: {
            "neon-cyberpunk-study-enclave": NEON_CYBERPUNK_ALIGNMENT,
          },
        },
      ]
    : []),
  {
    id: "displacement-debug-off",
    label: `${PRODUCT_TERMS.continuousDisplacement} (Debug Off)`,
    description:
      "Run a looping geometry field with original scene color. Open Displacement Effects to choose the field and adjust its timeline, displacement, radius, frequency, and family-specific controls.",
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
    label: `${PRODUCT_TERMS.continuousDisplacement} (Debug On)`,
    description:
      "Run the same looping geometry field with diagnostic field color enabled. Open Displacement Effects to compare fields and tune timeline, displacement, radius, frequency, and debug visualization.",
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
  {
    id: "audio-reactivity",
    label: PRODUCT_TERMS.audioReactivity,
    description:
      "Drive scene geometry from a microphone or shared browser audio. Open Audio Reactivity to choose the source, response mode, frequency band, gain, displacement, radius, motion, and optional color tint.",
    mode: "audioReactive",
    currentSceneId: "modern-house-sunset-landscape",
    focusPanel: "audio",
    targetSceneId: null,
    audio: {
      band: "full",
      colorIntensity: 0,
      displacementMeters: 0.9,
      effectMode: "cymaticsRipple",
      inputGain: 1.8,
      punch: 1.35,
      radiusMeters: LOCAL_EFFECT_RADIUS_DEFAULT_METERS,
      rippleFrequency: 3.5,
      rippleSpeed: 1.4,
    },
    performance: {
      forceLowResolution: true,
    },
  },
];

function raiseMissingBuiltInAlignment(sceneId: string): never {
  throw new Error(`Missing built-in scene alignment for ${sceneId}.`);
}
