import { describe, expect, it } from "vitest";
import { PlayerScaleController } from "../src/services/playerScaleController";

function createController(): PlayerScaleController {
  return new PlayerScaleController({
    scaleRatePerSecond: 1.25,
    minScale: 0.1,
    maxScale: 10,
    deadzone: 0.25,
  });
}

describe("PlayerScaleController", () => {
  it("continuously increases scale while pushing the thumbstick upward", () => {
    const nextScale = createController().updateScale(-1, 1, 1);
    expect(nextScale).toBeCloseTo(Math.exp(1.25));
  });

  it("continuously decreases scale while pulling the thumbstick downward", () => {
    const nextScale = createController().updateScale(1, 1, 1);
    expect(nextScale).toBeCloseTo(Math.exp(-1.25));
  });

  it("ignores motion inside the deadzone", () => {
    expect(createController().updateScale(0.2, 1, 1)).toBeNull();
  });

  it("clamps scaling within the supported range", () => {
    expect(createController().updateScale(-1, 10, 1)).toBeNull();
    expect(createController().updateScale(1, 0.1, 1)).toBeNull();
  });
});
