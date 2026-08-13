import type { MorphEffectSettings } from "../morphEffects/morphEffectTypes";
import type { SplatEffectSettings } from "../splatEffects/splatEffectTypes";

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

export type CinematicEffectKind = "displacement" | "fractalReveal" | "idleFractals" | "sceneMorph";

export interface CinematicEffectSnapshot {
  readonly morph: MorphEffectSettings | null;
  readonly sceneAId: string | null;
  readonly sceneBId: string | null;
  readonly splat: SplatEffectSettings | null;
}

export interface CinematicEffectKeyframe {
  readonly id: string;
  readonly snapshot: CinematicEffectSnapshot;
  readonly timeSeconds: number;
}

export interface CinematicEffectClip {
  readonly endTimeSeconds: number;
  readonly id: string;
  readonly keyframes: readonly CinematicEffectKeyframe[];
  readonly kind: CinematicEffectKind;
  readonly startTimeSeconds: number;
}

export interface CameraPathClip {
  readonly durationSeconds: number;
  readonly effectClips: readonly CinematicEffectClip[];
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
  readonly schemaVersion: 3;
}

export interface CameraPathControllerApi {
  readonly applyFrame: (clip: CameraPathClip, timeSeconds: number) => void;
  readonly captureCurrentKeyframe: (timeSeconds: number) => CameraKeyframe;
  readonly exportPath: (
    clip: CameraPathClip,
    onTimeSeconds?: (timeSeconds: number) => void,
  ) => Promise<CameraPathVideoExportResult>;
  readonly previewPath: (
    clip: CameraPathClip,
    startTimeSeconds?: number,
    onTimeSeconds?: (timeSeconds: number) => void,
  ) => Promise<void>;
}
