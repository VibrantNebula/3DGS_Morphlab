import { describe, expect, it } from "vitest";
import { SnapTurnController } from "../src/services/snapTurnController";

const FIFTEEN_DEGREES = Math.PI / 12;

function createController(): SnapTurnController {
  return new SnapTurnController({
    turnAngleRadians: FIFTEEN_DEGREES,
    activationThreshold: 0.7,
    releaseThreshold: 0.35,
  });
}

describe("SnapTurnController", () => {
  it("fires a clockwise snap for a right thumbstick press", () => {
    expect(createController().consumeThumbstickAxis(0.8)).toBe(-FIFTEEN_DEGREES);
  });

  it("fires a counterclockwise snap for a left thumbstick press", () => {
    expect(createController().consumeThumbstickAxis(-0.8)).toBe(FIFTEEN_DEGREES);
  });

  it("latches until the thumbstick returns toward center", () => {
    const controller = createController();
    expect(controller.consumeThumbstickAxis(0.8)).toBe(-FIFTEEN_DEGREES);
    expect(controller.consumeThumbstickAxis(0.9)).toBeNull();
    expect(controller.consumeThumbstickAxis(0.2)).toBeNull();
    expect(controller.consumeThumbstickAxis(0.8)).toBe(-FIFTEEN_DEGREES);
  });

  it("rejects thresholds that cannot release the latch", () => {
    expect(
      () =>
        new SnapTurnController({
          turnAngleRadians: FIFTEEN_DEGREES,
          activationThreshold: 0.7,
          releaseThreshold: 0.7,
        }),
    ).toThrow("Snap turn release threshold must be lower than activation threshold.");
  });
});
