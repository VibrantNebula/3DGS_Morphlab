import type { SceneAlignmentSettings } from "./sceneAnchorTypes";

export const BUILT_IN_SCENE_ALIGNMENTS: Record<string, SceneAlignmentSettings> = {
  "modern-house-sunset-landscape": {
    anchorPoint: {
      position: [-0.23, 1.75, -5.17],
      yawDegrees: 7.2,
    },
    offset: {
      pitchDegrees: -0.995,
      rollDegrees: 0.125,
      sceneScale: 1,
      xMeters: -0.413,
      yMeters: -1.662,
      yawDegrees: -7.163,
      zMeters: 5.191,
    },
    viewAnchor: null,
  },
  "neon-cyberpunk-study-enclave": {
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
  },
};
