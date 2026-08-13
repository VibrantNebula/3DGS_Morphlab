import type { CameraPathClip, CameraPathControllerApi } from "./cameraPathTypes";

export function previewCameraPathFromStart(
  controller: CameraPathControllerApi,
  clip: CameraPathClip,
  onTimeSeconds: (timeSeconds: number) => void,
): Promise<void> {
  return controller.previewPath(clip, 0, onTimeSeconds);
}
