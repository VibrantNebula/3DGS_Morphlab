export interface CameraVector3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface CameraKeyframe {
  readonly id: string;
  readonly timeSeconds: number;
  readonly position: CameraVector3;
  readonly target: CameraVector3;
  readonly fovDegrees: number;
}

export interface CameraPathClip {
  readonly durationSeconds: number;
  readonly fps: number;
  readonly keyframes: readonly CameraKeyframe[];
}

export interface CameraPathExportResult {
  readonly fileName: string;
  readonly mimeType: string;
  readonly objectUrl: string;
}

export interface CameraPathControllerApi {
  readonly captureCurrentKeyframe: (timeSeconds: number) => CameraKeyframe;
  readonly exportPath: (clip: CameraPathClip) => Promise<CameraPathExportResult>;
  readonly previewPath: (clip: CameraPathClip) => Promise<void>;
}
