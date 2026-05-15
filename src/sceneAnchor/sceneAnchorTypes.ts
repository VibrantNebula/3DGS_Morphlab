export interface SceneAnchorOffset {
  readonly pitchDegrees: number;
  readonly rollDegrees: number;
  readonly sceneScale: number;
  readonly xMeters: number;
  readonly yMeters: number;
  readonly yawDegrees: number;
  readonly zMeters: number;
}

export interface SceneViewAnchor {
  readonly position: readonly [number, number, number];
  readonly yawDegrees: number;
}

export interface SceneAlignmentSettings {
  readonly anchorPoint: SceneViewAnchor | null;
  readonly offset: SceneAnchorOffset;
  readonly viewAnchor: SceneViewAnchor | null;
}

export interface SceneAnchorState {
  readonly activeSceneId: string | null;
  readonly anchorPoint: SceneViewAnchor | null;
  readonly applySceneSettings: (settingsBySceneId: Record<string, SceneAlignmentSettings>) => void;
  readonly debugEnabled: boolean;
  readonly mrOpacityPreview: number;
  readonly offset: SceneAnchorOffset;
  readonly resetAnchor: () => void;
  readonly resetViewRequestId: number;
  readonly requestResetViewToAnchor: () => void;
  readonly setAnchorValue: (field: keyof SceneAnchorOffset, value: number) => void;
  readonly setAnchorPoint: (anchor: SceneViewAnchor | null) => void;
  readonly setAlignmentFromViewRequestId: number;
  readonly setDebugEnabled: (enabled: boolean) => void;
  readonly setMrOpacityPreview: (value: number) => void;
  readonly setViewAnchor: (anchor: SceneViewAnchor | null) => void;
  readonly updateAnchor: (offset: SceneAnchorOffset) => void;
  readonly viewAnchor: SceneViewAnchor | null;
  readonly requestSetAlignmentFromView: () => void;
}
