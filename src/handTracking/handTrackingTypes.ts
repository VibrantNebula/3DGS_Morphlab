import type { SplatEffectMode } from "../splatEffects/splatEffectTypes";

export type WebcamHandTrackerBackend = "mediaPipe" | "motionProxy";

export type WebcamHandTrackerStatus =
  | "idle"
  | "requesting"
  | "loading-model"
  | "active"
  | "unsupported"
  | "error";

export interface WebcamHandLandmark {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface WebcamHandSample {
  readonly activePixelRatio: number;
  readonly activity: number;
  readonly confidence: number;
  readonly gestureConfidence: number;
  readonly normalizedX: number;
  readonly normalizedY: number;
  readonly openness: number;
  readonly pinchStrength: number;
}

export interface WebcamHandTrackedHand extends WebcamHandSample {
  readonly gestureName: string;
  readonly handedness: string;
  readonly landmarks: readonly WebcamHandLandmark[];
}

export interface WebcamHandDebugState extends WebcamHandTrackedHand {
  readonly backend: WebcamHandTrackerBackend;
  readonly hands: readonly WebcamHandTrackedHand[];
  readonly sampleHeight: number;
  readonly sampleWidth: number;
}

export interface WebcamHandFieldSettings {
  readonly backend: WebcamHandTrackerBackend;
  readonly centerX: number;
  readonly centerY: number;
  readonly centerZ: number;
  readonly confidence: number;
  readonly displacementMeters: number;
  readonly enabled: boolean;
  readonly fractalMode: SplatEffectMode;
  readonly gestureInfluence: number;
  readonly openness: number;
  readonly pinchStrength: number;
  readonly radiusMeters: number;
  readonly secondaryCenterX: number;
  readonly secondaryCenterY: number;
  readonly secondaryCenterZ: number;
  readonly secondaryConfidence: number;
  readonly secondaryOpenness: number;
  readonly secondaryPinchStrength: number;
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
