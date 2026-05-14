export interface SceneAnchorOffset {
  readonly pitchDegrees: number;
  readonly rollDegrees: number;
  readonly xMeters: number;
  readonly yMeters: number;
  readonly yawDegrees: number;
  readonly zMeters: number;
}

export interface SceneAnchorState {
  readonly activeSceneId: string | null;
  readonly offset: SceneAnchorOffset;
  readonly resetAnchor: () => void;
  readonly resetViewRequestId: number;
  readonly requestResetViewToAnchor: () => void;
  readonly setAnchorValue: (field: keyof SceneAnchorOffset, value: number) => void;
  readonly setHomeRequestId: number;
  readonly updateAnchor: (offset: SceneAnchorOffset) => void;
  readonly requestSetHomeAnchor: () => void;
}
