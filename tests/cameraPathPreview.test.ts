import { describe, expect, it, vi } from "vitest";
import {
  canStartCameraPreview,
  createCameraPreviewGeneration,
  previewCameraPathFromStart,
} from "../src/camera/cameraPathPreview";
import type { CameraPathClip, CameraPathControllerApi } from "../src/camera/cameraPathTypes";

describe("camera path preview", () => {
  it("restarts every preview command at frame zero", async () => {
    const previewPath = vi.fn(async () => undefined);
    const controller = { previewPath } as unknown as CameraPathControllerApi;
    const clip = {} as CameraPathClip;
    const onTimeSeconds = vi.fn();

    await previewCameraPathFromStart(controller, clip, onTimeSeconds);
    await previewCameraPathFromStart(controller, clip, onTimeSeconds);

    expect(previewPath).toHaveBeenNthCalledWith(1, clip, 0, onTimeSeconds);
    expect(previewPath).toHaveBeenNthCalledWith(2, clip, 0, onTimeSeconds);
  });

  it("invalidates an earlier animation whenever preview restarts or cancels", () => {
    const previewGeneration = createCameraPreviewGeneration();
    const first = previewGeneration.start();
    expect(first.shouldContinue()).toBe(true);

    const second = previewGeneration.start();
    expect(first.shouldContinue()).toBe(false);
    expect(second.shouldContinue()).toBe(true);

    previewGeneration.cancel();
    expect(second.shouldContinue()).toBe(false);
  });

  it("keeps preview restartable while blocking unrelated busy operations", () => {
    expect(canStartCameraPreview({ hasContent: true, isBusy: true, isPreviewing: true })).toBe(
      true,
    );
    expect(canStartCameraPreview({ hasContent: true, isBusy: true, isPreviewing: false })).toBe(
      false,
    );
    expect(canStartCameraPreview({ hasContent: false, isBusy: false, isPreviewing: false })).toBe(
      false,
    );
  });
});
