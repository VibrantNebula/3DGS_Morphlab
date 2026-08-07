import type { SplatEffectMode } from "../splatEffects/splatEffectTypes";

export type WebcamHandTrackerStatus = "idle" | "requesting" | "active" | "unsupported" | "error";

export interface WebcamHandSample {
  readonly activePixelRatio: number;
  readonly activity: number;
  readonly confidence: number;
  readonly normalizedX: number;
  readonly normalizedY: number;
}

export interface WebcamHandDebugState extends WebcamHandSample {
  readonly sampleHeight: number;
  readonly sampleWidth: number;
}

export interface WebcamHandFieldSettings {
  readonly centerX: number;
  readonly centerY: number;
  readonly centerZ: number;
  readonly confidence: number;
  readonly displacementMeters: number;
  readonly enabled: boolean;
  readonly fractalMode: SplatEffectMode;
  readonly radiusMeters: number;
  readonly sensitivity: number;
  readonly smoothing: number;
}

export interface WebcamHandFieldState {
  readonly debug: WebcamHandDebugState;
  readonly errorMessage: string | null;
  readonly previewStream: MediaStream | null;
  readonly settings: WebcamHandFieldSettings;
  readonly setSetting: <Field extends keyof WebcamHandFieldSettings>(
    field: Field,
    value: WebcamHandFieldSettings[Field],
  ) => void;
  readonly start: () => Promise<void>;
  readonly status: WebcamHandTrackerStatus;
  readonly stop: () => void;
}
