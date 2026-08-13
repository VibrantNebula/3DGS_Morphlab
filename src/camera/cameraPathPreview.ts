import type { CameraPathClip, CameraPathControllerApi } from "./cameraPathTypes";

export interface CameraPreviewGeneration {
  readonly cancel: () => void;
  readonly start: () => { readonly shouldContinue: () => boolean };
}

export function canStartCameraPreview({
  hasContent,
  isBusy,
  isPreviewing,
}: {
  readonly hasContent: boolean;
  readonly isBusy: boolean;
  readonly isPreviewing: boolean;
}): boolean {
  return hasContent && (!isBusy || isPreviewing);
}

export function createCameraPreviewGeneration(): CameraPreviewGeneration {
  let activeGeneration = 0;
  return {
    cancel: () => {
      activeGeneration += 1;
    },
    start: () => {
      activeGeneration += 1;
      const generation = activeGeneration;
      return {
        shouldContinue: () => activeGeneration === generation,
      };
    },
  };
}

export function previewCameraPathFromStart(
  controller: CameraPathControllerApi,
  clip: CameraPathClip,
  onTimeSeconds: (timeSeconds: number) => void,
): Promise<void> {
  return controller.previewPath(clip, 0, onTimeSeconds);
}
