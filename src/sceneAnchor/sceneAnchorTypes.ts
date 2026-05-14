export interface SceneAnchorOffset {
  readonly pitchDegrees: number;
  readonly rollDegrees: number;
  readonly xMeters: number;
  readonly yMeters: number;
  readonly yawDegrees: number;
  readonly zMeters: number;
}

export interface SceneViewAnchor {
  readonly position: readonly [number, number, number];
  readonly quaternion: readonly [number, number, number, number];
}

export interface SceneAnchorState {
  readonly activeSceneId: string | null;
  readonly offset: SceneAnchorOffset;
  readonly resetAnchor: () => void;
  readonly resetViewRequestId: number;
  readonly requestResetViewToAnchor: () => void;
  readonly setAnchorValue: (field: keyof SceneAnchorOffset, value: number) => void;
  readonly setHomeRequestId: number;
  readonly setViewAnchor: (anchor: SceneViewAnchor) => void;
  readonly updateAnchor: (offset: SceneAnchorOffset) => void;
  readonly viewAnchor: SceneViewAnchor | null;
  readonly requestSetHomeAnchor: () => void;
}
