import { describe, expect, it, vi } from "vitest";
import { previewCameraPathFromStart } from "../src/camera/cameraPathPreview";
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
});
