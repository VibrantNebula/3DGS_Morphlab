export interface CameraVector3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export type CameraPathRampMode = "continuous" | "easeIn" | "easeInOut" | "easeOut" | "hold";

export type CameraEditorViewMode = "firstPerson" | "overview";

export type CameraOutputAspectRatio = "16:9" | "9:16" | "1:1" | "4:5" | "5:4" | "4:3";

export type CameraOutputResolution = "4k" | "1080p" | "720p" | "480p";

export interface CameraCompositionGuides {
  readonly centerCrossEnabled: boolean;
  readonly dimOutsideFrame: boolean;
  readonly enabled: boolean;
  readonly thirdsEnabled: boolean;
}

export interface CameraOutputSettings {
  readonly aspectRatio: CameraOutputAspectRatio;
  readonly guides: CameraCompositionGuides;
  readonly height: number;
  readonly resolution: CameraOutputResolution;
  readonly width: number;
}

export interface CameraVideoExportSettings {
  readonly preferHighQualitySplats: boolean;
  readonly videoBitsPerSecond: number;
}

export interface CameraKeyframe {
  readonly id: string;
  readonly timeSeconds: number;
  readonly position: CameraVector3;
  readonly yawDegrees: number;
  readonly pitchDegrees: number;
  readonly rampToNext: CameraPathRampMode;
  readonly rollDegrees: number;
  readonly fovDegrees: number;
}

export interface CameraPathClip {
  readonly durationSeconds: number;
  readonly exportSettings: CameraVideoExportSettings;
  readonly fps: number;
  readonly keyframes: readonly CameraKeyframe[];
  readonly output: CameraOutputSettings;
  readonly pathSmoothness: number;
}

export interface CameraPathExportResult {
  readonly fileName: string;
  readonly mimeType: string;
  readonly objectUrl: string;
}

export interface CameraPathVideoExportResult {
  readonly blob: Blob;
  readonly fileName: string;
  readonly mimeType: string;
}

export interface CameraPathDocument {
  readonly app: "Morph Lab";
  readonly clip: CameraPathClip;
  readonly createdAt: string;
  readonly schemaVersion: 2;
}

export interface CameraPathControllerApi {
  readonly applyFrame: (clip: CameraPathClip, timeSeconds: number) => void;
  readonly captureCurrentKeyframe: (timeSeconds: number) => CameraKeyframe;
  readonly exportPath: (clip: CameraPathClip) => Promise<CameraPathVideoExportResult>;
  readonly previewPath: (
    clip: CameraPathClip,
    startTimeSeconds?: number,
    onTimeSeconds?: (timeSeconds: number) => void,
  ) => Promise<void>;
}
