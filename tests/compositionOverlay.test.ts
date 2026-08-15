import { describe, expect, it } from "vitest";
import { readFrameRect } from "../src/ui/desktop/CompositionOverlay";
import type { CameraOutputSettings } from "../src/camera/cameraPathTypes";

describe("cinematic composition overlay", () => {
  it("fits the output frame inside the visible viewport above the editor", () => {
    const frame = readFrameRect({ height: 643, width: 2048 }, output);

    expect(frame.height).toBe(643);
    expect(frame.width).toBeCloseTo(1143.11, 1);
    expect(frame.left).toBeCloseTo(452.44, 1);
    expect(frame.top).toBe(0);
  });
});

const output: CameraOutputSettings = {
  aspectRatio: "16:9",
  guides: {
    centerCrossEnabled: true,
    dimOutsideFrame: true,
    enabled: true,
    thirdsEnabled: true,
  },
  height: 1080,
  resolution: "1080p",
  width: 1920,
};
