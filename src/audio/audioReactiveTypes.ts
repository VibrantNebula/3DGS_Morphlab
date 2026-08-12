import type { ExternalSnapshotStore } from "../services/ExternalSnapshotStore";

export type AudioCaptureSource = "microphone" | "none" | "system";
export type AudioCaptureStatus = "active" | "error" | "idle" | "requesting" | "unsupported";
export type AudioSignalStatus = "idle" | "receiving" | "silent" | "waiting";
export type AudioFrequencyBand = "bass" | "full" | "mid" | "treble";
export type AudioReactiveEffectMode =
  | "cymaticsRipple"
  | "displacementPulse"
  | "frequencyGate"
  | "splatMelt";

export interface AudioReactiveSettings {
  readonly attack: number;
  readonly band: AudioFrequencyBand;
  readonly centerX: number;
  readonly centerY: number;
  readonly centerZ: number;
  readonly colorIntensity: number;
  readonly debugField: boolean;
  readonly displacementMeters: number;
  readonly effectMode: AudioReactiveEffectMode;
  readonly enabled: boolean;
  readonly gateSoftness: number;
  readonly gateThreshold: number;
  readonly inputGain: number;
  readonly meltDistanceMeters: number;
  readonly meltThreshold: number;
  readonly punch: number;
  readonly radiusMeters: number;
  readonly release: number;
  readonly rippleFrequency: number;
  readonly rippleSpeed: number;
  readonly smoothing: number;
}

export interface AudioReactiveFrame {
  // Mutated in place by AudioAnalysisEngine to keep the render loop allocation-free.
  bass: number;
  full: number;
  mid: number;
  peak: number;
  readonly spectrum: Float32Array;
  treble: number;
  transient: number;
}

export interface AudioReactiveSnapshot {
  readonly bass: number;
  readonly full: number;
  readonly mid: number;
  readonly peak: number;
  readonly treble: number;
  readonly transient: number;
}

export interface AudioReactivityState {
  readonly captureSource: AudioCaptureSource;
  readonly errorMessage: string | null;
  readonly getFrame: () => AudioReactiveFrame;
  readonly lastRequestedSource: AudioCaptureSource;
  readonly sampleFrame: (nowMs: number) => void;
  readonly settings: AudioReactiveSettings;
  readonly signalStatus: AudioSignalStatus;
  readonly setEnabled: (enabled: boolean) => void;
  readonly setSetting: <Field extends keyof AudioReactiveSettings>(
    field: Field,
    value: AudioReactiveSettings[Field],
  ) => void;
  readonly snapshotStore: ExternalSnapshotStore<AudioReactiveSnapshot>;
  readonly startMicrophone: () => Promise<void>;
  readonly startSystemAudio: () => Promise<void>;
  readonly status: AudioCaptureStatus;
  readonly stop: () => void;
}
